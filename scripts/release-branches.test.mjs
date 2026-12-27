import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import {
  compareVersions,
  releaseVersion,
  violations,
} from './release-branches.mjs';

const v2 = 'claude/release-2.0.0';
const v21 = 'claude/release-2.1.0';
const v210 = 'claude/release-2.10.0';
const check = (overrides) =>
  violations({
    base: 'main',
    head: 'fix/1-bug',
    pending: [v2, v21],
    foreign: [],
    baseVersion: '1.2.1',
    version: '1.2.1',
    ...overrides,
  });

test('release branch names carry a plain version', () => {
  assert.equal(releaseVersion(v21), '2.1.0');
  for (const name of [
    'main',
    'claude/release-2.1',
    'claude/release-02.1.0',
    'claude/release-2.1.0-rc.1',
    'feat/claude/release-2.1.0',
  ])
    assert.equal(releaseVersion(name), undefined, name);
  assert.ok(compareVersions('2.10.0', '2.9.0') > 0);
  assert.match(check({ base: 'claude/release-next' })[0], /名前/);
});

test('work branches may target main or a release branch', () => {
  assert.deepEqual(check(), []);
  assert.deepEqual(check({ version: '1.2.2' }), []);
  const work = { base: v21, baseVersion: '2.0.0', version: '2.0.0' };
  assert.deepEqual(check(work), []);
  assert.deepEqual(check({ ...work, version: '2.1.0' }), []);
  assert.match(check({ ...work, version: '2.2.0' })[0], /2\.2\.0/);
});

test('main takes minor and major versions only from a release branch', () => {
  assert.match(check({ version: '1.3.0' })[0], /claude\/release-1\.3\.0/);
  assert.match(check({ version: '2.0.0' })[0], /claude\/release-2\.0\.0/);
});

test('work on a later release cannot enter an earlier branch', () => {
  assert.match(check({ foreign: [v21] })[0], /claude\/release-2\.1\.0/);
});

test('releases reach main in order and with their own version', () => {
  assert.deepEqual(check({ head: v2, version: '2.0.0' }), []);
  // The next release still contains 2.0.0 until it is prepared.
  const early = check({ head: v21, version: '2.0.0' });
  assert.equal(early.length, 2);
  assert.match(early[0], /ベースは claude\/release-2\.0\.0/);
  assert.match(early[1], /版を 2\.1\.0/);
  assert.deepEqual(
    check({ base: v2, head: v21, baseVersion: '2.0.0', version: '2.0.0' }),
    [],
  );
  // Published: 2.0.0 is no longer pending.
  const after = { head: v21, pending: [v21], baseVersion: '2.0.0' };
  assert.match(check({ ...after, version: '2.0.0' })[0], /版を 2\.1\.0/);
  assert.deepEqual(check({ ...after, version: '2.1.0' }), []);
});

test('an earlier release may be merged into a later one directly', () => {
  const sync = { base: v21, head: v2, baseVersion: '2.0.0' };
  assert.deepEqual(check({ ...sync, version: '2.0.0' }), []);
  assert.match(check({ ...sync, version: '2.2.0' })[0], /2\.2\.0/);
});

test('a release starts from the nearest earlier release', () => {
  const next = { head: v210, pending: [v2, v21, v210], baseVersion: '2.0.0' };
  assert.match(check({ ...next, base: v2, version: '2.0.0' })[0], /2\.1\.0/);
  assert.deepEqual(check({ ...next, base: v21, version: '2.0.0' }), []);
});

test('the command reads branches, versions and merges from Git', () => {
  const root = mkdtempSync(join(tmpdir(), 'branch-policy-'));
  // A hook may export GIT_DIR or GIT_INDEX_FILE for the real repository.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
  );
  try {
    const scripts = join(root, 'scripts');
    mkdirSync(scripts);
    mkdirSync(join(root, 'packages/react'), { recursive: true });
    for (const file of ['release-branches.mjs', 'base-revision.mjs'])
      execFileSync('cp', [resolve(import.meta.dirname, file), scripts]);
    const git = (...args) =>
      execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim();
    const commit = (name, version) => {
      writeFileSync(join(root, name), name);
      if (version)
        writeFileSync(
          join(root, 'packages/react/package.json'),
          JSON.stringify({ version }),
        );
      git('add', '.');
      git('commit', '-qm', name);
    };
    const publish = (branch) =>
      git('update-ref', `refs/remotes/origin/${branch}`, branch);
    const run = (base, head) => {
      git('checkout', '-q', '--detach', base);
      git('merge', '-q', '--no-ff', '-m', 'merge', head);
      return spawnSync('node', ['scripts/release-branches.mjs'], {
        cwd: root,
        encoding: 'utf8',
        env: { ...env, BASE_REF: base, HEAD_REF: head },
      });
    };

    git('init', '-q', '-b', 'main');
    git('config', 'user.name', 'test');
    git('config', 'user.email', 'test@example.com');
    git('config', 'commit.gpgsign', 'false');
    git('config', 'core.hooksPath', '/dev/null');
    commit('base', '1.0.0');
    git('checkout', '-qb', 'fix/shared');
    commit('shared');
    git('checkout', '-qb', v2, 'main');
    commit('v2', '2.0.0');
    git('merge', '-q', '--no-ff', '-m', 'shared', 'fix/shared');
    git('checkout', '-qb', 'feat/v2');
    commit('feature');
    git('checkout', '-qb', v21, v2);
    commit('v21');
    for (const branch of ['main', v2, v21]) publish(branch);

    const passes = (base, head) => {
      const result = run(base, head);
      assert.equal(result.status, 0, `${head} -> ${base}: ${result.stderr}`);
    };
    const fails = (base, head, message) => {
      const result = run(base, head);
      assert.equal(result.status, 1, `${head} -> ${base}: ${result.stdout}`);
      assert.match(result.stderr, message);
    };
    passes(v2, 'feat/v2');
    passes('main', v2);
    passes(v2, v21);
    // Merged into 2.0.0 as well, but it holds nothing of that release.
    passes('main', 'fix/shared');
    fails(
      'main',
      'feat/v2',
      /claude\/release-2\.0\.0 の変更が main に入ります/,
    );
    fails('main', v21, /ベースは claude\/release-2\.0\.0/);

    // A later release takes earlier ones in, never the reverse.
    git('checkout', '-qb', 'feat/v21', v21);
    commit('later');
    fails(v2, 'feat/v21', /claude\/release-2\.1\.0 の変更が/);
    git('checkout', '-q', v2);
    commit('newer v2');
    publish(v2);
    git('checkout', '-qb', 'sync', v2);
    commit('sync');
    passes(v21, 'sync');

    passes(v21, v2);

    // Once 2.0.0 is in main, 2.1.0 targets main and needs its own version.
    git('checkout', '-q', 'main');
    git('merge', '-q', '--no-ff', '-m', 'release', v2);
    publish('main');
    fails('main', v21, /版を 2\.1\.0/);
    git('checkout', '-q', v21);
    commit('prepare', '2.1.0');
    publish(v21);
    passes('main', v21);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
