import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  buildEvidence,
  cachedEvidence,
  evidenceCachePrefix,
  evidenceCandidates,
  findWholeProof,
  fingerprints,
  fingerprintsForEntries,
  listRuns,
  releaseEvidence,
  resolveRunEvidence,
  retryTransient,
  selectEvidence,
  transientError,
  trustedRun,
  validateRecord,
  versionOnlyChange,
  versionOnlyPackages,
  withPullRequestTargets,
} from './ci-evidence.mjs';
import { gatesPassed } from './ci-gate.mjs';
import {
  browserJobNames,
  browserJobs,
  evidenceGates,
  requiredJobs,
  selectScope,
} from './ci-policy.mjs';
import { passingFiles, selectSuiteEvidence } from './ci-suites.mjs';
import { maxReuseAgeMs } from './verified-runs.mjs';

const now = Date.parse('2026-11-11T00:00:00Z');
const repository = 'owner/project';
const sha = 'a'.repeat(40);
const inputs = Object.fromEntries(
  ['whole', ...evidenceGates].map((gate, i) => [
    gate,
    String(i + 1).repeat(64),
  ]),
);
const results = Object.fromEntries(
  evidenceGates.map((gate) => [gate, 'success']),
);
const run = {
  id: 12,
  run_attempt: 1,
  head_sha: sha,
  head_branch: 'feature',
  status: 'completed',
  event: 'pull_request',
  conclusion: 'success',
  updated_at: new Date(now - 1000).toISOString(),
  repository: { full_name: repository },
  head_repository: { full_name: repository },
  pull_requests: [{ base: { ref: 'main' } }],
};
const proof = {
  version: 1,
  repository,
  runId: 12,
  attempt: 1,
  sha,
  complete: true,
  expiresAt: new Date(now + maxReuseAgeMs - 2000).toISOString(),
  fingerprints: inputs,
  results,
};
const jobs = [
  ...['checks', 'unit', 'build', 'docs', 'accessibility'],
  ...browserJobNames,
].map((name) => ({ name, conclusion: 'success' }));
const record = (overrides = {}) =>
  validateRecord({
    run,
    proof,
    jobs,
    repository,
    sourceInputs: inputs,
    now,
    ...overrides,
  });
const needed = Object.fromEntries(evidenceGates.map((gate) => [gate, true]));
const browserKeys = browserJobs.map((job) => `browser:${job.id}`);

test('suite inputs retain shared implementation, CSS and environment and isolate dedicated specs', () => {
  const entry = (path, oid = 'original') => ({ path, oid, mode: '100644' });
  const entries = ['Alert', 'Badge', 'Chart', 'InputGroup', 'Table', 'Textarea']
    .flatMap((name) => [
      entry(`.ael/react-components/${name}.k`),
      entry(`packages/react/src/components/${name}.tsx`),
      entry(`packages/react/src/tests/${name}.test.tsx`),
      entry(
        `tests/browser/${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}.spec.ts`,
      ),
    ])
    .concat([
      entry('packages/react/src/styles/base.css'),
      entry('pnpm-lock.yaml'),
      entry('.github/workflows/browser.yml'),
      entry('.ael/ael.pins'),
    ]);
  const readBlob = (path) => {
    const component = path.split('/').at(-1).replace('.k', '');
    return `owns = [impl.glob("packages/react/src/components/${component}.tsx")]`;
  };
  const calculate = (path) =>
    fingerprintsForEntries(
      entries.map((item) =>
        item.path === path ? entry(path, 'changed') : item,
      ),
      readBlob,
    ).suites;
  const original = calculate();
  const browserEdit = calculate('tests/browser/alert.spec.ts');
  assert.equal(browserEdit.browser.badge, original.browser.badge);
  assert.notEqual(browserEdit.browser.alert, original.browser.alert);
  assert.deepEqual(browserEdit.unit, original.unit);
  const unitEdit = calculate('packages/react/src/tests/Badge.test.tsx');
  assert.equal(unitEdit.unit.alert, original.unit.alert);
  assert.notEqual(unitEdit.unit.badge, original.unit.badge);
  const implementation = calculate('packages/react/src/components/Alert.tsx');
  for (const [dependency, consumer] of [
    ['Table', 'chart'],
    ['Textarea', 'input-group'],
  ]) {
    const changed = calculate(
      `packages/react/src/components/${dependency}.tsx`,
    );
    for (const type of ['unit', 'browser']) {
      assert.ok(original[type][consumer]);
      assert.notEqual(changed[type][consumer], original[type][consumer]);
    }
  }
  for (const type of ['unit', 'browser']) {
    assert.notEqual(implementation[type].alert, original[type].alert);
    assert.equal(implementation[type].badge, original[type].badge);
  }
  for (const path of [
    'packages/react/src/styles/base.css',
    '.github/workflows/browser.yml',
    'pnpm-lock.yaml',
  ]) {
    assert.notEqual(
      calculate(path).browser.badge,
      original.browser.badge,
      path,
    );
    assert.notEqual(calculate(path).unit.badge, original.unit.badge, path);
  }
  assert.deepEqual(calculate('.ael/ael.pins'), original);
});

