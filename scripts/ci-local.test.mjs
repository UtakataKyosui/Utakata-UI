import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildEvidence, findWholeProof } from './ci-evidence.mjs';
import { gatesPassed } from './ci-gate.mjs';
import {
  alwaysRuns,
  localTrailer,
  readLocalClaims,
  relatedTestsSuffice,
  selectLocalUnit,
  supportedNode,
} from './ci-local.mjs';
import { evidenceGates } from './ci-policy.mjs';
import { browserPlan } from './ci-scope.mjs';
import { maxReuseAgeMs } from './verified-runs.mjs';

const now = Date.now();
const unit = 'a'.repeat(64);
const baseUnit = 'b'.repeat(64);
const sha = 'c'.repeat(40);
const claim = (extra = {}) => ({
  sha,
  committedAt: new Date(now - 60_000).toISOString(),
  value: `v1 ${unit} since-${baseUnit} node=24.16.0 os=darwin`,
  ...extra,
});
const select = (claims, extra = {}) =>
  selectLocalUnit({ claims, unit, baseUnit, records: [], now, ...extra });

test('a local pass applies only to identical unit inputs and a verified base', () => {
  assert.equal(select([claim()])?.sha, sha);
  const full = claim({ value: `v1 ${unit} full node=24.16.0 os=linux` });
  assert.ok(select([full], { baseUnit: undefined }));
  for (const [label, claims, extra] of [
    ['no claim', []],
    ['changed inputs', [claim()], { unit: 'd'.repeat(64) }],
    ['unverified base', [claim()], { baseUnit: undefined }],
    ['other base', [claim()], { baseUnit: 'd'.repeat(64) }],
    ['malformed', [claim({ value: `v1 ${unit}` })]],
    [
      'expired',
      [claim({ committedAt: new Date(now - maxReuseAgeMs).toISOString() })],
    ],
    [
      'future date',
      [claim({ committedAt: new Date(now + 60_000).toISOString() })],
    ],
  ])
    assert.equal(select(claims, extra), undefined, label);
});

test('a CI failure for the same unit inputs outranks a local pass', () => {
  const record = (result, extra = {}) => ({
    fingerprints: { unit },
    results: { unit: result },
    ...extra,
  });
  for (const result of ['failure', 'cancelled', 'missing'])
    assert.equal(select([claim()], { records: [record(result)] }), undefined);
  assert.ok(
    select([claim()], {
      records: [
        record('skipped'),
        record('cancelled', { supersededRun: true }),
        record('failure', { fingerprints: { unit: baseUnit } }),
      ],
    }),
  );
});

test('related tests are enough only for added or modified library modules', () => {
  const component = 'packages/react/src/components/Tabs.tsx';
  const suffices = (path, status = 'M') =>
    relatedTestsSuffice([
      { status: 'M', path: component },
      { status, path },
    ]);
  assert.equal(suffices('packages/docs/docs/index.md'), true);
  assert.equal(suffices('packages/react/src/tests/Tabs.test.tsx', 'A'), true);
  for (const path of [
    'package.json',
    'pnpm-lock.yaml',
    'vitest.config.ts',
    'packages/react/src/tests/test-setup.ts',
    'packages/cli/src/index.mjs',
    'scripts/public-api-jsdoc.mjs',
  ])
    assert.equal(suffices(path), false, path);
  assert.equal(suffices(component, 'D'), false);
});

test('tests that read files or live outside the library always run', () => {
  const react = 'packages/react/src/tests/Example.test.tsx';
  assert.equal(alwaysRuns(react, "import { x } from './x.js';"), false);
  assert.equal(alwaysRuns(react, "import fs from 'node:fs';"), true);
  // Reads the library source without importing it.
  assert.equal(
    alwaysRuns('packages/api-conventions/src/public-api.test.mjs', ''),
    true,
  );
});

test('Node versions outside engines cannot record a local pass', () => {
  const range = '^24.16.0 || >=26.3.0';
  for (const [version, expected] of [
    ['24.16.0', true],
    ['24.20.1', true],
    ['26.3.0', true],
    ['27.0.0', true],
    ['22.24.0', false],
    ['24.15.9', false],
    ['25.9.0', false],
    ['26.2.9', false],
  ])
    assert.equal(supportedNode(version, range), expected, version);
});

test('the gate accepts local evidence for unit tests on pull requests only', () => {
  const fingerprints = Object.fromEntries(
    evidenceGates.map((gate) => [gate, unit]),
  );
  const jobs = (gate, proof) => ({
    scope: {
      result: 'success',
      outputs: {
        checks: String(gate === 'checks'),
        tests: String(gate === 'unit'),
        cli: 'false',
        build: 'false',
        docs: 'false',
        browser: 'false',
        fallow: 'false',
        ...browserPlan(false, {}),
        reuse: JSON.stringify({ [gate]: proof }),
        fingerprints: JSON.stringify(fingerprints),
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
      ].map((name) => [name, { result: 'skipped' }]),
    ),
  });
  const proof = select([claim()]);
  assert.equal(gatesPassed(jobs('unit', proof), 'pull_request'), true);
  assert.equal(gatesPassed(jobs('unit', proof), 'push'), false);
  assert.equal(gatesPassed(jobs('checks', proof), 'pull_request'), false);
  for (const invalid of [
    { ...proof, fingerprint: baseUnit },
    { ...proof, expiresAt: new Date(0).toISOString() },
    { ...proof, source: undefined },
  ])
    assert.equal(gatesPassed(jobs('unit', invalid), 'pull_request'), false);
});

test('a run that used local evidence never proves a whole tree', () => {
  const inputs = { whole: unit, unit };
  const evidence = (reuse) => ({
    ...buildEvidence({
      scope: { full: 'true', tests: 'true', reuse: JSON.stringify(reuse) },
      results: {},
      inputs,
      now,
    }),
    successful: true,
    authenticated: ['whole'],
  });
  const local = evidence({ unit: select([claim()]) });
  const ci = evidence({});
  assert.equal(findWholeProof(inputs, [local], now), undefined);
  assert.equal(findWholeProof(inputs, [local, ci], now), ci);
});

test('claims are read from commit trailers after the base', () => {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-local-claims-'));
  const previous = process.cwd();
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: directory, encoding: 'utf8' },
    ).trim();
  const commit = (message) => {
    git('commit', '--quiet', '--allow-empty', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  try {
    git('init', '--quiet');
    const { value } = claim();
    const base = commit(`base\n\n${localTrailer}: v1 before-base`);
    const tested = commit(`tested\n\n${localTrailer}: ${value}`);
    commit('later change without a trailer');
    process.chdir(directory);
    const claims = readLocalClaims(base);
    assert.deepEqual(
      claims.map(({ sha, value }) => ({ sha, value })),
      [{ sha: tested, value }],
    );
    // An amended commit whose inputs changed must not keep the old claim.
    const message = join(directory, 'message');
    writeFileSync(message, `subject\n\n${localTrailer}: ${value}\n`);
    execFileSync(
      process.execPath,
      [join(previous, 'scripts/ci-local.mjs'), 'trailer', message],
      { cwd: directory },
    );
    assert.doesNotMatch(readFileSync(message, 'utf8'), /Local-Unit/);
  } finally {
    process.chdir(previous);
    rmSync(directory, { recursive: true, force: true });
  }
});
