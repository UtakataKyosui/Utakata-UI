import { lstat, readFile, realpath, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';

// The consumer Skill ships inside @utakata-ui/react and reaches agents through
// node_modules. Older guides installed it from GitHub with `gh skill install`
// or `npx skills add`; those copies stay behind and agents may read them
// instead of the packaged one. This module finds such copies and, on request,
// removes the ones a GitHub installer recorded. It never touches the packaged
// copy, links that point to it, or copies it cannot attribute.

const skillName = 'utakata-ui';
// pnpm links the packaged Skill under this name, in every agent directory,
// when an entry it did not create already uses `utakata-ui`.
const pnpmAlias = `pnpm-@utakata-ui+react-${skillName}`;
const repository = 'utakatakyosui/utakata-ui';
const packagePath = `${sep}node_modules${sep}@utakata-ui${sep}react${sep}`;
const missing = ['ENOENT', 'ENOTDIR'];

// Skill directories read by Claude Code, Codex and the `npx skills` /
// `gh skill` installers. Project directories are searched from the project
// root up to its git root, because both installers use the repository root.
const projectDirectories = [
  '.claude/skills',
  '.agents/skills',
  '.codex/skills',
];
const userDirectories = [
  '.claude/skills',
  '.agents/skills',
  '.codex/skills',
  '.config/agents/skills',
];
// Lock files written by `npx skills` (project) and its global install.
const lockFiles = ['skills-lock.json', '.agents/.skill-lock.json'];

async function lstatIfPresent(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (missing.includes(error.code)) return undefined;
    throw error;
  }
}

async function readIfPresent(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (missing.includes(error.code) || error.code === 'EISDIR')
      return undefined;
    throw error;
  }
}

async function projectBases(projectRoot) {
  const bases = [];
  for (let dir = projectRoot; ; dir = dirname(dir)) {
    bases.push(dir);
    if (await lstatIfPresent(join(dir, '.git'))) return bases;
    if (dirname(dir) === dir) return [projectRoot];
  }
}

function frontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text.replace(/^\s+/, ''));
  if (!match) return {};
  const values = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^\s*([a-z][a-z-]*):\s*["']?([^"'\n]*?)["']?\s*$/.exec(line);
    if (field && !(field[1] in values)) values[field[1]] = field[2];
  }
  return values;
}

const fromRepository = (value) =>
  typeof value === 'string' &&
  value
    .toLowerCase()
    .replace(/\.git$/, '')
    .endsWith(repository);

const isObject = (value) => Boolean(value) && typeof value === 'object';

const namesThisSkill = (key, child) =>
  (key === skillName || child.name === skillName) &&
  JSON.stringify(child).toLowerCase().includes(repository);

// Finds the `utakata-ui` entry of an `npx skills` lock file without relying on
// its exact layout, and accepts it only when it names this repository.
function lockEntry(value) {
  for (const [key, child] of Object.entries(value)) {
    if (!isObject(child)) continue;
    if (namesThisSkill(key, child)) return child;
    const found = lockEntry(child);
    if (found) return found;
  }
  return undefined;
}

async function readLock(path) {
  const text = await readIfPresent(path);
  if (!text) return undefined;
  try {
    const value = JSON.parse(text);
    return isObject(value) ? lockEntry(value) : undefined;
  } catch {
    // An unreadable lock file attributes nothing.
    return undefined;
  }
}

function lockRevision(entry) {
  const revisions = [entry.commit, entry.ref];
  return revisions.find((value) => typeof value === 'string') ?? null;
}

async function lockedBy(base) {
  for (const name of lockFiles) {
    const lockFile = join(base, name);
    const entry = await readLock(lockFile);
    if (entry) return { lockFile, revision: lockRevision(entry) };
  }
  return undefined;
}

async function packageVersion(target) {
  const text = await readIfPresent(
    join(resolve(target, '..', '..'), 'package.json'),
  );
  try {
    const metadata = JSON.parse(text ?? '');
    return metadata.name === '@utakata-ui/react' ? metadata.version : null;
  } catch {
    return null;
  }
}

const copy = (path, scope, base, fields) => ({
  path,
  scope,
  base,
  kind: 'untracked',
  realPath: null,
  version: null,
  revision: null,
  lockFile: null,
  removable: false,
  ...fields,
});

// Resolves an entry without trusting it: a dangling link is `broken`, any
// other failure is `unreadable`.
async function resolveEntry(path) {
  let entry;
  try {
    entry = await lstatIfPresent(path);
  } catch {
    return { kind: 'unreadable' };
  }
  if (!entry) return undefined;
  try {
    return { target: await realpath(path) };
  } catch (error) {
    const dangling = entry.isSymbolicLink() && missing.includes(error.code);
    return { kind: dangling ? 'broken' : 'unreadable' };
  }
}

async function readSkillMeta(target) {
  try {
    const text = await readIfPresent(join(target, 'SKILL.md'));
    return text === undefined ? {} : { meta: frontmatter(text) };
  } catch {
    return { unreadable: true };
  }
}