test('partial suite passes retain exact source and cannot prove a whole job', () => {
  const suiteInputs = {
    ...inputs,
    suites: {
      unit: { alert: inputs.unit },
      browser: { alert: inputs.browser },
    },
  };
  const chromium = browserJobs.find(({ id }) => id === 'chromium-light').name;
  const prior = {
    fingerprint: inputs.browser,
    sha,
    runId: 10,
    attempt: 1,
    expiresAt: proof.expiresAt,
  };
  const partial = buildEvidence({
    scope: {
      full: 'true',
      tests: 'true',
      browser_plan: JSON.stringify(browserJobNames),
      suite_reuse: JSON.stringify({ 'chromium-light': { alert: prior } }),
    },
    results: {
      unit: { result: 'success' },
      'browser-accessibility': { result: 'success' },
    },
    inputs: suiteInputs,
    repository,
    runId: run.id,
    attempt: 1,
    sha,
    now: now - 2000,
  });
  const verified = record({
    proof: partial,
    sourceInputs: suiteInputs,
    jobs: jobs.map((job) => ({
      ...job,
      steps: [
        { name: 'Verify component suite reports', conclusion: 'success' },
      ],
    })),
  });
  assert.equal(verified.complete, false);
  assert.equal(verified.browserJobs[chromium], 'absent');
  assert.deepEqual(
    selectSuiteEvidence(
      suiteInputs,
      [verified],
      ['unit', 'chromium-light', 'chromium-dark'],
      now,
    ),
    {
      unit: { alert: { ...prior, fingerprint: inputs.unit, runId: run.id } },
      'chromium-dark': { alert: { ...prior, runId: run.id } },
    },
  );
  const originalRun = { ...run, id: prior.runId, head_branch: 'another-pr' };
  const original = record({
    run: originalRun,
    proof: {
      ...partial,
      runId: originalRun.id,
      suiteRuns: { 'chromium-light': ['alert'] },
      suiteExpiresAt: prior.expiresAt,
      partialSuites: undefined,
    },
    sourceInputs: suiteInputs,
    jobs: jobs.map((job) => ({
      ...job,
      steps: [
        { name: 'Verify component suite reports', conclusion: 'success' },
      ],
    })),
  });
  assert.deepEqual(
    selectSuiteEvidence(
      suiteInputs,
      [verified, original],
      ['chromium-light'],
      now,
    ),
    { 'chromium-light': { alert: prior } },
  );
  const latestWithoutReport = record({
    proof: partial,
    sourceInputs: suiteInputs,
  });
  const latestFailed = record({
    proof: { ...partial, results: { ...partial.results, unit: 'failure' } },
    sourceInputs: suiteInputs,
    jobs: jobs.map((job) =>
      job.name === 'unit' ? { ...job, conclusion: 'failure' } : job,
    ),
  });
  for (const latest of [
    latestWithoutReport,
    latestFailed,
    { suiteBarrier: true },
    { ...verified, suiteExpiresAt: new Date(now).toISOString() },
  ])
    assert.deepEqual(
      selectSuiteEvidence(suiteInputs, [latest, verified], ['unit'], now),
      {},
    );
  const altered = {
    ...partial,
    fingerprints: { ...suiteInputs, suites: { unit: { alert: inputs.whole } } },
  };
  assert.deepEqual(
    selectSuiteEvidence(
      suiteInputs,
      [record({ proof: altered, sourceInputs: suiteInputs })],
      ['unit'],
      now,
    ),
    {},
  );
});

test('runner reports reject incomplete suites, flaky passes, and the wrong theme', () => {
  const unit = (statuses) =>
    passingFiles(
      'unit',
      {
        success: true,
        testResults: [
          {
            name: '/repo/Badge.test.tsx',
            status: 'passed',
            assertionResults: statuses.map((status) => ({ status })),
          },
        ],
      },
      '/repo',
    );
  assert.deepEqual([...unit(['passed'])], ['Badge.test.tsx']);
  for (const statuses of [[], ['passed', 'pending'], ['todo']])
    assert.equal(unit(statuses).size, 0);
  const result = {
    projectName: 'chromium-light',
    expectedStatus: 'passed',
    status: 'expected',
    results: [{ status: 'passed' }],
  };
  const browser = (tests, project = 'chromium-light') =>
    passingFiles(project, {
      suites: [{ file: 'badge.spec.ts', specs: [{ tests }] }],
    });
  assert.deepEqual([...browser([result])], ['tests/browser/badge.spec.ts']);
  assert.equal(browser([result], 'chromium-dark').size, 0);
  for (const invalid of [
    { ...result, results: [] },
    { ...result, results: [{ status: 'timedOut' }] },
    { ...result, results: [{ status: 'failed' }, { status: 'passed' }] },
  ])
    assert.equal(browser([result, invalid]).size, 0);
});

