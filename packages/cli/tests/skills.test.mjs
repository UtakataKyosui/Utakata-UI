import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/utakata-ui.mjs', import.meta.url));

async function temp(run) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'utakata-skills-')));
  try {
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

const exists = async (path) => Boolean(await lstat(path).catch(() => null));

function cli(args, { home, input = '' } = {}) {
  return spawnSync(process.execPath, [bin, ...args], {
    encoding: 'utf8',
    input,
    env: { ...process.env, HOME: home, USERPROFILE: home },
  });
}

async function skill(dir, frontmatter = []) {
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, 'SKILL.md'),
    [
      '---',
      'name: utakata-ui',
      'description: Utakata-UI guide',
      ...frontmatter,
      '---',
      '',
      '# Guide',
      '',
    ].join('\n'),
  );
  return dir;
}

// What `gh skill install` writes: frontmatter tracking metadata.
const ghMetadata = (repo = 'https://github.com/UtakataKyosui/Utakata-UI') => [
  'metadata:',
  `  github-repo: ${repo}`,
  '  github-path: packages/react/skills/utakata-ui',
  '  github-ref: v1.1.0',
  '  github-tree-sha: 0123456789abcdef',
];

async function project(root) {
  const app = join(root, 'app');
  const home = join(root, 'home');
  await mkdir(home, { recursive: true });
  await mkdir(app, { recursive: true });
  await writeFile(
    join(app, 'package.json'),
    JSON.stringify({ name: 'app', dependencies: { '@utakata-ui/react': '1' } }),
  );
  return { app, home };
}

// The Skill shipped in the package, linked the way pnpm links it.
async function packagedLink(app, directory, name = 'utakata-ui') {
  const packageRoot = join(app, 'node_modules/@utakata-ui/react');
  await mkdir(packageRoot, { recursive: true });
  await writeFile(
    join(packageRoot, 'package.json'),
    JSON.stringify({ name: '@utakata-ui/react', version: '1.2.0' }),
  );
  const target = await skill(join(packageRoot, 'skills/utakata-ui'));
  await mkdir(join(app, directory), { recursive: true });
  const link = join(app, directory, name);
  await symlink(target, link);
  return link;
}

function report(app, home) {
  const result = cli(['info', '--json', '--cwd', app], { home });
  return JSON.parse(result.stdout);
}

test('info lists GitHub copies next to the packaged Skill and warns', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    await packagedLink(app, '.agents/skills');
    await skill(join(app, '.claude/skills/utakata-ui'), ghMetadata());
    const { skills } = report(app, home);
    assert.equal(skills.status, 'scanned');
    const kinds = Object.fromEntries(
      skills.copies.map((item) => [item.kind, item]),
    );
    assert.equal(kinds.package.version, '1.2.0');
    assert.equal(kinds.package.removable, false);
    assert.equal(kinds['gh-skill'].revision, 'v1.1.0');
    assert.equal(kinds['gh-skill'].removable, true);
    const text = cli(['info', '--cwd', app], { home }).stdout;
    assert.match(text, /installed with gh skill install/);
    assert.match(text, /Run utakata-ui skills clean/);
  }));

test('info does not warn when only the packaged Skill is linked', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    await packagedLink(app, '.claude/skills');
    const text = cli(['info', '--cwd', app], { home }).stdout;
    assert.match(text, /packaged with @utakata-ui\/react/);
    assert.doesNotMatch(text, /skills clean/);
  }));

test('clean removes gh skill and npx skills copies and keeps the rest', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const packaged = await packagedLink(app, '.codex/skills');
    const gh = await skill(join(app, '.claude/skills/utakata-ui'), [
      ...ghMetadata(),
    ]);
    // npx skills: a canonical copy in .agents/skills recorded in its lock.
    const canonical = await skill(join(app, '.agents/skills/utakata-ui'));
    await writeFile(
      join(app, 'skills-lock.json'),
      JSON.stringify({
        version: 2,
        skills: {
          'utakata-ui': {
            source: 'UtakataKyosui/Utakata-UI',
            commit: 'abc123',
          },
        },
      }),
    );
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await exists(gh), false);
    assert.equal(await exists(canonical), false);
    assert.equal(await exists(packaged), true);
    assert.match(result.stdout, /skills-lock\.json still lists utakata-ui/);
    assert.doesNotMatch(result.stdout, /No packaged Skill is linked/);
  }));