function ghRevision(meta) {
  return meta['github-pinned'] || meta['github-ref'] || null;
}

// gh skill records where a copy came from; a copy from another repository is
// never removable, even if a lock file also names utakata-ui.
function githubProvenance(meta) {
  if (meta['github-repo'] === undefined) return undefined;
  return fromRepository(meta['github-repo'])
    ? { kind: 'gh-skill', revision: ghRevision(meta), removable: true }
    : { kind: 'untracked' };
}

async function classifyTarget(target, base) {
  if (`${target}${sep}`.includes(packagePath))
    return { kind: 'package', version: await packageVersion(target) };
  const { meta, unreadable } = await readSkillMeta(target);
  if (unreadable) return { kind: 'unreadable' };
  if (!meta) return { kind: 'untracked' };
  if (meta.name && meta.name !== skillName) return undefined;
  const github = githubProvenance(meta);
  if (github) return github;
  // A lock entry attributes only copies that carry no other provenance.
  const locked = await lockedBy(base);
  return locked
    ? { kind: 'skills-cli', ...locked, removable: true }
    : { kind: 'untracked' };
}

// Classifies one `<directory>/utakata-ui` entry. `kind` is one of:
// package     the copy shipped in node_modules/@utakata-ui/react (kept)
// gh-skill    installed by `gh skill install` from this repository
// skills-cli  installed by `npx skills add` from this repository
// untracked   no installer record (a manual copy or a repository symlink)
// broken      a symlink whose target no longer exists
// unreadable  the entry could not be inspected
async function classify(path, scope, base) {
  const resolved = await resolveEntry(path);
  if (!resolved) return undefined;
  if (resolved.kind) return copy(path, scope, base, resolved);
  const fields = await classifyTarget(resolved.target, base);
  if (!fields) return undefined;
  return copy(path, scope, base, { realPath: resolved.target, ...fields });
}

async function scan(bases, directories, scope) {
  const found = [];
  for (const base of bases)
    for (const directory of directories) {
      const item = await classify(
        join(base, directory, skillName),
        scope,
        base,
      );
      if (item) found.push(item);
      const aliased = await classify(
        join(base, directory, pnpmAlias),
        scope,
        base,
      );
      // Only the packaged Skill is ours to report under pnpm's name.
      if (aliased?.kind === 'package') found.push(aliased);
    }
  return found;
}

/**
 * Lists `utakata-ui` Skill copies an agent could read for this project.
 * Read-only.
 */
export async function findSkillCopies({ projectRoot, home = homedir() }) {
  const project = await scan(
    await projectBases(projectRoot),
    projectDirectories,
    'project',
  );
  const user = home ? await scan([home], userDirectories, 'user') : [];
  return [...project, ...user];
}

const describeKind = {
  package: 'packaged with @utakata-ui/react (kept)',
  'gh-skill': 'installed with gh skill install',
  'skills-cli': 'installed with npx skills add',
  untracked: 'no installer record (not removed automatically)',
  broken: 'broken symlink (not removed automatically)',
  unreadable: 'could not be inspected',
};

export function describeCopy(item) {
  const details = [describeKind[item.kind]];
  if (item.version) details.push(`version ${item.version}`);
  if (item.revision) details.push(`revision ${item.revision}`);
  return `${item.scope} ${item.path}: ${details.join(', ')}`;
}

// Removes one copy after classifying it again, so a path that changed since
// it was listed is left alone. Symlinks are unlinked, never followed.
async function removeCopy(item) {
  const current = await classify(item.path, item.scope, item.base);
  if (!current?.removable || current.kind !== item.kind)
    throw new Error('it changed after it was listed');
  if (basename(item.path) !== skillName)
    throw new Error('unexpected entry name');
  await rm(item.path, { recursive: true, force: false });
}

async function askYes(question, stdin, stdout) {
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    return /^y(es)?$/i.test((await prompt.question(question)).trim());
  } finally {
    prompt.close();
  }
}

const usage =
  'Usage: utakata-ui skills clean [--cwd path] [--global] [--dry-run] [--yes]\n\n' +
  'Finds utakata-ui Skill copies installed from GitHub with gh skill install or npx skills add, ' +
  'and removes them after confirmation. The Skill packaged with @utakata-ui/react in node_modules is kept.\n' +
  '  --global   also remove copies in your home directory (listed either way)\n' +
  '  --dry-run  list only; never remove\n' +
  '  --yes      remove without asking (required when input is not a terminal)\n';

async function projectRootFor(cwd) {
  for (let dir = cwd; ; dir = dirname(dir)) {
    if ((await lstatIfPresent(join(dir, 'package.json')))?.isFile()) return dir;
    if (dirname(dir) === dir) return undefined;
  }
}