test('scoped Chromium cannot prove a full browser run or a release baseline', () => {
  const partial = buildEvidence({
    scope: {
      full: 'false',
      baseline_expires: proof.expiresAt,
      chromium_exclusions: 'avatar',
      browser_plan: JSON.stringify(browserJobNames),
    },
    results: Object.fromEntries(
      jobs.map((job) => [job.name, { result: 'success' }]),
    ),
    inputs,
    repository,
    runId: run.id,
    attempt: 1,
    sha,
    now,
  });
  const verified = record({ proof: partial });
  assert.equal(verified.complete, false);
  assert.equal(findWholeProof(inputs, [verified], now), undefined);
  const reuse = selectEvidence(needed, inputs, [verified], now);
  assert.equal(reuse['browser:chromium-light'], undefined);
  assert.equal(reuse['browser:chromium-dark'], undefined);
  assert.ok(reuse['browser:firefox-light']);
  assert.equal(
    releaseEvidence(['browser'], inputs, [verified], now).browser?.decision ===
      'reuse',
    false,
  );
});
// Per-job browser reuse, folded into one `browser` entry when all eight jobs
// are reused (the entry with the earliest expiry), as the gate-level tests expect.
const select = (...args) => {
  const reuse = { ...selectEvidence(...args) };
  const browser = browserKeys.map((key) => reuse[key]);
  for (const key of browserKeys) delete reuse[key];
  if (browser.every(Boolean))
    reuse.browser = browser.reduce((first, item) =>
      Date.parse(item.expiresAt) < Date.parse(first.expiresAt) ? item : first,
    );
  return reuse;
};
// GitHub's job list where one browser job ended differently (or is absent).
const withBrowserJob = (conclusion, name = browserJobNames[0]) =>
  jobs
    .filter((job) => job.name !== name)
    .concat(conclusion === undefined ? [] : [{ name, conclusion }]);

test('the same-ref cache reuses all fresh gates without extending their expiry', () => {
  const ref = 'refs/pull/306/merge';
  const key = `${evidenceCachePrefix(repository, ref, inputs)}12-1`;
  const entry = {
    ref,
    outcome: 'success',
    proof: { ...proof, browserPlan: browserJobNames },
  };
  const context = { entry, key, repository, ref, inputs, now };
  const reuse = selectEvidence(needed, inputs, cachedEvidence(context), now);
  assert.equal(Object.keys(reuse).length, 4 + browserJobNames.length);
  assert.equal(reuse.unit.expiresAt, proof.expiresAt);
  assert.deepEqual(
    cachedEvidence({ ...context, entry: { ...entry, outcome: 'failure' } }),
    [],
  );
  for (const override of [
    { ref: 'refs/pull/307/merge' },
    { repository: 'fork/project' },
    { key: key.replace(/-1$/, '-2') },
    { now: Date.parse(proof.expiresAt) },
    { inputs: { ...inputs, browser: 'e'.repeat(64) } },
    {
      entry: {
        ...entry,
        proof: { ...entry.proof, browserPlan: browserJobNames.slice(1) },
      },
    },
    {
      entry: {
        ...entry,
        proof: { ...entry.proof, results: { ...results, unit: 'skipped' } },
      },
    },
  ])
    assert.equal(cachedEvidence({ ...context, ...override }), undefined);
});

test('evidence lookup only opens a bounded newest-first prefix of eligible runs', () => {
  const recent = Array.from({ length: 12 }, (_, index) => ({
    ...run,
    id: 100 - index,
  }));
  const unresolved = { ...run, id: 101, pull_requests: [] };
  const foreign = { ...run, head_repository: { full_name: 'fork/project' } };
  const otherBase = { ...run, pull_requests: [{ base: { ref: 'dev' } }] };
  assert.deepEqual(
    evidenceCandidates([foreign, otherBase, unresolved, ...recent], repository),
    [unresolved, ...recent.slice(0, 7)],
  );
  const main = {
    ...run,
    event: 'push',
    head_branch: 'main',
    id: 1,
    head_sha: 'b'.repeat(40),
  };
  const runs = [...recent, main, { ...main, id: 0 }];
  assert.deepEqual(evidenceCandidates(runs, repository, main.head_sha), [
    ...recent.slice(0, 8),
    main,
  ]);
  assert.deepEqual(
    evidenceCandidates(runs, repository, 'unknown'),
    recent.slice(0, 8),
  );
});

test('a broken run blocks matching older evidence and preserves browser reuse', () => {
  const sourceInputs = {
    ...inputs,
    whole: 'a'.repeat(64),
    checks: 'b'.repeat(64),
    build: 'c'.repeat(64),
    docs: 'd'.repeat(64),
    browser: 'e'.repeat(64),
  };
  const passing = record();
  for (const broken of [
    { proof: { ...proof, results: { ...results, unit: 'timed_out' } }, jobs },
    { error: new Error('artifact API unavailable') },
  ]) {
    const unknown = resolveRunEvidence({
      ...broken,
      run,
      repository,
      sourceInputs,
      now,
    });
    const reuse = selectEvidence(needed, inputs, [unknown, passing], now);
    assert.deepEqual(Object.keys(reuse), [
      'checks',
      'build',
      'docs',
      ...browserKeys,
    ]);
    assert.equal(findWholeProof(inputs, [unknown, passing], now).runId, 12);
    assert.equal(findWholeProof(sourceInputs, [unknown], now), undefined);
    assert.deepEqual(select(needed, sourceInputs, [unknown], now), {});
  }
});

