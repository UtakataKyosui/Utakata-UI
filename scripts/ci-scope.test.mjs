import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fingerprints, manifestChanges } from './ci-evidence.mjs';
import { inputGates, requiredJobs } from './ci-policy.mjs';
import {
  browserPlan,
  selectScope,
  validateWholeJobReuse,
} from './ci-scope.mjs';

test('whole-job hits cannot override missing or newer suite outcomes', () => {
  const inputs = { suites: { browser: { alert: 'alert', badge: 'badge' } } };
  const previous = { runId: 1, attempt: 1 };
  const key = 'browser:chromium-light';
  for (const suites of [
    { badge: previous },
    { alert: previous, badge: { ...previous, attempt: 2 } },
    { alert: previous, badge: previous },
  ]) {
    const reuse = { [key]: previous };
    const suiteReuse = { 'chromium-light': suites };
    validateWholeJobReuse(inputs, ['chromium-light'], reuse, suiteReuse);
    if (suites.alert === previous && suites.badge === previous) {
      assert.deepEqual(reuse, { [key]: previous });
      assert.deepEqual(suiteReuse, {});
    } else {
      assert.deepEqual(reuse, {});
      assert.deepEqual(suiteReuse, { 'chromium-light': suites });
    }
  }
});

test('reviewed suites have dedicated specs and matching unit files', () => {
  const { suites } = fingerprints();
  assert.ok(Object.hasOwn(suites.browser, 'accordion'));
  assert.ok(Object.hasOwn(suites.unit, 'accordion'));
  for (const name of ['coverage', 'accessibility', 'interaction-states'])
    assert.ok(!Object.hasOwn(suites.browser, name));
  const root = 'packages/react/src/components';
  const sources = readdirSync(root)
    .map((file) => readFileSync(`${root}/${file}`, 'utf8'))
    .join('\n');
  for (const suite of Object.keys(suites.browser)) {
    assert.ok(existsSync(`tests/browser/${suite}.spec.ts`), suite);
    const component = suite.replace(/(^|-)([a-z])/g, (_, _dash, letter) =>
      letter.toUpperCase(),
    );
    assert.doesNotMatch(
      sources,
      new RegExp(`['"][.]/${component}[.]js['"]`),
      `${component} is a shared dependency`,
    );
  }
});

const reactManifest = 'packages/react/package.json';
const manifest = { version: '1.0.0', files: ['dist'] };

function manifestScope(after, path = reactManifest, extra = []) {
  const { versionOnly, filesOnly } = manifestChanges('base', (ref) =>
    JSON.stringify(ref === `HEAD:${path}` ? after : manifest),
  );
  return selectScope([path, ...extra], false, versionOnly, filesOnly);
}

test('React files-only edits keep packed verification without browser jobs', () => {
  const after = { ...manifest, files: ['dist', 'skills'] };
  const scope = manifestScope(after);
  assert.equal(scope.react, true);
  assert.equal(scope.build, true);
  assert.equal(scope.lint, true);
  assert.equal(scope.docs, false);
  assert.equal(scope.tests, false);
  assert.equal(browserPlan(scope.browser, {}).browser_plan, '[]');
  assert.equal(manifestScope(after, 'packages/cli/package.json').full, true);
  const mixed = manifestScope(after, reactManifest, [
    'packages/react/src/styles/styles.css',
  ]);
  assert.equal(mixed.browser, true);
});

test('other React metadata edits retain full gates even alongside files', () => {
  for (const edit of [
    { dependencies: { react: '*' } },
    { peerDependencies: { react: '*' } },
    { exports: './dist/index.js' },
    { scripts: { build: 'tsc' } },
    { description: 'changed' },
  ]) {
    assert.equal(manifestScope({ ...manifest, ...edit }).full, true);
    assert.equal(
      manifestScope({ ...edit, files: [], version: '1.0.0' }).full,
      true,
    );
  }
  assert.equal(manifestScope({ version: '1.0.1', files: [] }).full, true);
});

test('README and agent rules do not start build or browser jobs', () => {
  const docs = selectScope(['README.md', 'ACCESSIBILITY.md']);
  assert.equal(docs.lint, true);
  assert.equal(docs.browser, false);
  assert.equal(docs.build, false);
  assert.equal(docs.tests, false);
  assert.equal(selectScope(['.claude/rules/accessibility.md']).agents, true);
  const packagedReadme = selectScope(['packages/react/README.md']);
  assert.equal(packagedReadme.react, true);
  assert.equal(packagedReadme.browser, false);
});

test('the packaged consumer Skill runs the agent checks and the package build only', () => {
  const scope = selectScope(['packages/react/skills/utakata-ui/SKILL.md']);
  assert.equal(scope.agents, true);
  assert.equal(scope.react, true);
  assert.equal(scope.build, true);
  assert.equal(scope.browser, false);
});