// Returns the parsed options, or an exit code when nothing more should run.
function parseCommand(args, { stdout, stderr }) {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        cwd: { type: 'string' },
        global: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        yes: { type: 'boolean', short: 'y' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    stderr.write(`Utakata UI: ${error.message}\n${usage}`);
    return 2;
  }
  if (parsed.values.help) {
    stdout.write(usage);
    return 0;
  }
  if (parsed.positionals.join(' ') !== 'clean') {
    stderr.write(`Utakata UI: expected "skills clean"\n${usage}`);
    return 2;
  }
  return parsed.values;
}

function selectCopies(copies, includeUser, stdout) {
  const removable = copies.filter((item) => item.removable);
  const kept = removable.filter(
    (item) => item.scope === 'user' && !includeUser,
  );
  if (kept.length)
    stdout.write(
      `\n${kept.length} copy(ies) in your home directory are kept; add --global to remove them.\n`,
    );
  return removable.filter((item) => !kept.includes(item));
}

async function confirmed(count, { yes, stdin, stdout, stderr, confirm }) {
  if (yes) return true;
  if (!confirm && !stdin.isTTY) {
    stderr.write(
      'Utakata UI: not removing without confirmation; rerun with --yes.\n',
    );
    return false;
  }
  const ask = confirm ?? ((question) => askYes(question, stdin, stdout));
  const question = `\nRemove ${count} copy(ies) listed above? [y/N] `;
  const approved = await ask(question);
  if (!approved) stdout.write('Nothing removed.\n');
  return approved;
}

// Links go first: removing a canonical copy before a link to it would leave
// the link dangling, and a dangling link is no longer removable.
async function linksFirst(items) {
  const links = [];
  const others = [];
  for (const item of items) {
    const entry = await lstatIfPresent(item.path);
    (entry?.isSymbolicLink() ? links : others).push(item);
  }
  return [...links, ...others];
}

async function removeAll(selected, { stdout, stderr }) {
  let failed = 0;
  const locks = new Set();
  for (const item of await linksFirst(selected)) {
    try {
      await removeCopy(item);
      stdout.write(`removed\t${item.path}\n`);
      if (item.lockFile) locks.add(item.lockFile);
    } catch (error) {
      failed += 1;
      stderr.write(`Utakata UI: kept ${item.path}: ${error.message}\n`);
    }
  }
  for (const lockFile of locks)
    stdout.write(
      `\n${lockFile} still lists utakata-ui. Run "npx skills remove utakata-ui" or delete that entry so it is not restored.\n`,
    );
  return failed;
}

const packagedHint =
  '\nNo packaged Skill is linked yet. With pnpm 12.11 or later, approve it with pnpm approve (or run pnpm install if it is already approved).\n';

const isAliased = (item) =>
  item.scope === 'project' && basename(item.path) === pnpmAlias;

// Says how the packaged Skill is linked once cleaning is over. A plain
// `pnpm install` keeps the alias even after the name is free again.
function linkHint(copies) {
  if (!copies.some((item) => item.kind === 'package')) return packagedHint;
  if (!copies.some(isAliased)) return '';
  const taken = copies.some(
    (item) =>
      item.scope === 'project' &&
      item.kind !== 'package' &&
      basename(item.path) === skillName,
  );
  return (
    `\nThe packaged Skill is linked as ${pnpmAlias}, because another ${skillName} entry existed when pnpm linked it. ` +
    `${taken ? `Remove the remaining ${skillName} entries listed above, then run` : 'Run'} "pnpm install --force" to link it as ${skillName}.\n`
  );
}

async function clean(values, io) {
  const cwd = resolve(values.cwd ?? process.cwd());
  const projectRoot = (await projectRootFor(cwd)) ?? cwd;
  const copies = await findSkillCopies({ projectRoot, home: io.home });
  if (!copies.length) {
    io.stdout.write('No utakata-ui Skill copies found.\n');
    return 0;
  }
  for (const item of copies) io.stdout.write(`${describeCopy(item)}\n`);
  const selected = selectCopies(copies, values.global, io.stdout);
  if (!selected.length) {
    io.stdout.write('\nNothing to remove.\n');
    if (copies.some(isAliased)) io.stdout.write(linkHint(copies));
    return 0;
  }
  if (values['dry-run']) {
    io.stdout.write(`\n[dry-run] Would remove ${selected.length} copy(ies).\n`);
    return 0;
  }
  if (!(await confirmed(selected.length, { ...io, yes: values.yes }))) return 1;
  const failed = await removeAll(selected, io);
  io.stdout.write(
    linkHint(await findSkillCopies({ projectRoot, home: io.home })),
  );
  return failed ? 1 : 0;
}

// Exit codes: 0 listed, nothing to remove, or every selected copy removed;
// 1 removal not confirmed or failed; 2 invalid arguments.
export async function runSkills(args, options = {}) {
  const io = {
    stdin: process.stdin,
    stdout: process.stdout,
    stderr: process.stderr,
    home: homedir(),
    ...options,
  };
  const values = parseCommand(args, io);
  return typeof values === 'number' ? values : clean(values, io);
}