test('same-repository PR results reuse independent gates and the same tested tree after merge', () => {
  const source = record();
  assert.deepEqual(
    Object.keys(select(needed, inputs, [source], now)),
    evidenceGates,
  );
  assert.equal(findWholeProof(inputs, [source], now).runId, 12);
  assert.deepEqual(
    Object.keys(releaseEvidence(['checks', 'browser'], inputs, [source], now)),
    ['checks', 'browser'],
  );
  const changed = { ...inputs, checks: 'f'.repeat(64), whole: 'f'.repeat(64) };
  assert.deepEqual(Object.keys(select(needed, changed, [source], now)), [
    'unit',
    'build',
    'docs',
    'browser',
  ]);
  assert.equal(
    releaseEvidence(['checks', 'browser'], changed, [source], now).checks,
    undefined,
  );
});

test('forks, non-main targets, untrusted events and forged input hashes cannot supply evidence', () => {
  for (const change of [
    { head_repository: { full_name: 'fork/project' } },
    { repository: { full_name: 'other/project' } },
    { pull_requests: [{ base: { ref: 'dev' } }] },
    { event: 'pull_request_target' },
    { event: 'push', head_branch: 'feature' },
    { status: 'in_progress' },
  ])
    assert.equal(trustedRun({ ...run, ...change }, repository), false);
  const forged = record({
    sourceInputs: { ...inputs, browser: 'f'.repeat(64) },
  });
  assert.equal(forged.authenticated.includes('browser'), false);
  assert.equal(
    select(needed, { ...inputs, browser: 'f'.repeat(64) }, [forged], now)
      .browser,
    undefined,
  );
  const unauthenticated = record({
    sourceInputs: Object.fromEntries(
      Object.keys(inputs).map((gate) => [gate, 'f'.repeat(64)]),
    ),
  });
  assert.deepEqual(unauthenticated.authenticated, []);
  assert.deepEqual(select(needed, inputs, [unauthenticated], now), {});
  assert.equal(findWholeProof(inputs, [unauthenticated], now), undefined);
  for (const change of [
    { runId: 99 },
    { attempt: 2 },
    { version: 9 },
    { sha: 'not-a-commit' },
  ])
    assert.throws(() => record({ proof: { ...proof, ...change } }));
});

test('merged PRs with empty workflow associations are authenticated through the commit API', () => {
  const empty = { ...run, pull_requests: [] };
  const pr = {
    base: { ref: 'main', repo: { full_name: repository } },
    head: { repo: { full_name: repository } },
  };
  const resolved = withPullRequestTargets(empty, repository, (path) => {
    assert.match(path, new RegExp(`/commits/${sha}/pulls`));
    return [pr];
  });
  assert.equal(trustedRun(resolved, repository), true);
  assert.equal(
    trustedRun(
      withPullRequestTargets(empty, repository, () => [
        { ...pr, base: { ...pr.base, ref: 'dev' } },
      ]),
      repository,
    ),
    false,
  );
  const fork = { ...empty, head_repository: { full_name: 'fork/project' } };
  assert.equal(
    withPullRequestTargets(fork, repository, () => {
      throw new Error('must not query a fork');
    }),
    fork,
  );
  assert.throws(() =>
    withPullRequestTargets(empty, repository, () => {
      throw new Error('API unavailable');
    }),
  );
});

test('every matrix job must actually pass; skipped, missing and cancelled work is not a cache hit', () => {
  for (const name of browserJobNames) {
    for (const conclusion of ['failure', 'cancelled', 'skipped', undefined]) {
      assert.throws(() =>
        record({
          jobs: jobs
            .filter((job) => job.name !== name)
            .concat({ name, conclusion }),
        }),
      );
    }
  }
  // Browser jobs always run their full suites; only the incremental gates
  // depend on an unexpired baseline.
  const incomplete = record({ proof: { ...proof, complete: false } });
  assert.deepEqual(Object.keys(select(needed, inputs, [incomplete], now)), [
    'browser',
  ]);
  assert.equal(findWholeProof(inputs, [incomplete], now), undefined);
});

test('expiry and newer matching failures invalidate older green results', () => {
  const old = record();
  for (const expiresAt of [
    'invalid',
    new Date(now).toISOString(),
    new Date(now + maxReuseAgeMs).toISOString(),
  ])
    assert.equal(record({ proof: { ...proof, expiresAt } }), null);
  const failed = record({
    run: { ...run, conclusion: 'failure' },
    proof: { ...proof, results: { ...results, browser: 'failure' } },
    jobs: withBrowserJob('failure'),
  });
  assert.equal(select(needed, inputs, [failed, old], now).browser, undefined);
  assert.equal(findWholeProof(inputs, [failed, old], now), undefined);
  assert.equal(
    releaseEvidence(['browser'], inputs, [failed, old], now).browser.decision,
    'run',
  );
  assert.equal(
    releaseEvidence(['checks'], inputs, [failed, old], now).checks.decision,
    'run',
  );
  assert.equal(findWholeProof(inputs, [old], now + maxReuseAgeMs), undefined);
});

