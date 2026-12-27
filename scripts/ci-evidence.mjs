import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual, parseArgs, promisify } from 'node:util';
import {
  browserJobNames,
  browserJobs,
  evidenceGates,
  inputGates,
} from './ci-policy.mjs';
import {
  authenticateSuites,
  suiteFingerprints,
  suiteRuns,
} from './ci-suites.mjs';
import { maxReuseAgeMs } from './verified-runs.mjs';

const protocol = 1;
// GITHUB_TOKEN's API budget is shared by concurrent workflows in the repo.
const evidenceRunLimit = 8;
const evidenceConcurrency = 2;
const jobName = (gate) => (gate === 'browser' ? 'browser-accessibility' : gate);
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const hash = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
const validHash = (value) => /^[a-f0-9]{64}$/.test(value ?? '');
const stableVersion = (value) =>
  typeof value === 'string' &&
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value);

export function evidenceCachePrefix(repository, ref, inputs) {
  return `quality-evidence-v1-${hash([
    repository,
    ref,
    ...evidenceGates.map((gate) => inputs[gate]),
  ])}-`;
}

function cacheKey(prefix, { runId, attempt }) {
  return `${prefix}${runId}-${attempt}`;
}

export function cachedEvidence({
  entry,
  key,
  repository,
  ref,
  inputs,
  now = Date.now(),
}) {
  const proof = entry?.proof;
  if (
    entry?.ref !== ref ||
    !proof ||
    proof.repository !== repository ||
    proof.version !== protocol ||
    !Number.isSafeInteger(proof.runId) ||
    proof.runId <= 0 ||
    !Number.isSafeInteger(proof.attempt) ||
    proof.attempt <= 0 ||
    !/^[a-f0-9]{40}$/.test(proof.sha ?? '') ||
    !evidenceGates.every(
      (gate) => proof.fingerprints?.[gate] === inputs[gate],
    ) ||
    key !== cacheKey(evidenceCachePrefix(repository, ref, inputs), proof) ||
    !(
      Date.parse(proof.expiresAt) > now &&
      Date.parse(proof.expiresAt) <= now + maxReuseAgeMs
    )
  )
    return undefined;
  if (entry.outcome === 'failure') return [];
  if (entry.outcome !== 'success' || !freshFullEvidence(proof))
    return undefined;
  return [
    {
      ...proof,
      authenticated: evidenceGates,
      successful: true,
      browserJobs: Object.fromEntries(
        browserJobNames.map((name) => [name, 'success']),
      ),
      url: `https://github.com/${repository}/actions/runs/${proof.runId}`,
    },
  ];
}

function freshFullEvidence(proof) {
  return (
    proof.complete === true &&
    !proof.partialSuites &&
    evidenceGates.every((gate) => proof.results?.[gate] === 'success') &&
    isDeepStrictEqual(proof.browserPlan, browserJobNames)
  );
}

export function restoreEvidenceCache({ path, key, ...context }) {
  if (!path || !key) return undefined;
  try {
    if (statSync(path).size > 128 * 1024) return undefined;
    return cachedEvidence({
      ...context,
      entry: JSON.parse(readFileSync(path, 'utf8')),
      key,
    });
  } catch (error) {
    console.log(`CI evidence cache unavailable: ${error.message}`);
    return undefined;
  }
}

export function versionOnlyChange(before, after) {
  if (!stableVersion(before.version) || !stableVersion(after.version))
    return false;
  const { version: oldVersion, ...oldMetadata } = before;
  const { version, ...metadata } = after;
  return oldVersion !== version && isDeepStrictEqual(oldMetadata, metadata);
}

function manifestChange(before, after) {
  if (versionOnlyChange(before, after)) return 'version';
  const { files: oldFiles, ...oldMetadata } = before;
  const { files, ...metadata } = after;
  if (
    !isDeepStrictEqual(oldFiles, files) &&
    isDeepStrictEqual(oldMetadata, metadata)
  )
    return 'files';
}