test('clean unlinks a symlinked copy without deleting its target', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const outside = await skill(join(root, 'elsewhere/utakata-ui'), [
      ...ghMetadata(),
    ]);
    await mkdir(join(app, '.claude/skills'), { recursive: true });
    const link = join(app, '.claude/skills/utakata-ui');
    await symlink(outside, link);
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await exists(link), false);
    assert.equal(await exists(join(outside, 'SKILL.md')), true);
    assert.match(result.stdout, /No packaged Skill is linked/);
  }));

test('clean keeps copies it cannot attribute to this repository', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const manual = await skill(join(app, '.claude/skills/utakata-ui'));
    const other = await skill(
      join(app, '.agents/skills/utakata-ui'),
      ghMetadata('https://github.com/someone/fork-of-utakata'),
    );
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await exists(manual), true);
    assert.equal(await exists(other), true);
    assert.match(result.stdout, /Nothing to remove/);
    assert.match(result.stdout, /no installer record/);
  }));

test('clean asks first and removes nothing without confirmation', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const gh = await skill(join(app, '.claude/skills/utakata-ui'), [
      ...ghMetadata(),
    ]);
    const refused = cli(['skills', 'clean', '--cwd', app], { home });
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /rerun with --yes/);
    assert.equal(await exists(gh), true);
    const dryRun = cli(['skills', 'clean', '--cwd', app, '--dry-run'], {
      home,
    });
    assert.equal(dryRun.status, 0);
    assert.match(dryRun.stdout, /\[dry-run\] Would remove 1/);
    assert.equal(await exists(gh), true);
  }));

test('clean answers the prompt through an injected confirmation', async () =>
  temp(async (root) => {
    const { runSkills } = await import('../src/skills.mjs');
    const { app, home } = await project(root);
    const gh = await skill(join(app, '.claude/skills/utakata-ui'), [
      ...ghMetadata(),
    ]);
    const out = [];
    const io = {
      stdout: { write: (text) => out.push(text) },
      stderr: { write: (text) => out.push(text) },
      home,
    };
    const questions = [];
    const declined = await runSkills(['clean', '--cwd', app], {
      ...io,
      confirm: async (question) => {
        questions.push(question);
        return false;
      },
    });
    assert.equal(declined, 1);
    assert.equal(questions.length, 1);
    assert.equal(await exists(gh), true);
    const accepted = await runSkills(['clean', '--cwd', app], {
      ...io,
      confirm: async () => true,
    });
    assert.equal(accepted, 0);
    assert.equal(await exists(gh), false);
  }));

test('home-directory copies are removed only with --global', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const user = await skill(join(home, '.claude/skills/utakata-ui'), [
      ...ghMetadata(),
    ]);
    const kept = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(kept.status, 0, kept.stderr);
    assert.match(kept.stdout, /add --global/);
    assert.equal(await exists(user), true);
    const removed = cli(
      ['skills', 'clean', '--cwd', app, '--yes', '--global'],
      {
        home,
      },
    );
    assert.equal(removed.status, 0, removed.stderr);
    assert.equal(await exists(user), false);
  }));

test('copies at the git root of a monorepo are found', async () =>
  temp(async (root) => {
    const home = join(root, 'home');
    await mkdir(home, { recursive: true });
    const repo = join(root, 'repo');
    await mkdir(join(repo, '.git'), { recursive: true });
    const app = join(repo, 'apps/web');
    await mkdir(app, { recursive: true });
    await writeFile(join(app, 'package.json'), '{"name":"web"}');
    const gh = await skill(join(repo, '.agents/skills/utakata-ui'), [
      ...ghMetadata(),
    ]);
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await exists(gh), false);
  }));