test('a PR record whose merge tree differs from its head authenticates only unchanged gates', () => {
  // main moved under the PR: the tested merge tree changed checks and docs.
  const head = { ...inputs, whole: 'e'.repeat(64), checks: 'e'.repeat(64) };
  const behind = record({
    sourceInputs: { ...head, docs: 'd'.repeat(64) },
  });
  assert.deepEqual(behind.authenticated, ['unit', 'build', 'browser']);
  assert.deepEqual(Object.keys(select(needed, inputs, [behind], now)), [
    'unit',
    'build',
    'browser',
  ]);
  assert.equal(findWholeProof(inputs, [behind], now), undefined);
  const release = releaseEvidence(['checks', 'browser'], inputs, [behind], now);
  assert.equal(release.browser.decision, 'reuse');
  // An unauthenticated record for the same tree blocks the ancestor fallback.
  assert.deepEqual(release.checks, { decision: 'run' });
});

test('unauthenticated failure claims still invalidate older green results', () => {
  const old = record();
  const failed = record({
    run: { ...run, id: 13, conclusion: 'failure' },
    proof: {
      ...proof,
      runId: 13,
      results: { ...results, browser: 'failure' },
    },
    jobs: withBrowserJob('failure'),
    // main moved under the PR, so no declared hash matches its head.
    sourceInputs: Object.fromEntries(
      Object.keys(inputs).map((gate) => [gate, 'f'.repeat(64)]),
    ),
  });
  assert.deepEqual(failed.authenticated, []);
  assert.equal(select(needed, inputs, [failed, old], now).browser, undefined);
  assert.equal(select(needed, inputs, [failed, old], now).unit.runId, 12);
});

test('superseded runs never invalidate green results, but failures and job timeouts do', () => {
  const old = record();
  const cancelled = (conclusion, result, attempt = 1) =>
    record({
      run: { ...run, id: 13, conclusion, run_attempt: attempt },
      proof: {
        ...proof,
        runId: 13,
        attempt,
        results: { ...results, browser: result },
      },
      jobs: withBrowserJob(
        { failure: 'failure', cancelled: 'cancelled' }[result],
      ),
    });
  for (const result of ['cancelled', 'missing'])
    assert.equal(
      select(needed, inputs, [cancelled('cancelled', result), old], now).browser
        .runId,
      12,
    );
  // A job timeout reports cancelled while the run itself fails. A cancelled
  // rerun may hide its first attempt's failures, so it still invalidates.
  for (const [conclusion, result, attempt] of [
    ['failure', 'cancelled', 1],
    ['failure', 'missing', 1],
    ['cancelled', 'failure', 1],
    ['cancelled', 'cancelled', 2],
  ])
    assert.equal(
      select(needed, inputs, [cancelled(conclusion, result, attempt), old], now)
        .browser,
      undefined,
      `${conclusion}/${result}/${attempt}`,
    );
});

test('browser jobs are proven one by one, even from failed or partial runs', () => {
  const failedName = browserJobNames.at(-1);
  // Run 13 failed one browser job; its other seven passes remain evidence.
  const failedRun = record({
    run: { ...run, id: 13, conclusion: 'failure' },
    proof: {
      ...proof,
      runId: 13,
      expiresAt: new Date(now + maxReuseAgeMs - 4000).toISOString(),
      results: { ...results, browser: 'failure' },
    },
    jobs: withBrowserJob('failure', failedName),
  });
  assert.equal(failedRun.browserJobs[failedName], 'failure');
  assert.equal(select(needed, inputs, [failedRun], now).browser, undefined);
  assert.equal(
    releaseEvidence(['browser'], inputs, [failedRun], now).browser.decision,
    'run',
  );
  // Run 14 executed only that job, and it passed. A partial plan never throws.
  const rerun = record({
    run: { ...run, id: 14 },
    proof: { ...proof, runId: 14, browserPlan: [failedName] },
    jobs: jobs.filter(
      (job) => !browserJobNames.includes(job.name) || job.name === failedName,
    ),
  });
  assert.equal(rerun.browserJobs[browserJobNames[0]], 'absent');
  const combined = select(needed, inputs, [rerun, failedRun], now);
  // The combined proof expires with its earliest source.
  assert.equal(combined.browser.runId, 13);
  assert.equal(combined.browser.expiresAt, failedRun.expiresAt);
  assert.equal(
    releaseEvidence(['browser'], inputs, [rerun, failedRun], now).browser
      .decision,
    'reuse',
  );
  // Release never skips browser checks unless all eight jobs are proven.
  assert.equal(
    releaseEvidence(['browser'], inputs, [rerun], now).browser,
    undefined,
  );
  assert.equal(select(needed, inputs, [rerun], now).browser, undefined);
});

