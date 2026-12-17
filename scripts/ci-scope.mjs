import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  findWholeProof,
  fingerprints,
  manifestChanges,
  readEvidence,
  restoreEvidenceCache,
  selectEvidence,
} from './ci-evidence.mjs';
import { browserJobs, requiredJobs, selectScope } from './ci-policy.mjs';
import { lookupVerifiedBase } from './verified-runs.mjs';

export { selectScope } from './ci-policy.mjs';

// Browser jobs without reusable evidence, split into the reusable workflow's
// two matrices. An empty matrix list skips that job definition.
export function browserPlan(required, reuse) {
  const planned = required
    ? browserJobs.filter((job) => !reuse[`browser:${job.id}`])
    : [];
  const ids = (kind) =>
    JSON.stringify(
      planned.filter((job) => job.kind === kind).map((job) => job.id),
    );
  return {
    browser_plan: JSON.stringify(planned.map((job) => job.name)),
    browser_projects: ids('browser'),
    screen_readers: ids('screen-reader'),
  };
}

export function changedFiles(base) {
  return execFileSync(
    'git',
    ['diff', '--name-only', '--no-renames', '-z', base, 'HEAD'],
    { encoding: 'utf8' },
  )
    .split('\0')
    .filter(Boolean);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  // PRs use the entire merge-base diff, not just the last commit; invalid bases
  // fail. Main pushes diff against the newest main commit whose Quality run
  // passed; lookup failure or no such commit runs full gates. Manual runs are full.
  const event = process.env.EVENT_NAME;
  const inputs = fingerprints();
  const cached =
    event === 'workflow_dispatch'
      ? undefined
      : restoreEvidenceCache({
          inputs,
          repository: process.env.GITHUB_REPOSITORY,
          ref: process.env.GITHUB_REF,
          path: process.env.CI_CACHE_RECORD,
          key: process.env.CI_CACHE_MATCHED_KEY,
        });
  const head = execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  let base = '';
  if (event === 'pull_request') {
    base = execFileSync('git', ['merge-base', process.env.BASE_SHA, 'HEAD'], {
      encoding: 'utf8',
    }).trim();
  } else if (event === 'push' && !cached) {
    try {
      base = lookupVerifiedBase(process.env.GITHUB_REPOSITORY, head);
    } catch (error) {
      console.log(`Verified main lookup failed: ${error.message}`);
    }
    console.log(`Verified main base: ${base || 'none (full gates)'}`);
  }
  let records = cached ?? [];
  let baseline;
  if (cached) {
    console.log(
      cached.length
        ? `CI evidence cache: reusing same-ref run ${cached[0].runId}, attempt ${cached[0].attempt}.`
        : 'CI evidence cache: the latest matching run failed; run fresh gates.',
    );
  } else if (event !== 'workflow_dispatch') {
    try {
      records = await readEvidence(process.env.GITHUB_REPOSITORY);
      for (const record of records)
        console.log(
          `Evidence run ${record.runId}: authenticated ${record.authenticated.join(', ')}`,
        );
      if (base) baseline = findWholeProof(fingerprints(base), records);
    } catch (error) {
      console.log(`CI evidence lookup failed; run gates: ${error.message}`);
      records = [];
    }
  }
  const files = base ? changedFiles(base) : [];
  // An incremental run inherits only a complete, unexpired baseline. The
  // first run after migration and manual runs deliberately verify everything.
  const { versionOnly, filesOnly } = base ? manifestChanges(base) : {};
  const scope = selectScope(files, !baseline, versionOnly, filesOnly);
  const reuse =
    event === 'workflow_dispatch'
      ? {}
      : selectEvidence(requiredJobs(scope), inputs, records);
  const plan = browserPlan(requiredJobs(scope).browser, reuse);
  const run = Object.fromEntries(
    Object.entries(requiredJobs(scope)).map(([gate, needed]) => [
      `run_${gate}`,
      gate === 'browser' ? plan.browser_plan !== '[]' : needed && !reuse[gate],
    ]),
  );
  const output = Object.entries({
    ...scope,
    ...run,
    base: scope.full ? '' : base,
    baseline_expires: baseline?.expiresAt ?? '',
    reuse: JSON.stringify(reuse),
    ...plan,
    fingerprints: JSON.stringify(inputs),
  })
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  console.log(output);
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `${output}\n`);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### CI execution plan\n\n${Object.entries(requiredJobs(scope))
        .flatMap(([gate, needed]) =>
          gate === 'browser' && needed
            ? browserJobs.map((job) => [job.name, `browser:${job.id}`, true])
            : [[gate, gate, needed]],
        )
        .map(
          ([label, key, needed]) =>
            `- ${label}: ${reuse[key] ? `reused [run ${reuse[key].runId}](${reuse[key].url}), attempt ${reuse[key].attempt}, identical committed inputs` : needed ? 'run' : 'unaffected by this change'}`,
        )
        .join('\n')}\n`,
    );
}