test('skills rejects unknown subcommands and options', async () =>
  temp(async (root) => {
    assert.equal(cli(['skills'], { home: root }).status, 2);
    assert.equal(cli(['skills', 'remove'], { home: root }).status, 2);
    assert.equal(cli(['skills', 'clean', '--force'], { home: root }).status, 2);
    const help = cli(['skills', '--help'], { home: root });
    assert.equal(help.status, 0);
    assert.match(help.stdout, /skills clean/);
  }));

test('the packaged SKILL.md is never removed even with --global', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const link = await packagedLink(app, '.claude/skills');
    const result = cli(['skills', 'clean', '--cwd', app, '--yes', '--global'], {
      home,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await exists(link), true);
    assert.equal(
      (await readFile(join(link, 'SKILL.md'), 'utf8')).includes('utakata-ui'),
      true,
    );
  }));

test('a lock entry does not claim a copy from another repository', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const canonical = await skill(join(app, '.agents/skills/utakata-ui'));
    const other = await skill(
      join(app, '.claude/skills/utakata-ui'),
      ghMetadata('https://github.com/someone/fork-of-utakata'),
    );
    await writeFile(
      join(app, 'skills-lock.json'),
      JSON.stringify({
        skills: { 'utakata-ui': { source: 'UtakataKyosui/Utakata-UI' } },
      }),
    );
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await exists(canonical), false);
    assert.equal(await exists(other), true);
  }));

test('links to a removed canonical copy are removed first', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const canonical = await skill(join(app, '.agents/skills/utakata-ui'));
    await writeFile(
      join(app, 'skills-lock.json'),
      JSON.stringify({
        skills: { 'utakata-ui': { source: 'UtakataKyosui/Utakata-UI' } },
      }),
    );
    await mkdir(join(app, '.codex/skills'), { recursive: true });
    const link = join(app, '.codex/skills/utakata-ui');
    await symlink(canonical, link);
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await exists(link), false);
    assert.equal(await exists(canonical), false);
  }));

// pnpm uses this name when another `utakata-ui` entry already exists.
const pnpmAlias = 'pnpm-@utakata-ui+react-utakata-ui';

test('the packaged Skill linked under the pnpm alias is recognized', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const alias = await packagedLink(app, '.claude/skills', pnpmAlias);
    const gh = await skill(
      join(app, '.claude/skills/utakata-ui'),
      ghMetadata(),
    );
    const { copies } = report(app, home).skills;
    assert.deepEqual(copies.map((item) => item.kind).sort(), [
      'gh-skill',
      'package',
    ]);
    const args = ['skills', 'clean', '--cwd', app, '--yes'];
    const cleaned = cli(args, { home });
    assert.equal(cleaned.status, 0, cleaned.stderr);
    assert.equal(await exists(gh), false);
    assert.equal(await exists(alias), true);
    assert.doesNotMatch(cleaned.stdout, /No packaged Skill is linked/);
    assert.match(cleaned.stdout, /Run "pnpm install --force"/);
    // The alias stays until pnpm relinks it, so a second run says so too.
    const again = cli(args, { home });
    assert.match(again.stdout, /Nothing to remove/);
    assert.match(again.stdout, /Run "pnpm install --force"/);
  }));

test('the alias hint asks to remove a copy that clean keeps', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    await packagedLink(app, '.claude/skills', pnpmAlias);
    const manual = await skill(join(app, '.claude/skills/utakata-ui'));
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.equal(await exists(manual), true);
    assert.match(result.stdout, /Remove the remaining utakata-ui entries/);
  }));

test('an entry with the alias name that is not packaged is ignored', async () =>
  temp(async (root) => {
    const { app, home } = await project(root);
    const other = await skill(
      join(app, '.claude/skills', pnpmAlias),
      ghMetadata(),
    );
    const result = cli(['skills', 'clean', '--cwd', app, '--yes'], { home });
    assert.match(result.stdout, /No utakata-ui Skill copies found/);
    assert.equal(await exists(other), true);
  }));