test('a browser plan cannot hide executed failures or name unknown jobs', () => {
  const name = browserJobNames[0];
  for (const conclusion of ['failure', 'timed_out']) {
    const hidden = record({
      run: { ...run, id: 13, conclusion: 'failure' },
      proof: {
        ...proof,
        runId: 13,
        results: { ...results, browser: 'failure' },
        browserPlan: browserJobNames.slice(1),
      },
      jobs: withBrowserJob(conclusion, name),
    });
    assert.equal(hidden.browserJobs[name], 'failure');
    assert.equal(
      select(needed, inputs, [hidden, record()], now).browser,
      undefined,
    );
  }
  // A planned job that never ran is missing and invalidates older passes.
  const vanished = record({
    run: { ...run, id: 13, conclusion: 'failure' },
    proof: { ...proof, runId: 13, results: { ...results, browser: 'failure' } },
    jobs: withBrowserJob(undefined, name),
  });
  assert.equal(vanished.browserJobs[name], 'missing');
  assert.equal(
    select(needed, inputs, [vanished, record()], now).browser,
    undefined,
  );
  for (const browserPlan of [['browser (unknown)'], 'all', [name, 7]])
    assert.throws(() => record({ proof: { ...proof, browserPlan } }));
  // A success claim must match every planned job's real conclusion.
  assert.throws(() =>
    record({
      proof: { ...proof, browserPlan: [name] },
      jobs: withBrowserJob(undefined, name),
    }),
  );
});

test('run lookup pages through every completed run inside the reuse window', () => {
  const requests = [];
  const make = (id, age) => ({
    id,
    updated_at: new Date(now - age).toISOString(),
  });
  const pages = [
    Array.from({ length: 100 }, (_, i) => make(i + 1, 1000 + i)),
    [make(101, 5000), make(102, maxReuseAgeMs + 1)],
  ];
  const runs = listRuns(
    repository,
    (path) => {
      requests.push(path);
      return { workflow_runs: pages[requests.length - 1] };
    },
    now,
  );
  assert.equal(requests.length, 2);
  assert.match(requests[0], /created=%3E%3D2026-10-28T00:00:00\.000Z/);
  assert.match(requests[1], /per_page=100&page=2$/);
  assert.equal(runs.length, 101);
  assert.equal(runs[0].id, 1);
  assert.equal(runs.at(-1).id, 101);
});

test('re-exported results never extend the original evidence lifetime or turn skipped jobs into passes', () => {
  const origin = record();
  const reuse = selectEvidence(needed, inputs, [origin], now);
  const exported = buildEvidence({
    scope: { full: 'true', reuse: JSON.stringify(reuse) },
    results: Object.fromEntries(
      ['checks', 'unit', 'build', 'docs', 'browser-accessibility'].map(
        (name) => [name, { result: 'skipped' }],
      ),
    ),
    inputs,
    repository,
    runId: 13,
    attempt: 1,
    sha,
    now: now + 10_000,
  });
  assert.equal(exported.expiresAt, origin.expiresAt);
  assert.equal(exported.results.browser, 'skipped');
  // Nothing was planned, so the absent browser jobs prove nothing.
  assert.deepEqual(exported.browserPlan, []);
  assert.deepEqual(
    selectEvidence(
      needed,
      inputs,
      [
        {
          ...exported,
          authenticated: origin.authenticated,
          browserJobs: {},
          successful: true,
        },
        origin,
      ],
      now,
    ),
    reuse,
  );
  const inherited = buildEvidence({
    scope: { full: 'false', baseline_expires: origin.expiresAt },
    results: {},
    inputs,
    repository,
    runId: 14,
    attempt: 1,
    sha,
    now,
  });
  assert.equal(inherited.expiresAt, origin.expiresAt);
  assert.equal(inherited.complete, true);
  assert.equal(
    buildEvidence({
      scope: { full: 'false' },
      results: {},
      inputs,
      repository,
      runId: 15,
      attempt: 1,
      sha,
      now,
    }).complete,
    false,
  );
});

test('aggregate requires valid matching evidence for every reused skip, and never excuses an executed failure', () => {
  const reuse = selectEvidence(needed, inputs, [record()], now);
  // Use a future bound relative to the actual test clock for aggregate checks.
  for (const source of Object.values(reuse))
    source.expiresAt = new Date(Date.now() + 60_000).toISOString();
  const fixture = () => ({
    scope: {
      result: 'success',
      outputs: {
        checks: 'true',
        tests: 'true',
        cli: 'true',
        build: 'true',
        docs: 'true',
        browser: 'true',
        fallow: 'false',
        reuse: JSON.stringify(reuse),
        fingerprints: JSON.stringify(inputs),
      },
    },
    ...Object.fromEntries(
      [
        'checks',
        'unit',
        'build',
        'docs',
        'browser-accessibility',
        'fallow',
      ].map((job) => [job, { result: 'skipped' }]),
    ),
  });
  assert.equal(gatesPassed(fixture(), 'push'), true);
  // Every reused entry, including each browser job, is tampered with in turn.
  for (const key of Object.keys(reuse)) {
    for (const change of [
      { fingerprint: 'f'.repeat(64) },
      { expiresAt: 'expired' },
      { runId: 0 },
      { attempt: 0 },
      { sha: 'bad' },
    ]) {
      const state = fixture();
      state.scope.outputs.reuse = JSON.stringify({
        ...reuse,
        [key]: { ...reuse[key], ...change },
      });
      assert.equal(gatesPassed(state, 'push'), false, key);
    }
  }
  assert.equal(Object.keys(reuse).length, 4 + browserJobNames.length);
  for (const gate of evidenceGates) {
    const state = fixture();
    state[gate === 'browser' ? 'browser-accessibility' : gate].result =
      'failure';
    assert.equal(gatesPassed(state, 'push'), false);
  }
});