export function manifestChanges(base, read = (ref) => git('show', ref)) {
  const versionOnly = new Set();
  const filesOnly = new Set();
  for (const name of ['react', 'cli']) {
    const path = `packages/${name}/package.json`;
    try {
      const change = manifestChange(
        JSON.parse(read(`${base}:${path}`)),
        JSON.parse(read(`HEAD:${path}`)),
      );
      if (change === 'version') versionOnly.add(path);
      if (change === 'files') filesOnly.add(path);
    } catch {
      /* Added/deleted/invalid manifests retain the full default gates. */
    }
  }
  return { versionOnly, filesOnly };
}

export function versionOnlyPackages(base) {
  return manifestChanges(base).versionOnly;
}

// Hash committed inputs, not generated output or a mutable runner filesystem.
// Unknown paths invalidate every gate; CI orchestration invalidates none.
export function fingerprints(sha = 'HEAD') {
  const entries = git('ls-tree', '-rz', sha)
    .split('\0')
    .filter(Boolean)
    .map((entry) => {
      const separator = entry.indexOf('\t');
      const metadata = entry.slice(0, separator);
      const path = entry.slice(separator + 1);
      const [mode, , oid] = metadata.split(' ');
      return { path, mode, oid };
    });
  return fingerprintsForEntries(entries, (path) =>
    git('show', `${sha}:${path}`),
  );
}

export function fingerprintsForEntries(entries, readBlob) {
  const sorted = [...entries].sort((a, b) =>
    a.path.localeCompare(b.path, 'en'),
  );
  const result = {
    whole: hash([protocol, sorted]),
    suites: suiteFingerprints(sorted, readBlob),
  };
  for (const gate of evidenceGates) {
    const inputs = sorted.filter(({ path }) => inputGates(path).includes(gate));
    result[gate] = hash([
      protocol,
      gate,
      inputs.map((entry) => {
        // The browser fixture never consumes the library's distribution version.
        // Dependency/configuration edits still change this normalized input.
        if (
          gate === 'browser' &&
          entry.path === 'packages/react/package.json'
        ) {
          const { version: _version, ...metadata } = JSON.parse(
            readBlob(entry.path),
          );
          return { ...entry, oid: hash(metadata) };
        }
        return entry;
      }),
    ]);
  }
  return result;
}

export function trustedRun(run, repository) {
  if (
    run.repository?.full_name !== repository ||
    run.head_repository?.full_name !== repository ||
    run.status !== 'completed'
  )
    return false;
  if (['push', 'workflow_dispatch'].includes(run.event))
    return run.head_branch === 'main';
  return (
    run.event === 'pull_request' &&
    run.pull_requests?.length > 0 &&
    run.pull_requests.every((pr) => pr.base.ref === 'main')
  );
}

// GitHub may clear workflow_runs.pull_requests after a merge. Resolve the
// authoritative commit association rather than dropping already-merged proof.
export function withPullRequestTargets(run, repository, lookup) {
  if (
    run.event !== 'pull_request' ||
    run.pull_requests?.length ||
    run.head_repository?.full_name !== repository ||
    run.repository?.full_name !== repository
  )
    return run;
  const associated = lookup(
    `repos/${repository}/commits/${run.head_sha}/pulls?per_page=100`,
  );
  return {
    ...run,
    pull_requests: associated.filter(
      (pr) =>
        pr.base.ref === 'main' &&
        pr.base.repo?.full_name === repository &&
        pr.head.repo?.full_name === repository,
    ),
  };
}

