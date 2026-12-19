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

export const skillName = 'utakata-ui';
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

// Finds the `utakata-ui` entry of an `npx skills` lock file without relying on
// its exact layout, and accepts it only when it names this repository.
function lockEntry(value) {
  if (!value || typeof value !== 'object') return undefined;
  for (const [key, child] of Object.entries(value)) {
    if (
      child &&
      typeof child === 'object' &&
      (key === skillName || child.name === skillName) &&
      JSON.stringify(child).toLowerCase().includes(repository)
    )
      return child;
    const found = lockEntry(child);
    if (found) return found;
  }
  return undefined;
}

async function lockedBy(base) {
  for (const name of lockFiles) {
    const text = await readIfPresent(join(base, name));
    if (!text) continue;
    try {
      const entry = lockEntry(JSON.parse(text));
      if (entry)
        return {
          lockFile: join(base, name),
          revision:
            typeof entry.commit === 'string'
              ? entry.commit
              : typeof entry.ref === 'string'
                ? entry.ref
                : null,
        };
    } catch {
      // An unreadable lock file attributes nothing.
    }
  }
  return undefined;
}

async function packageVersion(target) {
  const packageRoot = resolve(target, '..', '..');
  const text = await readIfPresent(join(packageRoot, 'package.json'));
  try {
    const metadata = JSON.parse(text ?? '');
    return metadata.name === '@utakata-ui/react' &&
      typeof metadata.version === 'string'
      ? metadata.version
      : null;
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

// Classifies one `<directory>/utakata-ui` entry. `kind` is one of:
// package     the copy shipped in node_modules/@utakata-ui/react (kept)
// gh-skill    installed by `gh skill install` from this repository
// skills-cli  installed by `npx skills add` from this repository
// untracked   no installer record (a manual copy or a repository symlink)
// broken      a symlink whose target no longer exists
// unreadable  the entry could not be inspected
async function classify(path, scope, base) {
  let entry;
  try {
    entry = await lstatIfPresent(path);
  } catch {
    return copy(path, scope, base, { kind: 'unreadable' });
  }
  if (!entry) return undefined;
  let target;
  try {
    target = await realpath(path);
  } catch (error) {
    if (entry.isSymbolicLink() && missing.includes(error.code))
      return copy(path, scope, base, { kind: 'broken' });
    return copy(path, scope, base, { kind: 'unreadable' });
  }
  if (`${target}${sep}`.includes(packagePath))
    return copy(path, scope, base, {
      kind: 'package',
      realPath: target,
      version: await packageVersion(target),
    });
  let meta;
  try {
    const text = await readIfPresent(join(target, 'SKILL.md'));
    if (text === undefined)
      return copy(path, scope, base, { realPath: target });
    meta = frontmatter(text);
  } catch {
    return copy(path, scope, base, { kind: 'unreadable', realPath: target });
  }
  if (meta.name && meta.name !== skillName) return undefined;
  if (fromRepository(meta['github-repo']))
    return copy(path, scope, base, {
      kind: 'gh-skill',
      realPath: target,
      revision: meta['github-pinned'] || meta['github-ref'] || null,
      removable: true,
    });
  const locked = await lockedBy(base);
  if (locked)
    return copy(path, scope, base, {
      kind: 'skills-cli',
      realPath: target,
      revision: locked.revision,
      lockFile: locked.lockFile,
      removable: true,
    });
  return copy(path, scope, base, { realPath: target });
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
    }
  return found;
}

/**
 * Lists `utakata-ui` Skill copies an agent could read for this project.
 * Read-only: it never follows a copy outside the inspected paths for writing.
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

// Exit codes: 0 listed, nothing to remove, or every selected copy removed;
// 1 removal not confirmed or failed; 2 invalid arguments.
export async function runSkills(
  args,
  {
    stdin = process.stdin,
    stdout = process.stdout,
    stderr = process.stderr,
    home = homedir(),
    confirm,
  } = {},
) {
  let values;
  let positionals;
  try {
    ({ values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        cwd: { type: 'string' },
        global: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        yes: { type: 'boolean', short: 'y' },
        help: { type: 'boolean', short: 'h' },
      },
    }));
  } catch (error) {
    stderr.write(`Utakata UI: ${error.message}\n${usage}`);
    return 2;
  }
  if (values.help) {
    stdout.write(usage);
    return 0;
  }
  if (positionals.length !== 1 || positionals[0] !== 'clean') {
    stderr.write(`Utakata UI: expected "skills clean"\n${usage}`);
    return 2;
  }
  const cwd = resolve(values.cwd ?? process.cwd());
  const projectRoot = (await projectRootFor(cwd)) ?? cwd;
  const copies = await findSkillCopies({ projectRoot, home });
  if (!copies.length) {
    stdout.write('No utakata-ui Skill copies found.\n');
    return 0;
  }
  for (const item of copies) stdout.write(`${describeCopy(item)}\n`);
  const selected = copies.filter(
    (item) => item.removable && (item.scope === 'project' || values.global),
  );
  const skippedUser = copies.filter(
    (item) => item.removable && item.scope === 'user' && !values.global,
  );
  if (skippedUser.length)
    stdout.write(
      `\n${skippedUser.length} copy(ies) in your home directory are kept; add --global to remove them.\n`,
    );
  if (!selected.length) {
    stdout.write('\nNothing to remove.\n');
    return 0;
  }
  if (values['dry-run']) {
    stdout.write(`\n[dry-run] Would remove ${selected.length} copy(ies).\n`);
    return 0;
  }
  let approved = values.yes;
  if (!approved) {
    if (!confirm && !stdin.isTTY) {
      stderr.write(
        'Utakata UI: not removing without confirmation; rerun with --yes.\n',
      );
      return 1;
    }
    approved = await (confirm ?? ((q) => askYes(q, stdin, stdout)))(
      `\nRemove ${selected.length} copy(ies) listed above? [y/N] `,
    );
  }
  if (!approved) {
    stdout.write('Nothing removed.\n');
    return 1;
  }
  let failed = 0;
  const locks = new Set();
  for (const item of selected) {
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
  if (!copies.some((item) => item.kind === 'package'))
    stdout.write(
      '\nNo packaged Skill is linked yet. With pnpm 12.11 or later, approve it with pnpm approve (or run pnpm install if it is already approved).\n',
    );
  return failed ? 1 : 0;
}
