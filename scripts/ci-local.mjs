import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fingerprints } from './ci-evidence.mjs';
import { inputGates } from './ci-policy.mjs';
import { maxReuseAgeMs } from './verified-runs.mjs';

// A local run is carried to CI in a commit trailer, so it needs no upload and
// survives later commits that leave the unit inputs unchanged.
export const localTrailer = 'Local-Unit-Verification';
const trailerValue =
  /^v1 ([a-f0-9]{64}) (full|since-[a-f0-9]{64}) node=(\S+) os=(\w+)$/;

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });

// Vitest selects related tests through static imports. Deletions and inputs
// that are not library modules can affect tests it would not select.
export function relatedTestsSuffice(changes) {
  return changes.every(
    ({ status, path }) =>
      !inputGates(path).includes('unit') ||
      (['A', 'M'].includes(status) &&
        /^packages\/react\/src\/.*\.tsx?$/.test(path) &&
        !path.includes('/test-setup.')),
  );
}

export function changesSince(base, tree) {
  const fields = git('diff', '--name-status', '--no-renames', '-z', base, tree)
    .split('\0')
    .filter(Boolean);
  return Array.from({ length: fields.length / 2 }, (_, index) => ({
    status: fields[index * 2],
    path: fields[index * 2 + 1],
  }));
}

export function readLocalClaims(base) {
  return git(
    'log',
    `--format=%H%x09%cI%x09%(trailers:key=${localTrailer},valueonly,separator=%x09)`,
    `${base}..HEAD`,
  )
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      const [sha, committedAt, ...values] = line.split('\t');
      return values
        .filter(Boolean)
        .map((value) => ({ sha, committedAt, value }));
    });
}

// `baseUnit` is set only when CI has verified the base and only related tests
// were needed. Otherwise the claim must cover the entire unit suite.
export function selectLocalUnit({
  claims,
  unit,
  baseUnit,
  records,
  now = Date.now(),
}) {
  // A CI failure for the same inputs outranks a local pass.
  if (
    records.some(
      (record) =>
        record.fingerprints?.unit === unit &&
        ['failure', 'cancelled', 'missing'].includes(record.results?.unit) &&
        !record.supersededRun,
    )
  )
    return undefined;
  for (const { sha, committedAt, value } of claims) {
    const [, fingerprint, mode, node, os] = trailerValue.exec(value) ?? [];
    const age = now - Date.parse(committedAt);
    if (fingerprint !== unit || !(age >= 0 && age < maxReuseAgeMs)) continue;
    if (mode !== 'full' && mode !== `since-${baseUnit}`) continue;
    return {
      source: 'local',
      sha,
      fingerprint,
      environment: `Node ${node} on ${os}`,
      expiresAt: new Date(
        Date.parse(committedAt) + maxReuseAgeMs,
      ).toISOString(),
    };
  }
}

export function supportedNode(version, range) {
  const parts = (text) => text.split('.').map(Number);
  const [major, minor, patch] = parts(version);
  return range.split('||').some((alternative) => {
    const [, operator, minimum] = /^\s*(\^|>=)([\d.]+)\s*$/.exec(alternative);
    const [wantMajor, wantMinor, wantPatch] = parts(minimum);
    if (major !== wantMajor) return operator === '>=' && major > wantMajor;
    return minor > wantMinor || (minor === wantMinor && patch >= wantPatch);
  });
}

const recordPath = () =>
  git('rev-parse', '--git-path', 'utakata-unit-verification').trim();

function savedClaim() {
  try {
    return readFileSync(recordPath(), 'utf8').trim();
  } catch {
    return '';
  }
}