test('the consumer Skill test runs the agent checks only', () => {
  const scope = selectScope(['scripts/consumer-skill.test.mjs']);
  assert.equal(scope.agents, true);
  assert.equal(scope.full, false);
  assert.equal(scope.browser, false);
});

test('an AEL-only change leaves runtime jobs to the source diff', () => {
  const specFiles = [
    '.ael/system.k',
    '.ael/react-components/Button.k',
    '.ael/ael.pins',
    '.ael/kcl.mod',
  ];
  const scope = selectScope(specFiles);
  for (const flag of ['full', 'types', 'tests', 'build', 'browser', 'docs']) {
    assert.equal(scope[flag], false, flag);
  }
  const withSource = selectScope([
    ...specFiles,
    'packages/react/src/components/Button.tsx',
  ]);
  assert.equal(withSource.browser, true);
  assert.equal(withSource.tests, true);
});

test('component changes retain consumer, browser, docs and unit coverage', () => {
  const scope = selectScope(['packages/react/src/components/Button.tsx']);
  for (const flag of [
    'types',
    'tests',
    'markup',
    'browser',
    'react',
    'docs',
    'fallow',
  ])
    assert.equal(scope[flag], true, flag);
});

test('React exports and manifest changes verify the packed library and Blume docs', () => {
  for (const file of [
    'packages/react/src/index.ts',
    'packages/react/src/metadata/manifest.ts',
    'packages/react/tsconfig.build.json',
  ]) {
    const scope = selectScope([file]);
    assert.equal(scope.react, true, file);
    assert.equal(scope.docs, true, file);
    assert.equal(scope.build, true, file);
  }
  assert.equal(selectScope(['packages/react/README.md']).docs, false);
  assert.equal(
    selectScope(['packages/react/src/tests/diagnostics.test.tsx']).docs,
    false,
  );
});

test('JSDoc verification changes select source and packed checks', () => {
  for (const file of [
    'scripts/public-api-jsdoc.mjs',
    'scripts/verify-jsdoc-dist.mjs',
  ]) {
    const scope = selectScope([file]);
    assert.equal(scope.tests, true, file);
    assert.equal(scope.react, true, file);
    assert.equal(scope.build, true, file);
  }
});

test('public prop convention changes run unit tests without package, docs or browser gates', () => {
  for (const file of [
    'packages/api-conventions/src/rules.mjs',
    'packages/api-conventions/src/public-api.test.mjs',
    'packages/api-conventions/baseline.json',
    'packages/api-conventions/README.md',
    'scripts/base-revision.mjs',
    'scripts/check-baselines.mjs',
    'scripts/check-baselines.test.mjs',
  ]) {
    const scope = selectScope([file]);
    assert.equal(scope.tests, true, file);
    assert.equal(scope.fallow, true, file);
    for (const flag of ['full', 'browser', 'docs', 'react', 'build'])
      assert.equal(scope[flag], false, `${file}: ${flag}`);
    assert.deepEqual(inputGates(file), ['checks', 'unit'], file);
  }
  assert.equal(
    selectScope(['packages/api-conventions/package.json']).full,
    true,
  );
});

test('CSS keeps browser/build checks; docs MCP config selects docs without a separate package gate', () => {
  assert.equal(
    selectScope(['packages/react/src/styles/styles.css']).browser,
    true,
  );
  const docs = selectScope(['packages/docs/blume.config.ts']);
  assert.equal(docs.docs, true);
  assert.equal(docs.types, true);
  assert.equal(docs.browser, false);
  assert.equal(docs.build, false);
  assert.equal('mcp' in docs, false);
});

test('docs and unit fixtures only run their relevant gates', () => {
  const docs = selectScope(['packages/docs/docs/getting-started.md']);
  assert.equal(docs.docs, true);
  assert.equal(docs.react, false);
  assert.equal(docs.browser, false);
  const recipe = selectScope(['packages/docs/recipes/effect/recipes.tsx']);
  assert.equal(recipe.docs, true);
  assert.equal(recipe.browser, true);
  const unit = selectScope(['packages/react/src/tests/diagnostics.test.tsx']);
  assert.equal(unit.tests, true);
  assert.equal(unit.react, false);
  assert.equal(unit.browser, false);
  assert.equal(
    selectScope(['tests/browser/accessibility.spec.ts']).browser,
    true,
  );
  for (const file of ['playwright.config.ts', 'tests/browser/vite.config.ts']) {
    const browser = selectScope([file]);
    assert.equal(browser.browser, true);
    assert.equal(browser.build, false);
    assert.equal(browser.tests, false);
  }
});