export function validateRecord({
  run,
  proof,
  jobs,
  repository,
  sourceInputs,
  now = Date.now(),
}) {
  if (!trustedRun(run, repository)) return null;
  const expires = Date.parse(proof.expiresAt);
  const latest = Date.parse(run.updated_at ?? run.created_at);
  if (
    !Number.isFinite(expires) ||
    (expires <= now && !(Date.parse(proof.suiteExpiresAt) > now)) ||
    expires > latest + maxReuseAgeMs ||
    latest > now
  )
    return null;
  validateIdentity(run, proof, repository);
  // Authenticate each declared hash against GitHub's authoritative run head.
  // A PR merge tree can differ from its head; only gates whose inputs are
  // identical in both are authenticated. Forks and forged hashes never pass.
  const authenticated = ['whole', ...evidenceGates].filter(
    (gate) => sourceInputs[gate] === proof.fingerprints[gate],
  );
  validateJobResults(proof, jobs);
  return {
    ...proof,
    authenticated,
    browserJobs: browserJobResults(proof, jobs),
    suiteResults: authenticateSuites(run, proof, jobs, sourceInputs, now),
    // A first attempt cancelled by a newer push or manually says nothing about
    // test results. A cancelled rerun still carries its earlier failures.
    supersededRun: run.conclusion === 'cancelled' && run.run_attempt === 1,
    successful:
      run.conclusion === 'success' && jobPassed(jobs, 'accessibility'),
    url: `https://github.com/${repository}/actions/runs/${run.id}`,
  };
}

function invalidCompleteness(proof) {
  return (
    typeof proof.complete !== 'boolean' ||
    (proof.complete &&
      (proof.chromiumExclusions ||
        Object.keys(proof.partialSuites ?? {}).length))
  );
}

function validateIdentity(run, proof, repository) {
  if (
    proof.version !== protocol ||
    proof.repository !== repository ||
    proof.runId !== run.id ||
    proof.attempt !== run.run_attempt ||
    invalidCompleteness(proof) ||
    !/^[a-f0-9]{40}$/.test(proof.sha ?? '')
  )
    throw new Error('Invalid CI evidence identity.');
  if (
    !['whole', ...evidenceGates].every((gate) =>
      validHash(proof.fingerprints?.[gate]),
    )
  )
    throw new Error('Invalid CI input hashes.');
}

function jobPassed(jobs, name) {
  return jobs.some((job) => job.name === name && job.conclusion === 'success');
}

function validateJobResults(proof, jobs) {
  for (const gate of evidenceGates) {
    const result = proof.results?.[gate];
    if (
      !['success', 'failure', 'cancelled', 'skipped', 'missing'].includes(
        result,
      )
    )
      throw new Error(
        `Invalid CI evidence result for ${gate}: ${JSON.stringify(result)?.slice(0, 80)}.`,
      );
    if (result !== 'success') continue;
    const names =
      gate === 'browser' ? plannedBrowserJobs(proof) : [jobName(gate)];
    if (!names.every((name) => jobPassed(jobs, name)))
      throw new Error(
        'CI artifact claims a missing or incomplete passing job.',
      );
  }
}

// Browser jobs this run was expected to execute. Records without a plan ran
// the whole matrix whenever the browser workflow ran.
function plannedBrowserJobs(proof) {
  if (proof.browserPlan === undefined)
    return proof.results.browser === 'skipped' ? [] : browserJobNames;
  if (
    !Array.isArray(proof.browserPlan) ||
    !proof.browserPlan.every((name) => browserJobNames.includes(name))
  )
    throw new Error('Invalid CI browser plan.');
  return proof.browserPlan;
}

// Each browser job's outcome comes from GitHub's job list, not the artifact.
// A job that ran always counts; the plan only decides whether absence is a
// missing result or a job this run deliberately did not execute.
function partialBrowserJob(proof, name) {
  return (
    proof.chromiumExclusions ||
    proof.partialSuites?.[browserJobs.find((item) => item.name === name)?.id]
  );
}

function browserJobResults(proof, jobs) {
  const planned = plannedBrowserJobs(proof);
  return Object.fromEntries(
    browserJobNames.map((name) => {
      const job = jobs.find((item) => item.name === name);
      if (
        partialBrowserJob(proof, name) &&
        name.includes('(chromium-') &&
        job?.conclusion === 'success'
      )
        return [name, 'absent'];
      const outcome = {
        success: 'success',
        failure: 'failure',
        timed_out: 'failure',
        cancelled: 'cancelled',
      }[job?.conclusion];
      return [name, outcome ?? (planned.includes(name) ? 'missing' : 'absent')];
    }),
  );
}