test('gate fingerprints retain dependencies, tests, policy, modes and deleted files while excluding unrelated docs', () => {
  const entry = (path, oid = 'old', mode = '100644') => ({ path, mode, oid });
  const base = [
    entry('README.md'),
    entry('packages/react/src/components/Button.tsx'),
    entry('packages/react/package.json'),
    entry('.github/workflows/actions.lock'),
  ];
  const metadata = {
    name: '@utakata-ui/react',
    version: '0.2.0',
    dependencies: { 'lism-css': '^1.1.0' },
  };
  const calculate = (entries, value = metadata) =>
    fingerprintsForEntries(entries, () => JSON.stringify(value));
  const original = calculate(base);
  const documentation = calculate(
    base.map((item) =>
      item.path === 'README.md' ? { ...item, oid: 'new' } : item,
    ),
  );
  assert.notEqual(original.checks, documentation.checks);
  for (const gate of ['unit', 'build', 'docs', 'browser'])
    assert.equal(original[gate], documentation[gate]);
  const changed = (path) =>
    calculate(
      base.map((item) => (item.path === path ? { ...item, oid: 'new' } : item)),
    );
  const button = changed('packages/react/src/components/Button.tsx');
  for (const gate of evidenceGates)
    assert.notEqual(original[gate], button[gate], gate);
  // CI orchestration selects gates; it never changes what a gate tested.
  // Each gate's own workflow definition remains one of its inputs.
  for (const [path, affected] of [
    ['.github/workflows/actions.lock', []],
    ['packages/api-conventions/src/rules.mjs', ['checks', 'unit']],
    ['packages/api-conventions/baseline.json', ['checks', 'unit']],
    ['scripts/base-revision.mjs', ['checks', 'unit']],
    ['.github/workflows/release.yml', []],
    ['scripts/ci-evidence.mjs', []],
    ['scripts/ci-scope.test.mjs', []],
    ['.github/workflows/quality.yml', ['checks', 'unit', 'build', 'docs']],
    ['.github/workflows/browser.yml', ['browser']],
  ]) {
    const entries = [...base, entry(path)];
    const before = calculate(entries);
    const after = calculate(
      entries.map((item) =>
        item.path === path ? { ...item, oid: 'new' } : item,
      ),
    );
    assert.notEqual(before.whole, after.whole, path);
    for (const gate of evidenceGates)
      assert.equal(
        before[gate] !== after[gate],
        affected.includes(gate),
        `${path}: ${gate}`,
      );
  }
  assert.notEqual(
    original.browser,
    calculate(base.filter((item) => !item.path.endsWith('Button.tsx'))).browser,
  );
  assert.notEqual(
    original.browser,
    calculate(base.map((item) => ({ ...item, mode: '100755' }))).browser,
  );
  const bumped = calculate(
    base.map((item) =>
      item.path.endsWith('package.json') ? { ...item, oid: 'bumped' } : item,
    ),
    { ...metadata, version: '0.3.0' },
  );
  assert.equal(original.browser, bumped.browser);
  assert.notEqual(original.build, bumped.build);
  assert.notEqual(
    original.browser,
    calculate(base, { ...metadata, dependencies: { 'lism-css': '^2.0.0' } })
      .browser,
  );
});

test('only stable version-only manifests use the narrow packaging scope; dependency edits remain full', () => {
  const before = {
    name: '@utakata-ui/react',
    version: '0.2.0',
    dependencies: { a: '^1.0.0' },
  };
  assert.equal(
    versionOnlyChange(before, { ...before, version: '0.3.0' }),
    true,
  );
  for (const after of [
    { ...before },
    { ...before, version: 'beta' },
    { ...before, version: '0.3.0', dependencies: { a: '^2.0.0' } },
    { ...before, version: '0.3.0', scripts: { build: 'other' } },
  ])
    assert.equal(versionOnlyChange(before, after), false);
  const scope = selectScope(
    ['packages/react/package.json'],
    false,
    new Set(['packages/react/package.json']),
  );
  assert.equal(scope.react, true);
  assert.equal(scope.docs, true);
  assert.equal(scope.checks, true);
  for (const gate of [
    'browser',
    'tests',
    'types',
    'markup',
    'cli',
    'agents',
    'fallow',
  ])
    assert.equal(scope[gate], false, gate);
  assert.ok(
    Object.values(selectScope(['packages/react/package.json'])).every(Boolean),
  );
  assert.deepEqual(requiredJobs(scope), {
    checks: true,
    unit: false,
    build: true,
    docs: true,
    browser: false,
  });
});

