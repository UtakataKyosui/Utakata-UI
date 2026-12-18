import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { browserJobs } from './ci-policy.mjs';
import { maxReuseAgeMs } from './verified-runs.mjs';

export const suiteProjects = ['unit', 'chromium-light', 'chromium-dark'];
export const suiteReportStep = 'Verify component suite reports';

// Reviewed dedicated specs with matching browser rule namespaces. Shared
// fixtures, composite controls, and unlisted suites always run with their job.
const leaves = [
  'Accordion',
  'Alert',
  'AlertDialog',
  'Avatar',
  'Badge',
  'Breadcrumb',
  'ButtonGroup',
  'Card',
  'Carousel',
  'Chart',
  'Checkbox',
  'Collapsible',
  'Combobox',
  'Command',
  'ContextMenu',
  'DatePicker',
  'Drawer',
  'Empty',
  'HoverCard',
  'InputGroup',
  'Item',
  'Menubar',
  'NativeSelect',
  'NavigationMenu',
  'Pagination',
  'Progress',
  'RadioGroup',
  'Resizable',
  'ScrollArea',
  'Select',
  'Sidebar',
  'Skeleton',
  'Slider',
  'Spinner',
  'Switch',
  'Table',
  'Tabs',
  'Textarea',
  'Toast',
  'ToggleGroup',
  'Tooltip',
];

const suites = leaves.map((component) => {
  const name = component.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  return {
    name,
    owner: `.ael/react-components/${component}.k`,
    implementation: `packages/react/src/components/${component}.tsx`,
    unit: `packages/react/src/tests/${component}.test.tsx`,
    browser: `tests/browser/${name}.spec.ts`,
  };
});

const kind = (project) => (project === 'unit' ? 'unit' : 'browser');
export const suiteHashes = (inputs, project) =>
  inputs?.suites?.[kind(project)] ?? {};
export const suiteJob = (project) =>
  project === 'unit'
    ? 'unit'
    : browserJobs.find(({ id }) => id === project)?.name;

function digest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

// Chart's quality checks render Table. InputGroup's checks render Textarea.
// Keep both implementations in the common inputs for composition coverage.
const sharedImplementations = new Set([
  'packages/react/src/components/Table.tsx',
  'packages/react/src/components/Textarea.tsx',
]);

export function suiteFingerprints(entries, readBlob) {
  const paths = new Map(entries.map((entry) => [entry.path, entry]));
  const owned = suites.filter(
    ({ owner, implementation }) =>
      paths.has(implementation) &&
      paths.get(owner)?.mode === '100644' &&
      readBlob(owner).includes(`owns = [impl.glob("${implementation}")]`),
  );
  // Dedicated test files are independent entry points. All common code,
  // fixtures, CSS, dependency manifests and execution policy stay in the hash.
  const dedicatedPaths = new Set(
    owned.flatMap(({ unit, browser, implementation }) =>
      sharedImplementations.has(implementation)
        ? [unit, browser]
        : [unit, browser, implementation],
    ),
  );
  const common = digest(
    entries.filter(
      ({ path }) =>
        !dedicatedPaths.has(path) &&
        path !== '.ael/ael.pins' &&
        !path.startsWith('openspec/') &&
        path !== '.github/CI.md',
    ),
  );
  return Object.fromEntries(
    ['unit', 'browser'].map((type) => [
      type,
      Object.fromEntries(
        owned
          .filter((suite) => paths.get(suite[type])?.mode === '100644')
          .map((suite) => [
            suite.name,
            digest([
              common,
              paths.get(suite.implementation),
              paths.get(suite[type]),
            ]),
          ]),
      ),
    ]),
  );
}

function findSuiteProof(records, project, name, fingerprint, now) {
  for (const record of records) {
    if (record.suiteBarrier) break;
    if (suiteHashes(record.fingerprints, project)[name] !== fingerprint)
      continue;
    const outcome = record.suiteResults?.[project]?.[name];
    if (outcome === 'absent') continue;
    if (outcome === 'success' && Date.parse(record.suiteExpiresAt) > now) {
      return {
        fingerprint,
        expiresAt: record.suiteExpiresAt,
        runId: record.runId,
        attempt: record.attempt,
        sha: record.sha,
      };
    }
    break;
  }
}

export function selectSuiteEvidence(
  inputs,
  records,
  projects,
  now = Date.now(),
) {
  const selected = {};
  for (const project of projects) {
    const reuse = {};
    for (const [name, fingerprint] of Object.entries(
      suiteHashes(inputs, project),
    )) {
      const proof = findSuiteProof(records, project, name, fingerprint, now);
      if (proof) reuse[name] = proof;
    }
    if (Object.keys(reuse).length) selected[project] = reuse;
  }
  return selected;
}

function excludedSuites(reuse, project) {
  return Object.keys(reuse[project] ?? {});
}