export function findWholeProof(inputs, records, now = Date.now()) {
  for (const record of records) {
    if (
      Date.parse(record.expiresAt) <= now ||
      record.fingerprints.whole !== inputs.whole ||
      // Local results only skip PR work. They never prove a whole tree.
      record.localUnit
    )
      continue;
    if (!record.successful || !record.complete) return undefined;
    if (record.authenticated.includes('whole')) return record;
  }
}

export function releaseEvidence(gates, inputs, records, now = Date.now()) {
  const decisions = {};
  const whole = findWholeProof(inputs, records, now);
  const browser = browserProof(inputs.browser, records, now);
  const sameTree = records.some(
    (record) =>
      record.fingerprints.whole === inputs.whole &&
      Date.parse(record.expiresAt) > now,
  );
  for (const gate of gates) {
    const proof =
      gate === 'checks' ? whole : gate === 'browser' ? browser : undefined;
    if (proof)
      decisions[gate] = {
        decision: 'reuse',
        source: 'input-verified Quality',
        id: proof.runId,
        attempt: proof.attempt,
        sha: proof.sha,
      };
    else if (
      (gate === 'checks' && sameTree) ||
      (gate === 'browser' && browser === false)
    )
      decisions[gate] = { decision: 'run' };
  }
  return decisions;
}

// Browser jobs are reused one by one under `browser:<job id>` keys.
export function selectEvidence(required, inputs, records, now = Date.now()) {
  const reuse = {};
  const add = (key, record, fingerprint) => {
    if (record)
      reuse[key] = {
        runId: record.runId,
        attempt: record.attempt,
        sha: record.sha,
        fingerprint,
        expiresAt: record.expiresAt,
        url: record.url,
      };
  };
  for (const gate of evidenceGates) {
    if (!required[gate]) continue;
    if (gate !== 'browser')
      add(gate, gateProof(gate, inputs[gate], records, now), inputs[gate]);
    else
      for (const job of browserJobs)
        add(
          `browser:${job.id}`,
          browserJobProof(job.name, inputs.browser, records, now),
          inputs.browser,
        );
  }
  return reuse;
}

function unverifiedGate(record, gate, result) {
  return (
    result !== 'success' ||
    !record.authenticated.includes(gate) ||
    !record.successful ||
    !record.complete
  );
}

function gateProof(gate, fingerprint, records, now) {
  for (const record of records) {
    if (
      Date.parse(record.expiresAt) <= now ||
      record.fingerprints[gate] !== fingerprint
    )
      continue;
    const result = record.results[gate];
    // A newer failed matching test invalidates an older green result, even
    // unauthenticated: a forged failure can only cause a rerun. A job timeout
    // is reported as cancelled; only superseded first attempts are ignored.
    if (result === 'failure') return false;
    if (['cancelled', 'missing'].includes(result) && !record.supersededRun)
      return false;
    if (unverifiedGate(record, gate, result)) continue;
    return record;
  }
}

// Each browser job may come from a different run, including a run whose other
// jobs failed. A newer failure or timeout of that job invalidates its pass.
// The returned record carries the earliest expiry of all the proofs used.
function browserProof(fingerprint, records, now) {
  const proofs = browserJobNames.map((name) =>
    browserJobProof(name, fingerprint, records, now),
  );
  if (proofs.includes(false)) return false;
  if (proofs.includes(undefined)) return undefined;
  return proofs.reduce((first, item) =>
    Date.parse(item.expiresAt) < Date.parse(first.expiresAt) ? item : first,
  );
}

function browserJobProof(name, fingerprint, records, now) {
  for (const record of records) {
    if (
      Date.parse(record.expiresAt) <= now ||
      record.fingerprints.browser !== fingerprint
    )
      continue;
    const result = record.browserJobs[name];
    if (result === 'failure') return false;
    if (['cancelled', 'missing'].includes(result) && !record.supersededRun)
      return false;
    if (result === 'success' && record.authenticated.includes('browser'))
      return record;
  }
}

