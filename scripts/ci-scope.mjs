import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  findWholeProof,
  fingerprints,
  manifestChanges,
  readScopeEvidence,
  restoreEvidenceCache,
  selectEvidence,
} from './ci-evidence.mjs';
import {
  changesSince,
  readLocalClaims,
  relatedTestsSuffice,
  selectLocalUnit,
} from './ci-local.mjs';
import { browserJobs, requiredJobs, selectScope } from './ci-policy.mjs';
import {
  selectSuiteEvidence,
  suiteHashes,
  suiteProjects,
} from './ci-suites.mjs';
import { lookupVerifiedBase } from './verified-runs.mjs';

export { selectScope } from './ci-policy.mjs';

// Browser jobs without reusable evidence, split into the reusable workflow's
// matrices. An empty matrix list skips that job definition.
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
    chromium_projects: ids('chromium'),
    browser_projects: ids('browser'),
    screen_readers: ids('screen-reader'),
  };
}

export function validateWholeJobReuse(inputs, projects, reuse, suiteReuse) {
  for (const project of projects) {
    const key = project === 'unit' ? project : `browser:${project}`;
    const job = reuse[key];
    if (!job) continue;
    const names = Object.keys(suiteHashes(inputs, project));
    // A newer suite failure can match even when the whole-job inputs differ.
    if (
      names.length &&
      names.every((name) => {
        const suite = suiteReuse[project]?.[name];
        return suite?.runId === job.runId && suite.attempt === job.attempt;
      })
    ) {
      delete suiteReuse[project];
    } else {
      delete reuse[key];
    }
  }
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
  }
  let suiteRecords = [];
  if (event !== 'workflow_dispatch') {
    try {
      const evidence = await readScopeEvidence(
        process.env.GITHUB_REPOSITORY,
        event === 'pull_request' ? base : undefined,
      );
      suiteRecords = evidence.records;
      if (!cached) records = evidence.records;
      for (const record of records)
        console.log(
          `Evidence run ${record.runId}: authenticated ${record.authenticated.join(', ')}`,
        );
      if (base)
        baseline = findWholeProof(fingerprints(base), evidence.baselineRecords);
    } catch (error) {
      console.log(`CI evidence lookup failed; run gates: ${error.message}`);
      if (!cached) records = [];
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
  const projects = [
    ...(scope.tests ? ['unit'] : []),
    ...(scope.browser ? suiteProjects.slice(1) : []),
  ];
  const suiteReuse = selectSuiteEvidence(inputs, suiteRecords, projects);
  validateWholeJobReuse(inputs, projects, reuse, suiteReuse);
  if (
    event === 'pull_request' &&
    process.env.HEAD_REPOSITORY === process.env.GITHUB_REPOSITORY &&
    requiredJobs(scope).unit &&
    !reuse.unit
  ) {
    const local = selectLocalUnit({
      claims: readLocalClaims(base),
      unit: inputs.unit,
      baseUnit:
        baseline && relatedTestsSuffice(changesSince(base, 'HEAD'))
          ? fingerprints(base).unit
          : undefined,
      records: [...records, ...suiteRecords],
    });
    if (local) {
      reuse.unit = local;
      delete suiteReuse.unit;
    }
  }
  const plan = browserPlan(requiredJobs(scope).browser, reuse);
  const run = Object.fromEntries(
    Object.entries(requiredJobs(scope)).map(([gate, needed]) => [
      `run_${gate}`,
      gate === 'browser' ? plan.browser_plan !== '[]' : needed && !reuse[gate],
    ]),
  );
  const output = Object.entries({
    ...scope,
    suite_reuse: JSON.stringify(suiteReuse),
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
            `- ${label}: ${reuse[key]?.source === 'local' ? `passed locally (${reuse[key].environment}), recorded in commit \`${reuse[key].sha}\`` : reuse[key] ? `reused SHA \`${reuse[key].sha}\` from [run ${reuse[key].runId}](${reuse[key].url}), attempt ${reuse[key].attempt}` : needed ? 'run' : 'unaffected by this change'}`,
        )
        .join('\n')}\n${Object.entries(suiteReuse)
        .flatMap(([project, suites]) =>
          Object.entries(suites).map(
            ([name, proof]) =>
              `- ${project}/${name}: reused SHA \`${proof.sha}\` from [run ${proof.runId}, attempt ${proof.attempt}](https://github.com/${process.env.GITHUB_REPOSITORY}/actions/runs/${proof.runId}/attempts/${proof.attempt})`,
          ),
        )
        .join('\n')}\n`,
    );
}