export function suiteRuns(scope, inputs) {
  const reuse = JSON.parse(scope.suite_reuse ?? '{}');
  const reusedJobs = JSON.parse(scope.reuse ?? '{}');
  const browserPlan = JSON.parse(scope.browser_plan ?? '[]');
  return Object.fromEntries(
    suiteProjects
      .filter((project) =>
        project === 'unit'
          ? scope.tests === 'true' && !reusedJobs.unit
          : browserPlan.includes(suiteJob(project)),
      )
      .map((project) => [
        project,
        Object.keys(suiteHashes(inputs, project)).filter(
          (name) => !Object.hasOwn(reuse[project] ?? {}, name),
        ),
      ]),
  );
}

function suiteOutcome(planned, name, passed, job) {
  if (planned === undefined)
    return [undefined, 'success', 'skipped'].includes(job?.conclusion)
      ? 'absent'
      : 'unknown';
  if (!Array.isArray(planned) || !passed) return 'unknown';
  return planned.includes(name) ? 'success' : 'absent';
}

export function authenticateSuites(run, proof, jobs, sourceInputs, now) {
  const expires = Date.parse(proof.suiteExpiresAt);
  const expiresValid =
    expires > now &&
    expires <= Date.parse(run.updated_at ?? run.created_at) + maxReuseAgeMs;
  if (!proof.suiteRuns || !expiresValid) return {};
  return Object.fromEntries(
    suiteProjects.map((project) => {
      const job = jobs.find(({ name }) => name === suiteJob(project));
      const passed =
        job?.conclusion === 'success' &&
        job.steps?.some(
          ({ name, conclusion }) =>
            name === suiteReportStep && conclusion === 'success',
        );
      const planned = proof.suiteRuns[project];
      return [
        project,
        Object.fromEntries(
          Object.entries(suiteHashes(sourceInputs, project)).map(
            ([name, hash]) => {
              const outcome =
                hash === suiteHashes(proof.fingerprints, project)[name]
                  ? suiteOutcome(planned, name, passed, job)
                  : 'unknown';
              return [name, outcome];
            },
          ),
        ),
      ];
    }),
  );
}

function browserTests(suite, file) {
  const specs = (suite.specs ?? []).flatMap((spec) =>
    spec.tests.map((test) => ({
      ...test,
      file: spec.file ?? suite.file ?? file,
    })),
  );
  return [
    ...specs,
    ...(suite.suites ?? []).flatMap((child) =>
      browserTests(child, suite.file ?? file),
    ),
  ];
}

export function passingFiles(project, report, directory = process.cwd()) {
  if (project === 'unit') {
    if (report.success !== true) return new Set();
    return new Set(
      report.testResults
        .filter(
          ({ status, assertionResults }) =>
            status === 'passed' &&
            assertionResults.length &&
            assertionResults.every(({ status }) => status === 'passed'),
        )
        .map(({ name }) => relative(directory, name).split(sep).join('/')),
    );
  }
  const byFile = new Map();
  for (const test of browserTests(report)) {
    if (test.projectName !== project) continue;
    const passed =
      test.expectedStatus === 'passed' &&
      test.status === 'expected' &&
      test.results.length === 1 &&
      test.results[0].status === 'passed';
    byFile.set(test.file, (byFile.get(test.file) ?? true) && passed);
  }
  return new Set(
    [...byFile]
      .filter(([, passed]) => passed)
      .map(([file]) => `tests/browser/${file}`),
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [command, project, reportPath] = process.argv.slice(2);
  if (!suiteProjects.includes(project))
    throw new Error('Unknown suite project.');
  const reuse = JSON.parse(process.env.CI_SUITE_REUSE ?? '{}');
  const excluded = excludedSuites(reuse, project);
  if (command === 'run-unit' && project === 'unit') {
    const exclusions = suites
      .filter(({ name }) => excluded.includes(name))
      .flatMap(({ unit }) => ['--exclude', unit]);
    const result = spawnSync(
      'pnpm',
      [
        'exec',
        'vitest',
        'run',
        '--reporter=default',
        '--reporter=json',
        '--outputFile.json',
        reportPath,
        ...exclusions,
      ],
      { stdio: 'inherit' },
    );
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } else if (command === 'verify') {
    const inputs = JSON.parse(process.env.CI_SUITE_INPUTS);
    const report = JSON.parse(readFileSync(reportPath, 'utf8'));
    const complete =
      project === 'unit'
        ? report.success === true &&
          report.numTotalTests > 0 &&
          report.numPendingTests === 0 &&
          report.numTodoTests === 0
        : report.stats?.expected > 0 &&
          report.stats.skipped === 0 &&
          report.stats.flaky === 0 &&
          report.stats.unexpected === 0;
    if (!complete) throw new Error(`Incomplete suite report for ${project}.`);
    const passing = passingFiles(project, report);
    const expected = Object.keys(suiteHashes(inputs, project));
    for (const suite of suites.filter(({ name }) => expected.includes(name))) {
      if (passing.has(suite[kind(project)]) === excluded.includes(suite.name))
        throw new Error(
          `Unexpected suite coverage for ${project}/${suite.name}.`,
        );
    }
  } else {
    throw new Error('Unknown suite command.');
  }
}