function api(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      return JSON.parse(
        execFileSync('gh', ['api', path], {
          encoding: 'utf8',
          maxBuffer: 32 * 1024 * 1024,
          stdio: ['ignore', 'pipe', 'pipe'],
        }),
      );
    } catch (error) {
      // Same policy as retryTransient for the synchronous run listing.
      if (attempt >= 3 || !transientError(error)) throw error;
      console.log(
        `Transient GitHub error listing CI runs (attempt ${attempt}/3); retrying.`,
      );
      Atomics.wait(
        new Int32Array(new SharedArrayBuffer(4)),
        0,
        0,
        2000 * attempt,
      );
    }
  }
}

// Every completed run whose evidence can still be unexpired, newest first.
export function listRuns(repository, request = api, now = Date.now()) {
  const since = new Date(now - maxReuseAgeMs).toISOString();
  const runs = [];
  for (let page = 1; ; page++) {
    const { workflow_runs: batch } = request(
      `repos/${repository}/actions/workflows/quality.yml/runs?status=completed&created=%3E%3D${since}&per_page=100&page=${page}`,
    );
    runs.push(...batch);
    if (batch.length < 100) break;
  }
  return runs
    .filter(
      (run) =>
        String(run.id) !== process.env.GITHUB_RUN_ID &&
        now - Date.parse(run.updated_at) <= maxReuseAgeMs,
    )
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
}

// Never reuse cached build directories. Only small, immutable run artifacts
// are downloaded, with explicit origin, attempt, coverage and expiry checks.
// Network reads run concurrently; Git verification runs serially afterwards.
export async function readEvidence(repository) {
  return (await readScopeEvidence(repository)).records;
}

export async function readScopeEvidence(repository, base) {
  const runs = evidenceCandidates(listRuns(repository), repository, base);
  console.log(`CI evidence lookup: checking ${runs.length} recent runs.`);
  let rateLimited = false;
  const fetched = await mapLimit(runs, evidenceConcurrency, async (run) => {
    if (rateLimited) return null;
    try {
      return await fetchRecord(run, repository);
    } catch (error) {
      if (/rate limit/i.test(error.stderr ?? error.message)) {
        rateLimited = true;
        console.log(
          'GitHub rate limited CI evidence lookup; stopping new requests.',
        );
      }
      return { run, error };
    }
  });
  const hashes = new Map();
  const verified = fetched.map(
    (item) => item && verifyRecord(item, repository, hashes),
  );
  // Split before dropping missing records. The extra main run must never
  // supply gate reuse across intervening runs we did not inspect.
  return {
    records: verified.slice(0, evidenceRunLimit).filter(Boolean),
    baselineRecords: verified.filter(Boolean),
  };
}

export function evidenceCandidates(runs, repository, base) {
  const recent = runs
    .filter(
      (run) =>
        trustedRun(run, repository) ||
        (run.event === 'pull_request' &&
          !run.pull_requests?.length &&
          run.head_repository?.full_name === repository &&
          run.repository?.full_name === repository),
    )
    .slice(0, evidenceRunLimit);
  const main =
    base &&
    runs.find(
      (run) =>
        run.head_sha === base &&
        run.event === 'push' &&
        trustedRun(run, repository),
    );
  if (main && !recent.includes(main)) recent.push(main);
  return recent;
}

async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

const execFileAsync = promisify(execFile);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Server errors and dropped connections are worth another try; 4xx errors
// (including rate limits), identity mismatches and malformed artifacts are not.
const transientFailure =
  /\bHTTP 5\d\d\b|\b(?:ECONNRESET|ETIMEDOUT|ECONNREFUSED|EAI_AGAIN|EPIPE)\b|connection reset|i\/o timeout|TLS handshake timeout|unexpected EOF/i;
export function transientError(error) {
  const text = `${error?.stderr ?? ''}\n${error?.message ?? ''}`;
  if (/\bHTTP 4\d\d\b|rate limit/i.test(text)) return false;
  return transientFailure.test(text);
}

// Retries only the evidence lookup's own GitHub reads, never test results.
// When every attempt fails the error propagates and the gates run as before.
export async function retryTransient(
  task,
  { attempts = 3, delayMs = 2000, wait = sleep, log = console.log } = {},
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      if (attempt >= attempts || !transientError(error)) throw error;
      const reason = (error.stderr || error.message || '')
        .trim()
        .split('\n')[0];
      log(
        `Transient GitHub error in CI evidence lookup (attempt ${attempt}/${attempts}); retrying: ${reason}`,
      );
      await wait(delayMs * attempt);
    }
  }
}