test('screen reader fixtures and engine configs select browser checks without unrelated package gates', () => {
  for (const file of [
    'tests/screen-reader/output.spec.ts',
    'playwright.screen-reader.config.ts',
    'playwright.cross-browser.config.ts',
  ]) {
    const scope = selectScope([file]);
    assert.equal(scope.browser, true, file);
    assert.equal(scope.types, true, file);
    assert.equal(scope.build, false, file);
    // The reader helpers also have Vitest coverage.
    assert.equal(scope.tests, file.startsWith('tests/screen-reader/'), file);
  }
});

test('dependencies, shared configuration, unknown code and unverified bases use full gates', () => {
  for (const file of [
    'pnpm-lock.yaml',
    'package.json',
    'packages/react/package.json',
    'vitest.config.ts',
    'packages/react/src/tests/test-setup.ts',
    '.markuplintrc.json',
    '.github/workflows/quality.yml',
    '.github/workflows/new-workflow.yml',
    'scripts/ci-policy.mjs',
    'scripts/ci-scope.mjs',
    'new-tool.mjs',
  ]) {
    const scope = selectScope([file]);
    assert.ok(Object.values(scope).every(Boolean), file);
  }
  assert.ok(Object.values(selectScope([], true)).every(Boolean));
});

test('GitHub templates, label automation and OpenSpec select static checks only', () => {
  const files = [
    '.github/ISSUE_TEMPLATE/accessibility.yml',
    '.github/ISSUE_TEMPLATE/config.yml',
    '.github/pull_request_template.md',
    '.github/workflows/actions.lock',
    '.github/workflows/label-issue-comments.yml',
    '.github/workflows/label-issues.yml',
    '.github/workflows/label-pull-requests.yml',
    '.github/CI.md',
    'openspec/config.yaml',
    'openspec/changes/example/.openspec.yaml',
    'openspec/changes/example/specs/example/spec.md',
  ];
  const checksOnly = {
    checks: true,
    unit: false,
    build: false,
    docs: false,
    browser: false,
  };
  for (const file of files) {
    const scope = selectScope([file]);
    assert.equal(scope.full, false, file);
    assert.deepEqual(requiredJobs(scope), checksOnly, file);
    assert.equal(inputGates(file).includes('browser'), false, file);
  }
  assert.deepEqual(requiredJobs(selectScope(files)), checksOnly);
  assert.equal(browserPlan(selectScope(files).browser, {}).browser_plan, '[]');
  assert.equal(selectScope(files, true).browser, true);
  const mixed = selectScope([...files, 'packages/react/src/styles/styles.css']);
  assert.equal(mixed.browser, true);
});

test('multi-commit/deletion/rename path lists preserve all affected areas', () => {
  // --no-renames emits both old and new paths, including deleted source files.
  const scope = selectScope([
    'packages/react/src/components/Removed.tsx',
    'packages/docs/examples/new.tsx',
  ]);
  assert.equal(scope.browser, true);
  assert.equal(scope.react, true);
  assert.equal(scope.docs, true);
});

test('CLI work has its own gate; shared browser and release policy invalidate all gates', () => {
  for (const file of [
    'packages/cli/src/index.mjs',
    'scripts/verify-cli-package.mjs',
  ]) {
    const scope = selectScope([file]);
    assert.equal(scope.cli, true);
    assert.equal(scope.build, true);
    assert.equal(scope.browser, false);
    assert.equal(scope.tests, false);
  }
  for (const file of [
    '.github/workflows/browser.yml',
    '.github/workflows/release.yml',
    '.github/workflows/release-cli.yml',
    'scripts/prior-verification.mjs',
    'scripts/verified-runs.mjs',
  ]) {
    assert.equal(selectScope([file]).full, true, file);
  }
});

test('v2 candidate fixtures also rerun the packed package verification', () => {
  for (const file of [
    'tests/browser/v2-candidate-controls.tsx',
    'tests/browser/v2-candidate.css',
    'tests/browser/v2-reference-fixture.tsx',
    'scripts/verify-v2-candidate.mjs',
  ])
    assert.equal(selectScope([file]).react, true, file);
  assert.equal(selectScope(['tests/browser/layout-fixture.tsx']).react, false);
});

test('usage examples also run in the browser, unit and packed package checks', () => {
  for (const file of [
    'packages/docs/examples/recipes/settings-form.tsx',
    'packages/docs/examples/en/recipes/settings-form.tsx',
  ]) {
    const scope = selectScope([file]);
    for (const flag of ['docs', 'markup', 'types', 'browser', 'tests', 'react'])
      assert.equal(scope[flag], true, `${file}: ${flag}`);
  }
  assert.equal(selectScope(['scripts/verify-packed-recipes.mjs']).react, true);
  assert.equal(
    selectScope(['packages/docs/examples/button.tsx']).browser,
    false,
  );
});

test('new browser JSX fixtures retain static markup validation', () => {
  const scope = selectScope(['tests/browser/layout-fixture.tsx']);
  assert.equal(scope.markup, true);
  assert.equal(scope.browser, true);
});
