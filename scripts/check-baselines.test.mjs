import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { addedEntries, baselines } from './check-baselines.mjs';

// A pre-commit hook exports the caller's Git index; the fixtures must not use it.
const environment = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
);

/** A temporary repository with the real scripts, both baselines and A, B. */
function repository(t) {
  const directory = mkdtempSync(join(tmpdir(), 'check-baselines-'));
  t.after(() => rmSync(directory, { recursive: true }));
  const options = { cwd: directory, env: environment, encoding: 'utf8' };
  const git = (...args) =>
    execFileSync('git', args, {
      ...options,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  const write = (path, content) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const list = (path, key, items) =>
    write(path, JSON.stringify({ comment: 'fixture', [key]: items }));
  const commit = () => {
    git('add', '--all');
    git(
      '-c',
      'user.name=CI fixture',
      '-c',
      'user.email=ci@example.invalid',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=.git/no-hooks',
      'commit',
      '--quiet',
      '--allow-empty',
      '-m',
      'fixture',
    );
    return git('rev-parse', 'HEAD');
  };
  const run = (command, args, env = {}) => {
    const result = spawnSync(command, args, {
      ...options,
      env: { ...environment, ...env },
    });
    return { status: result.status, output: result.stdout + result.stderr };
  };
  git('init', '--quiet');
  mkdirSync(join(directory, 'scripts'));
  for (const name of ['base-revision.mjs', 'check-baselines.mjs'])
    cpSync(join(import.meta.dirname, name), join(directory, 'scripts', name));
  for (const { path, initialPath, key } of baselines) {
    list(initialPath, key, ['A', 'B']);
    list(path, key, ['A', 'B']);
  }
  return {
    directory,
    git,
    write,
    list,
    commit,
    run,
    check: (...args) =>
      run(process.execPath, ['scripts/check-baselines.mjs', ...args]),
  };
}

for (const { path, initialPath, key } of baselines) {
  test(`${path} may shrink or stay unchanged`, (t) => {
    const { list, commit, check } = repository(t);
    const base = commit();
    assert.equal(check(base).status, 0);
    list(path, key, ['B']);
    assert.equal(check(base).status, 0);
  });

  test(`${path} rejects a removed entry that returns with an already verified tree`, (t) => {
    const { git, list, commit, check } = repository(t);
    const verified = commit();
    list(path, key, ['B']);
    const base = commit();
    list(path, key, ['A', 'B']);
    const head = commit();
    // Gate hashes only see the tree, so they match the older passing run.
    assert.equal(
      git('rev-parse', `${verified}^{tree}`),
      git('rev-parse', `${head}^{tree}`),
    );
    const { status, output } = check(base);
    assert.equal(status, 1);
    assert.ok(output.includes(`${path}: 1 added since ${base}\n  - A\n`));
  });

  test(`${path} is compared with the initial list when absent at the base`, (t) => {
    const { directory, list, commit, check } = repository(t);
    rmSync(join(directory, path));
    const base = commit();
    list(path, key, ['A']);
    assert.equal(check(base).status, 0);
    list(path, key, ['A', 'C']);
    const { status, output } = check(base);
    assert.equal(status, 1);
    assert.match(output, / {2}- C\n/);
    rmSync(join(directory, initialPath));
    assert.equal(check(base).status, 1);
  });

  test(`${path} fails when either side is missing, malformed or misshapen`, (t) => {
    const { directory, write, list, commit, check } = repository(t);
    const valid = commit();
    const invalid = ['{', 'null', '{}', `{"${key}":"A"}`, `{"${key}":[1]}`];
    for (const content of invalid) {
      write(path, content);
      assert.equal(check(valid).status, 1, `current: ${content}`);
      const base = commit();
      list(path, key, []);
      assert.equal(check(base).status, 1, `base: ${content}`);
    }
    rmSync(join(directory, path));
    assert.equal(check(valid).status, 1);
  });
}

test('a missing or unresolvable base revision fails', (t) => {
  const { commit, check } = repository(t);
  commit();
  assert.equal(check('HEAD').status, 0);
  for (const args of [
    [],
    [''],
    ['--name-only'],
    ['origin/main'],
    ['0'.repeat(40)],
  ])
    assert.equal(check(...args).status, 1, JSON.stringify(args));
});

test('added entries keep their order and ignore removals', () => {
  assert.deepEqual(
    addedEntries({ list: ['D', 'A', 'C'] }, { list: ['A', 'B'] }, 'list'),
    ['D', 'C'],
  );
});

const workflow = readFileSync(
  new URL('../.github/workflows/quality.yml', import.meta.url),
  'utf8',
);
const [scopeHeader, scopeSteps] = workflow
  .split('\n  scope:\n')[1]
  .split('\n  checks:\n')[0]
  .split('\n    steps:\n');
const steps = scopeSteps.split(/^ {6}- /m);
const index = steps.findIndex((step) =>
  step.includes('node scripts/check-baselines.mjs'),
);

test('the never-reused scope job checks baselines unconditionally before selecting gates', () => {
  assert.doesNotMatch(scopeHeader, /^ {4}(if|continue-on-error):/m);
  assert.ok(index > 0);
  assert.doesNotMatch(steps[index], /^ {8}(if|continue-on-error):/m);
  assert.match(steps[index - 1], /^name: Verify AEL architecture contracts\n/);
  assert.match(
    steps[index - 1],
    /git fetch --no-tags origin refs\/heads\/main:refs\/remotes\/origin\/main\n\s+git merge-base --is-ancestor origin\/main HEAD\n/,
  );
  assert.ok(
    index <
      steps.findIndex((step) =>
        step.includes('run: node scripts/ci-scope.mjs'),
      ),
  );
  assert.match(steps[index], /EVENT_NAME: \$\{\{ github\.event_name \}\}\n/);
  assert.match(
    steps[index],
    /PUSH_BEFORE: \$\{\{ github\.event\.before \}\}\n/,
  );
});

test('the workflow step compares PRs and manual runs with origin/main and pushes with the previous tip', (t) => {
  const { git, list, commit, run } = repository(t);
  // Stop at the next dedented line, such as a comment before the next step.
  const script = steps[index].match(/^ {8}run: \|\n((?: {10}.*\n?)+)/m)[1];
  const step = (EVENT_NAME, PUSH_BEFORE = '') =>
    run('bash', ['-e', '-o', 'pipefail', '-c', script], {
      EVENT_NAME,
      PUSH_BEFORE,
    }).status;
  const [{ path, key }] = baselines;
  const full = commit();
  list(path, key, ['B']);
  const shrunk = commit();
  list(path, key, ['A', 'B']);
  commit();
  for (const event of ['pull_request', 'workflow_dispatch']) {
    git('update-ref', 'refs/remotes/origin/main', full);
    assert.equal(step(event), 0, event);
    git('update-ref', 'refs/remotes/origin/main', shrunk);
    assert.equal(step(event), 1, event);
  }
  // After a push, origin/main is already the pushed commit.
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  assert.equal(step('push', full), 0);
  assert.equal(step('push', shrunk), 1);
  assert.equal(step('push'), 1);
});

test('PRs to a release branch are compared with that branch', (t) => {
  assert.match(steps[index], /BASE_REF: \$\{\{ github\.base_ref \}\}\n/);
  assert.match(
    steps[index - 1],
    /git fetch --no-tags origin "refs\/heads\/\$BASE_REF:refs\/remotes\/origin\/\$BASE_REF"\n\s+git merge-base --is-ancestor "origin\/\$BASE_REF" HEAD\n/,
  );
  const { git, list, commit, run } = repository(t);
  const script = steps[index].match(/^ {8}run: \|\n((?: {10}.*\n?)+)/m)[1];
  const step = (BASE_REF) =>
    run('bash', ['-e', '-o', 'pipefail', '-c', script], {
      BASE_REF,
      EVENT_NAME: 'pull_request',
      PUSH_BEFORE: '',
    }).status;
  const [{ path, key }] = baselines;
  const full = commit();
  list(path, key, ['B']);
  git('update-ref', 'refs/remotes/origin/main', commit());
  list(path, key, ['A', 'B']);
  commit();
  const release = 'claude/release-2.0.0';
  git('update-ref', `refs/remotes/origin/${release}`, full);
  assert.equal(step(release), 0);
  assert.equal(step('main'), 1);
});
