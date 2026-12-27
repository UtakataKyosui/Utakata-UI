import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { browserJobs } from './ci-policy.mjs';
import { suiteHashes, suiteJob, suiteProjects } from './ci-suites.mjs';

const reusableKeys = [
  'checks',
  'unit',
  'build',
  'docs',
  ...browserJobs.map((job) => `browser:${job.id}`),
];

export function evaluateGates(jobs, event) {
  if (jobs.scope?.result !== 'success')
    return {
      passed: false,
      error: 'Scope selection did not succeed.',
      gates: [],
    };
  const scope = jobs.scope.outputs;
  if (
    !['checks', 'tests', 'cli', 'build', 'docs', 'browser', 'fallow'].every(
      (key) => ['true', 'false'].includes(scope?.[key]),
    )
  )
    return {
      passed: false,
      error: 'Scope outputs are missing or invalid.',
      gates: [],
    };
  const required = {
    checks: scope.checks === 'true',
    unit: scope.tests === 'true' || scope.cli === 'true',
    build: scope.build === 'true',
    docs: scope.docs === 'true',
    'browser-accessibility': scope.browser === 'true',
    fallow: event === 'pull_request' && scope.fallow === 'true',
  };
  let reuse;
  let fingerprints;
  let plan;
  try {
    ({ reuse, fingerprints, plan } = parseEvidence(scope));
  } catch {
    return { passed: false, error: 'Invalid reused evidence.', gates: [] };
  }
  const gates = Object.entries(required).map(([job, needed]) =>
    job === 'browser-accessibility'
      ? evaluateBrowser(needed, jobs, reuse, fingerprints.browser, plan)
      : evaluateGate(job, needed, jobs, reuse, fingerprints, event),
  );
  if (Object.keys(reuse).some((key) => !reusableKeys.includes(key)))
    return { passed: false, error: 'Unknown reused gate.', gates };
  if (!validSuiteReuse(scope, fingerprints, plan, jobs))
    return { passed: false, error: 'Invalid reused suite evidence.', gates };
  return { passed: gates.every((gate) => gate.passed), gates };
}

function isRecord(value) {
  return value !== null && !Array.isArray(value) && typeof value === 'object';
}

function validSuiteReuse(scope, fingerprints, plan, jobs) {
  try {
    const reuse = JSON.parse(scope.suite_reuse ?? '{}');
    if (!isRecord(reuse)) return false;
    return Object.entries(reuse).every(([project, suites]) => {
      if (!suiteProjects.includes(project) || !isRecord(suites)) return false;
      const executed =
        project === 'unit'
          ? scope.tests === 'true' && jobs.unit?.result === 'success'
          : plan.includes(suiteJob(project)) &&
            jobs['browser-accessibility']?.result === 'success';
      return (
        executed &&
        Object.entries(suites).every(
          ([name, proof]) =>
            proof &&
            validReuse(proof, suiteHashes(fingerprints, project)[name]),
        )
      );
    });
  } catch {
    return false;
  }
}

function parseEvidence(scope) {
  const reuse = JSON.parse(scope.reuse ?? '{}');
  const fingerprints = JSON.parse(scope.fingerprints ?? '{}');
  const plan = JSON.parse(scope.browser_plan ?? '[]');
  for (const value of [reuse, fingerprints]) {
    if (!isRecord(value)) throw new Error('Invalid evidence object.');
  }
  if (!Array.isArray(plan) || !matrixMatchesPlan(scope, plan))
    throw new Error('Invalid browser plan.');
  return { reuse, fingerprints, plan };
}

// The matrices browser.yml received must contain exactly the planned jobs;
// otherwise a planned job could be skipped while the workflow succeeds.
function matrixMatchesPlan(scope, plan) {
  const executed = [
    ['chromium', scope.chromium_projects],
    ['browser', scope.browser_projects],
    ['screen-reader', scope.screen_readers],
  ].flatMap(([kind, value]) => {
    const ids = JSON.parse(value ?? '[]');
    if (!Array.isArray(ids)) throw new Error('Invalid browser matrix.');
    return ids.map(
      (id) =>
        browserJobs.find((job) => job.kind === kind && job.id === id)?.name,
    );
  });
  return (
    executed.length === plan.length &&
    new Set(executed).size === executed.length &&
    executed.every((name) => name && plan.includes(name))
  );
}