// Unstaged edits and untracked files would be tested but not committed.
function uncommittedInputs() {
  const list = (...args) => git(...args, '-z').split('\0');
  return [
    ...list('diff', '--name-only', '--no-renames'),
    ...list('ls-files', '--others', '--exclude-standard'),
  ].filter((path) => path && inputGates(path).includes('unit'));
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function vitest(args) {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-unit-'));
  try {
    const path = join(directory, 'report.json');
    run('pnpm', [
      'exec',
      'vitest',
      'run',
      ...args,
      '--reporter=default',
      '--reporter=json',
      `--outputFile.json=${path}`,
    ]);
    const report = JSON.parse(readFileSync(path, 'utf8'));
    if (!report.success || report.numPendingTests || report.numTodoTests)
      throw new Error('Skipped or incomplete unit tests are not verified.');
    return report.numTotalTests;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

// Source checks read library files that Vitest cannot see in the import graph.
// Tests outside the library are few, so they always run.
export function alwaysRuns(path, source) {
  return (
    !path.startsWith('packages/react/src/') ||
    /node:(fs|child_process)/.test(source)
  );
}

function alwaysRunTests() {
  const listed = JSON.parse(
    execFileSync('pnpm', ['exec', 'vitest', 'list', '--filesOnly', '--json'], {
      encoding: 'utf8',
    }),
  );
  return listed
    .map(({ file }) => relative(process.cwd(), file).split(sep).join('/'))
    .filter((path) => alwaysRuns(path, readFileSync(path, 'utf8')));
}

function relatedBase(tree) {
  try {
    const base = git('merge-base', 'origin/main', 'HEAD').trim();
    return relatedTestsSuffice(changesSince(base, tree)) ? base : undefined;
  } catch {
    return undefined;
  }
}

// A pass is recorded only when CI could reproduce exactly what was tested.
function recordBlockers(tree, dirty, total) {
  const { engines } = JSON.parse(readFileSync('package.json', 'utf8'));
  const { node } = process.versions;
  const checks = [
    [!dirty.length, `unstaged or untracked inputs: ${dirty.join(', ')}`],
    [
      supportedNode(node, engines.node),
      `Node ${node} is outside ${engines.node}`,
    ],
    [total > 0, 'no unit tests ran'],
    [git('write-tree').trim() === tree, 'the index changed during the run'],
  ];
  return checks.filter(([passed]) => !passed).map(([, reason]) => reason);
}

function verifyUnit(full) {
  const tree = git('write-tree').trim();
  const { unit } = fingerprints(tree);
  const base = full ? undefined : relatedBase(tree);
  const mode = base ? `since-${fingerprints(base).unit}` : 'full';
  const claim = `v1 ${unit} ${mode} node=${process.versions.node} os=${process.platform}`;
  const dirty = uncommittedInputs();
  if (!dirty.length && savedClaim() === claim) {
    console.log('Unit tests already passed for these exact inputs.');
    return;
  }
  rmSync(recordPath(), { force: true });
  let total = vitest(base ? ['--changed', base, '--passWithNoTests'] : []);
  if (base) total += vitest(alwaysRunTests());
  run('pnpm', ['test:cli']);
  const blockers = recordBlockers(tree, dirty, total);
  if (blockers.length) {
    console.log(
      `Tests passed, but CI will run them again: ${blockers.join('; ')}.`,
    );
    return;
  }
  writeFileSync(recordPath(), `${claim}\n`);
  console.log(
    `Recorded ${total} passing unit tests. The next commit (or git commit --amend --no-edit) carries the result to CI.`,
  );
}

function addTrailer(messagePath) {
  const claim = savedClaim();
  const [, unit] = trailerValue.exec(claim) ?? [];
  const matches = unit && fingerprints(git('write-tree').trim()).unit === unit;
  // Always drop an older claim, for example when amending changed inputs.
  const message = readFileSync(messagePath, 'utf8')
    .split('\n')
    .filter((line) => !line.startsWith(`${localTrailer}:`))
    .join('\n');
  writeFileSync(messagePath, message);
  if (matches)
    git(
      'interpret-trailers',
      '--in-place',
      '--trailer',
      `${localTrailer}: ${claim}`,
      messagePath,
    );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [command, argument] = process.argv.slice(2);
  if (command === 'verify') verifyUnit(argument === '--full');
  else if (command === 'trailer') addTrailer(argument);
  else throw new Error('Usage: ci-local.mjs verify [--full] | trailer <file>');
}