test('real Git fingerprints authenticate committed files, version-only diffs and names containing tabs', () => {
  const previous = process.cwd();
  const directory = mkdtempSync(join(tmpdir(), 'utakata-proof-git-'));
  // A pre-commit hook exports the caller's Git index. Both the fixture's Git
  // commands and the code under test must discover the temporary repository.
  const gitEnvironment = Object.entries(process.env).filter(([key]) =>
    key.startsWith('GIT_'),
  );
  for (const [key] of gitEnvironment) delete process.env[key];
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: directory,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  const commit = () => {
    git('add', '.');
    git(
      '-c',
      'user.name=CI fixture',
      '-c',
      'user.email=ci@example.invalid',
      '-c',
      'core.hooksPath=.git/no-hooks',
      'commit',
      '-m',
      'fixture',
    );
    return git('rev-parse', 'HEAD');
  };
  const metadata = {
    name: '@utakata-ui/react',
    version: '0.2.0',
    dependencies: { 'lism-css': '^1.1.0' },
  };
  try {
    git('init', '--quiet');
    for (const name of ['react', 'cli'])
      mkdirSync(join(directory, `packages/${name}`), { recursive: true });
    writeFileSync(
      join(directory, 'packages/react/package.json'),
      JSON.stringify(metadata),
    );
    writeFileSync(
      join(directory, 'packages/cli/package.json'),
      '{"name":"@utakata-ui/cli","version":"0.1.0"}',
    );
    writeFileSync(join(directory, 'odd\tname.md'), 'documentation');
    const base = commit();
    process.chdir(directory);
    const before = fingerprints();
    writeFileSync(
      'packages/react/package.json',
      JSON.stringify({ ...metadata, version: '0.3.0' }),
    );
    assert.deepEqual(
      fingerprints(),
      before,
      'uncommitted runner changes cannot forge the Git input identity',
    );
    commit();
    assert.deepEqual(
      [...versionOnlyPackages(base)],
      ['packages/react/package.json'],
    );
    assert.equal(fingerprints().browser, before.browser);
    assert.notEqual(fingerprints().build, before.build);
    const named = fingerprints();
    renameSync('odd\tname.md', 'odd\tother.md');
    commit();
    assert.notEqual(fingerprints().whole, named.whole);
    writeFileSync(
      'packages/react/package.json',
      JSON.stringify({
        ...metadata,
        version: '0.3.0',
        dependencies: { 'lism-css': '^2.0.0' },
      }),
    );
    commit();
    assert.deepEqual([...versionOnlyPackages(base)], []);
    assert.notEqual(fingerprints().browser, before.browser);
  } finally {
    process.chdir(previous);
    for (const [key, value] of gitEnvironment) process.env[key] = value;
    rmSync(directory, { recursive: true, force: true });
  }
});

const httpError = (status, text = 'Server Error') =>
  Object.assign(
    new Error(`Command failed: gh api repos/o/r/actions/runs/1/jobs`),
    {
      stderr: `gh: ${text} (HTTP ${status})\n`,
    },
  );

test('transientError retries only 5xx and network failures', () => {
  assert.equal(transientError(httpError(502)), true);
  assert.equal(
    transientError(
      Object.assign(new Error('Command failed: gh run download'), {
        stderr: 'HTTP 503: Egress is over the account limit\n',
      }),
    ),
    true,
  );
  assert.equal(
    transientError(Object.assign(new Error('read ECONNRESET'))),
    true,
  );
  assert.equal(transientError(httpError(404, 'Not Found')), false);
  assert.equal(
    transientError(httpError(403, 'API rate limit exceeded')),
    false,
  );
  assert.equal(
    transientError(new Error('Missing CI evidence artifact.')),
    false,
  );
  assert.equal(
    transientError(new SyntaxError('Unexpected token < in JSON')),
    false,
  );
});

test('retryTransient recovers from one 5xx error with the same result', async () => {
  const waits = [];
  let calls = 0;
  const result = await retryTransient(
    async () => {
      calls++;
      if (calls === 1) throw httpError(502);
      return { jobs: ['quality'] };
    },
    { wait: async (ms) => void waits.push(ms), log: () => {} },
  );
  assert.deepEqual(result, { jobs: ['quality'] });
  assert.equal(calls, 2);
  assert.deepEqual(waits, [2000]);
});

test('retryTransient gives up after repeated 5xx errors and at once on 4xx', async () => {
  const options = { wait: async () => {}, log: () => {} };
  let calls = 0;
  await assert.rejects(
    retryTransient(async () => {
      calls++;
      throw httpError(503);
    }, options),
    /Command failed/,
  );
  assert.equal(calls, 3);
  calls = 0;
  await assert.rejects(
    retryTransient(async () => {
      calls++;
      throw httpError(404, 'Not Found');
    }, options),
    /Command failed/,
  );
  assert.equal(calls, 1);
});
