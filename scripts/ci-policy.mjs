// Additive rules: unknown paths invalidate every gate.
const flags = [
  'lint',
  'types',
  'tests',
  'markup',
  'browser',
  'docs',
  'react',
  'cli',
  'agents',
  'fallow',
];
const rules = [
  [
    /(^|\/)package\.json$|^(pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig\.json|biome\.json|vitest\.config\.ts|vite\.config\.ts|\.markuplintrc\.json|\.fallowrc\.json)$|(^|\/)test-setup\.[cm]?[jt]s$|^scripts\/(ci-scope|ci-policy|ci-evidence|lint-markup|prior-verification|verified-runs)/,
    ['full'],
  ],
  [
    /^(AGENTS\.md$|\.agents\/|\.claude\/|\.codex\/|skills\/|scripts\/(agent-hooks|consumer-skill))/,
    ['agents'],
  ],
  [/^packages\/react\/skills\//, ['agents']],
  [/^\.ael\//, []],
  // The checks job validates every OpenSpec artifact.
  [/^openspec\//, []],
  [
    /^packages\/react\/(?!src\/tests\/)(?!.*\.(md|txt)$)(?!.*\/LICENSE$)/,
    ['react', 'browser', 'docs', 'fallow'],
  ],
  [/^packages\/react\/.*\.[cm]?[jt]sx?$/, ['types', 'tests', 'fallow']],
  [/^packages\/react\/src\/tests\//, ['tests', 'fallow']],
  [/^packages\/react\/src\/components\/.*\.tsx$/, ['markup']],
  [/^packages\/react\/.*(?:\.(md|txt)|\/LICENSE)$/, ['react']],
  // Vitest runs the public prop conventions with the other unit tests. They
  // also compare the README tables with the rules.
  [
    /^packages\/api-conventions\/|^scripts\/(?:base-revision|check-baselines(?:\.test)?)\.mjs$/,
    ['tests', 'fallow'],
  ],
  [/^packages\/cli\/|^scripts\/verify-cli-package\.mjs$/, ['cli', 'fallow']],
  [/^packages\/cli\/src\/registry\.mjs$/, ['docs']],
  [/^packages\/docs\/scripts\/generate-registry\.mjs$/, ['cli', 'fallow']],
  [/^packages\/docs\//, ['docs']],
  [/^packages\/docs\/.*\.[jt]sx?$/, ['types', 'fallow']],
  [/^packages\/docs\/.*\.tsx$/, ['markup']],
  [/^packages\/docs\/recipes\/effect\//, ['browser']],
  // Usage examples also run in Chromium and in the packed consumer.
  [
    /^packages\/docs\/examples\/(?:en\/)?recipes\//,
    ['browser', 'tests', 'react'],
  ],
  [
    /^tests\/(browser|screen-reader)\/|^playwright(?:\.(?:cross-browser|screen-reader))?\.config\.ts$|^scripts\/required-browser-checks\.mjs$/,
    ['browser', 'types', 'fallow'],
  ],
  [/^tests\/browser\/.*\.(tsx|html)$/, ['markup']],
  // Vitest covers the speech helpers (speech.unit.ts).
  [/^tests\/screen-reader\//, ['tests']],
  [
    /^scripts\/verify-(?:react-package|packed-recipes|v2-candidate)\.mjs$/,
    ['react', 'fallow'],
  ],
  // The packed-package check also compiles and runs the v2 candidate.
  [/^tests\/browser\/v2-(?:candidate|reference)[^/]*\.(?:tsx|css)$/, ['react']],
  [
    /^scripts\/(?:verify-jsdoc-dist|public-api-jsdoc)\.mjs$/,
    ['react', 'tests', 'fallow'],
  ],
  [/^scripts\/accessibility-lint\.test\.mjs$/, ['markup', 'fallow']],
  [/\.(md|txt)$|^\.github\/ISSUE_TEMPLATE\/[^/]+\.ya?ml$|^\.gitignore$/, []],
];

export const evidenceGates = ['checks', 'unit', 'build', 'docs', 'browser'];
// The reusable browser workflow's matrix. Job names are what GitHub reports.
// voiceover-webkit is manual-only and stays unverified while GitHub's macOS
// arm64 runners lack capacity; see "VoiceOver is temporarily manual" in CI.md.
export const browserJobs = [
  ...['chromium', 'firefox', 'webkit'].flatMap((engine) =>
    ['light', 'dark'].map((theme) => ({
      id: `${engine}-${theme}`,
      // Chromium runs the complete suite in shards; see browser.yml.
      kind: engine === 'chromium' ? 'chromium' : 'browser',
    })),
  ),
  ...['nvda-firefox'].map((id) => ({
    id,
    kind: 'screen-reader',
  })),
].map((job) => ({
  ...job,
  name: `browser-accessibility / ${job.kind === 'chromium' ? 'browser' : job.kind} (${job.id})`,
}));
// Manual browser.yml runs include these by default; no gate requires them.
export const manualScreenReaders = ['voiceover-webkit'];
export const browserJobNames = browserJobs.map((job) => job.name);

export function selectScope(
  files,
  full = false,
  versionOnly = new Set(),
  filesOnly = new Set(),
) {
  const scope = Object.fromEntries(flags.map((flag) => [flag, full]));
  for (const file of files) {
    scope.lint = true;
    const selected = fileScope(file, versionOnly, filesOnly);
    if (selected.includes('full')) return selectScope([], true);
    for (const flag of selected) scope[flag] = true;
  }
  scope.checks = scope.lint || scope.types || scope.tests || scope.markup;
  scope.build = scope.react || scope.cli;
  scope.full = full;
  return scope;
}

function fileScope(file, versionOnly, filesOnly) {
  if (
    /^\.github\/workflows\/(actions\.lock|label-(issues|issue-comments|pull-requests)\.yml)$/.test(
      file,
    )
  )
    return [];
  if (file.startsWith('.github/workflows/')) return ['full'];
  if (filesOnly.has(file) && file === 'packages/react/package.json')
    return ['react'];
  if (versionOnly.has(file)) {
    if (file === 'packages/react/package.json') return ['react', 'docs'];
    if (file === 'packages/cli/package.json') return ['cli'];
    return ['full'];
  }
  const matched = rules.filter(([pattern]) => pattern.test(file));
  return matched.length ? matched.flatMap(([, names]) => names) : ['full'];
}

// Orchestration decides which gates run, not what a gate's commands test.
// Each gate keeps its own workflow definition as an input.
const gateWorkflows = {
  '.github/workflows/quality.yml': ['checks', 'unit', 'build', 'docs'],
  '.github/workflows/browser.yml': ['browser'],
};
const orchestration =
  /^\.github\/workflows\/|^scripts\/(ci-(scope|policy|evidence|gate|local)|verified-runs|prior-verification)\./;

export function inputGates(path) {
  if (Object.hasOwn(gateWorkflows, path)) return gateWorkflows[path];
  if (orchestration.test(path)) return [];
  const jobs = requiredJobs(selectScope([path]));
  return evidenceGates.filter(
    (gate) =>
      jobs[gate] || (gate === 'browser' && path.startsWith('packages/cli/')),
  );
}

export function requiredJobs(scope) {
  return {
    checks: scope.checks,
    unit: scope.tests || scope.cli,
    build: scope.build,
    docs: scope.docs,
    browser: scope.browser,
  };
}