async function apiAsync(path) {
  const { stdout } = await retryTransient(() =>
    execFileAsync('gh', ['api', path], {
      maxBuffer: 32 * 1024 * 1024,
    }),
  );
  return JSON.parse(stdout);
}

function needsPullRequestLookup(run, repository) {
  return (
    run.event === 'pull_request' &&
    !run.pull_requests?.length &&
    run.head_repository?.full_name === repository &&
    run.repository?.full_name === repository
  );
}

async function fetchRecord(original, repository) {
  let run = original;
  if (needsPullRequestLookup(run, repository)) {
    const associated = await apiAsync(
      `repos/${repository}/commits/${run.head_sha}/pulls?per_page=100`,
    );
    run = withPullRequestTargets(run, repository, () => associated);
  }
  if (!trustedRun(run, repository)) return null;
  const artifact = (
    await apiAsync(
      `repos/${repository}/actions/runs/${run.id}/artifacts?per_page=100`,
    )
  ).artifacts.find(
    (item) =>
      item.name === `ci-verification-${run.run_attempt}` && !item.expired,
  );
  if (!artifact) {
    throw new Error('Missing CI evidence artifact.');
  }
  const [proof, { jobs }] = await Promise.all([
    downloadProof(run, repository, artifact.name),
    apiAsync(
      `repos/${repository}/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`,
    ),
  ]);
  return { run, proof, jobs };
}

function verifyRecord({ run, proof, jobs, error }, repository, hashes) {
  if (!hashes.has(run.head_sha))
    hashes.set(
      run.head_sha,
      availableCommit(run.head_sha) ? fingerprints(run.head_sha) : null,
    );
  if (!hashes.get(run.head_sha)) {
    console.log(`Run ${run.id}: head ${run.head_sha} unavailable.`);
    return {
      suiteBarrier: true,
      runId: run.id,
      authenticated: [],
      fingerprints: {},
    };
  }
  return resolveRunEvidence({
    run,
    proof,
    jobs,
    error,
    repository,
    sourceInputs: hashes.get(run.head_sha),
  });
}

export function resolveRunEvidence({ error, now = Date.now(), ...record }) {
  try {
    if (error) throw error;
    const verified = validateRecord({ ...record, now });
    if (verified || !trustedRun(record.run, record.repository)) return verified;
    throw new Error('Expired or invalid CI evidence.');
  } catch (failure) {
    const { run, sourceInputs } = record;
    console.log(
      `CI evidence run ${run.id} attempt ${run.run_attempt} unavailable: ${failure.message}`,
    );
    // Keep unknown outcomes in chronological order so they block older passes
    // for the same inputs. Only independently computed hashes are usable here.
    return {
      runId: run.id,
      expiresAt: new Date(now + maxReuseAgeMs).toISOString(),
      fingerprints: sourceInputs,
      authenticated: [],
      complete: false,
      successful: false,
      results: Object.fromEntries(
        evidenceGates.map((gate) => [gate, 'missing']),
      ),
      browserJobs: Object.fromEntries(
        browserJobNames.map((name) => [name, 'missing']),
      ),
    };
  }
}

// Deleted or squash-merged branch heads are usually still fetchable by SHA.
function availableCommit(sha) {
  const present = () =>
    spawnSync('git', ['cat-file', '-e', `${sha}^{commit}`], {
      stdio: 'ignore',
    }).status === 0;
  if (present()) return true;
  spawnSync('git', ['fetch', '--quiet', '--no-tags', 'origin', sha], {
    stdio: 'ignore',
  });
  return present();
}