// Local results are claims, so they only excuse unit tests on pull requests.
function acceptsReuse(job, proof, fingerprint, event) {
  return proof.source === 'local'
    ? job === 'unit' &&
        event === 'pull_request' &&
        matchingProof(proof, fingerprint)
    : validReuse(proof, fingerprint);
}

function evaluateGate(job, required, jobs, reuse, fingerprints, event) {
  const proof = reuse[job];
  const result = jobs[job]?.result ?? 'missing';
  const passed = proof
    ? required &&
      result === 'skipped' &&
      acceptsReuse(job, proof, fingerprints[job], event)
    : result === (required ? 'success' : 'skipped');
  return { job, required, result, reused: proof, passed };
}

// The called workflow reports one result for all its jobs, so the plan is
// checked here: every browser job is either executed or validly reused, never
// both, and the workflow succeeds exactly when it had jobs to run.
function browserSkipped(reused, plan, result) {
  return !reused.length && !plan.length && result === 'skipped';
}

function evaluateBrowser(required, jobs, reuse, fingerprint, plan) {
  const job = 'browser-accessibility';
  const result = jobs[job]?.result ?? 'missing';
  const reused = browserJobs.filter((item) => reuse[`browser:${item.id}`]);
  const covered = browserJobs.every(
    (item) => Boolean(reuse[`browser:${item.id}`]) !== plan.includes(item.name),
  );
  const passed = required
    ? covered &&
      plan.length + reused.length === browserJobs.length &&
      reused.every((item) =>
        validReuse(reuse[`browser:${item.id}`], fingerprint),
      ) &&
      result === (plan.length ? 'success' : 'skipped')
    : browserSkipped(reused, plan, result);
  return {
    job,
    required,
    result,
    reusedJobs: reused.map((item) => ({
      name: item.name,
      ...reuse[`browser:${item.id}`],
    })),
    passed,
  };
}

function validReuse(proof, fingerprint) {
  return (
    [proof.runId, proof.attempt].every(positiveInteger) &&
    matchingProof(proof, fingerprint)
  );
}

function matchingProof(proof, fingerprint) {
  return (
    /^[a-f0-9]{40}$/.test(proof.sha ?? '') &&
    /^[a-f0-9]{64}$/.test(proof.fingerprint ?? '') &&
    proof.fingerprint === fingerprint &&
    Date.parse(proof.expiresAt) > Date.now()
  );
}

function describeReuse(proof) {
  return proof.source === 'local'
    ? `passed locally (${proof.environment}), recorded in commit ${proof.sha}`
    : `reused verified run ${proof.runId}, attempt ${proof.attempt}`;
}

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function gatesPassed(jobs, event) {
  return evaluateGates(jobs, event).passed;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const report = evaluateGates(
    JSON.parse(process.env.RESULTS),
    process.env.EVENT_NAME,
  );
  const lines = report.gates.flatMap(
    ({ job, required, result, passed, reused, reusedJobs = [] }) => [
      `${job}: ${result}; ${reused ? describeReuse(reused) : required ? 'required for this change' : 'not required for this change'}${passed ? '' : ' — gate failed'}`,
      ...reusedJobs.map(
        (item) =>
          `${item.name}: reused verified run ${item.runId}, attempt ${item.attempt}`,
      ),
    ],
  );
  if (report.error) lines.unshift(report.error);
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Required quality gate\n\n${lines.map((line) => `- ${line}`).join('\n')}\n`,
    );
  if (!report.passed) {
    console.error(
      'An applicable CI gate failed, was cancelled, or has missing evidence.',
    );
    process.exitCode = 1;
  }
}