async function downloadProof(run, repository, artifactName) {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-ci-proof-'));
  try {
    await retryTransient(() => {
      // Start each attempt from an empty directory, not a partial download.
      rmSync(directory, { recursive: true, force: true });
      mkdirSync(directory);
      return execFileAsync('gh', [
        'run',
        'download',
        String(run.id),
        '--repo',
        repository,
        '--name',
        artifactName,
        '--dir',
        directory,
      ]);
    });
    const path = join(directory, 'ci-verification.json');
    if (statSync(path).size > 128 * 1024)
      throw new Error('CI evidence is too large.');
    return JSON.parse(readFileSync(path, 'utf8'));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function buildEvidence({
  scope,
  results,
  inputs,
  repository,
  runId,
  attempt,
  sha,
  now = Date.now(),
}) {
  const reuse = JSON.parse(scope.reuse ?? '{}');
  const suiteReuse = JSON.parse(scope.suite_reuse ?? '{}');
  const partialSuites = Object.fromEntries(
    Object.entries(suiteReuse)
      .filter(([, suites]) => Object.keys(suites).length)
      .map(([project]) => [project, true]),
  );
  const deadlines = [
    now + maxReuseAgeMs,
    ...Object.values(reuse).map((item) => Date.parse(item.expiresAt)),
    ...Object.values(suiteReuse).flatMap((suites) =>
      Object.values(suites).map((item) => Date.parse(item.expiresAt)),
    ),
  ];
  const full = scope.full === 'true';
  if (!full) deadlines.push(Date.parse(scope.baseline_expires));
  return {
    version: protocol,
    repository,
    runId,
    attempt,
    sha,
    chromiumExclusions: scope.chromium_exclusions || undefined,
    partialSuites: Object.keys(partialSuites).length
      ? partialSuites
      : undefined,
    localUnit: reuse.unit?.source === 'local' || undefined,
    suiteRuns: suiteRuns(scope, inputs),
    suiteExpiresAt: new Date(now + maxReuseAgeMs).toISOString(),
    complete:
      !scope.chromium_exclusions &&
      !Object.keys(partialSuites).length &&
      (full || Date.parse(scope.baseline_expires) > now),
    expiresAt: new Date(
      Math.min(...deadlines.filter(Number.isFinite)),
    ).toISOString(),
    fingerprints: inputs,
    browserPlan: JSON.parse(scope.browser_plan ?? '[]'),
    results: Object.fromEntries(
      evidenceGates.map((gate) => [
        gate,
        results[jobName(gate)]?.result ?? 'missing',
      ]),
    ),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { values } = parseArgs({
    options: { 'cache-prefix': { type: 'boolean' } },
  });
  if (values['cache-prefix']) {
    console.log(
      evidenceCachePrefix(
        process.env.GITHUB_REPOSITORY,
        process.env.GITHUB_REF,
        fingerprints(),
      ),
    );
    process.exit(0);
  }
  const results = JSON.parse(process.env.RESULTS);
  if (results.scope?.result !== 'success')
    throw new Error('Cannot export evidence without a passing scope.');
  const scope = results.scope.outputs;
  const inputs = fingerprints();
  if (!isDeepStrictEqual(inputs, JSON.parse(scope.fingerprints)))
    throw new Error('Scope and aggregate checked out different inputs.');
  const proof = buildEvidence({
    scope,
    results,
    inputs,
    repository: process.env.GITHUB_REPOSITORY,
    runId: Number(process.env.GITHUB_RUN_ID),
    attempt: Number(process.env.GITHUB_RUN_ATTEMPT),
    sha: git('rev-parse', 'HEAD').trim(),
  });
  mkdirSync('test-results', { recursive: true });
  writeFileSync(
    'test-results/ci-verification.json',
    `${JSON.stringify(proof, null, 2)}\n`,
  );
  const { CI_CACHE_RECORD, CI_GATE_OUTCOME, GITHUB_REF } = process.env;
  if (
    CI_CACHE_RECORD &&
    (CI_GATE_OUTCOME === 'failure' ||
      (CI_GATE_OUTCOME === 'success' && freshFullEvidence(proof)))
  ) {
    writeFileSync(
      CI_CACHE_RECORD,
      JSON.stringify({
        ref: GITHUB_REF,
        outcome: CI_GATE_OUTCOME,
        proof,
      }),
    );
  }
}
