import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gatesPassed } from './ci-gate.mjs';
import { browserJobs, manualScreenReaders } from './ci-policy.mjs';
import { browserPlan, selectScope } from './ci-scope.mjs';

test('Quality runs the complete dependency-free CI regression suite before scope selection', () => {
  const { scripts } = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  );
  const workflow = readFileSync(
    new URL('../.github/workflows/quality.yml', import.meta.url),
    'utf8',
  );
  const scopeJob = workflow.split('\n  checks:\n')[0];
  assert.ok(scopeJob.includes(`run: ${scripts['test:ci']}\n`));
  assert.ok(
    scopeJob.indexOf(`run: ${scripts['test:ci']}\n`) <
      scopeJob.indexOf('run: node scripts/ci-scope.mjs'),
  );
});

function fixture(required) {
  return {
    scope: {
      result: 'success',
      outputs: {
        ...Object.fromEntries(
          ['checks', 'tests', 'cli', 'build', 'docs', 'browser', 'fallow'].map(
            (key) => [key, String(required)],
          ),
        ),
        ...browserPlan(required, {}),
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
      ].map((key) => [key, { result: required ? 'success' : 'skipped' }]),
    ),
  };
}

test('suite exclusions require matching, unexpired evidence and a passing job', () => {
  const jobs = fixture(true);
  const scope = jobs.scope.outputs;
  const fingerprint = 'a'.repeat(64);
  const proof = {
    fingerprint,
    runId: 10,
    attempt: 1,
    sha: 'b'.repeat(40),
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  };
  scope.fingerprints = JSON.stringify({
    suites: { browser: { badge: fingerprint } },
  });
  const configure = (project, name, source) => {
    scope.suite_reuse = JSON.stringify({ [project]: { [name]: source } });
  };
  configure('chromium-light', 'badge', proof);
  assert.equal(gatesPassed(jobs, 'pull_request'), true);
  for (const [project, suite, source] of [
    ['chromium-light', 'coverage', proof],
    ['firefox-light', 'badge', proof],
    [
      'chromium-light',
      'badge',
      { ...proof, expiresAt: new Date(0).toISOString() },
    ],
    ['chromium-light', 'badge', { ...proof, fingerprint: 'c'.repeat(64) }],
  ]) {
    configure(project, suite, source);
    assert.equal(gatesPassed(jobs, 'pull_request'), false);
  }
  configure('chromium-light', 'badge', proof);
  jobs['browser-accessibility'].result = 'skipped';
  assert.equal(gatesPassed(jobs, 'pull_request'), false);
});

test('aggregate CLI identifies the failing job without blaming irrelevant browser skips', () => {
  const jobs = fixture(false);
  jobs.scope.outputs.checks = 'true';
  jobs.checks.result = 'failure';
  const result = spawnSync(process.execPath, ['scripts/ci-gate.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: {
      ...process.env,
      RESULTS: JSON.stringify(jobs),
      EVENT_NAME: 'pull_request',
      GITHUB_STEP_SUMMARY: '',
    },
    encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(
    result.stdout,
    /checks: failure; required for this change — gate failed/,
  );
  assert.match(
    result.stdout,
    /browser-accessibility: skipped; not required for this change\n/,
  );
});

test('non-component PRs pass with irrelevant browser, screen reader and package gates skipped', () => {
  for (const files of [
    ['packages/docs/blume.config.ts', 'packages/docs/public/icon.png'],
    ['packages/docs/docs/getting-started.md'],
    ['README.md'],
    ['skills/utakata-verify/SKILL.md'],
    ['packages/react/skills/utakata-ui/SKILL.md'],
    ['packages/cli/src/index.mjs'],
  ]) {
    const scope = selectScope(files);
    const jobs = fixture(false);
    jobs.scope.outputs = Object.fromEntries(
      Object.entries(scope).map(([key, value]) => [key, String(value)]),
    );
    const applicable = {
      checks: scope.checks,
      unit: scope.tests || scope.cli,
      build: scope.build,
      docs: scope.docs,
      'browser-accessibility': scope.browser,
      fallow: scope.fallow,
    };
    for (const [job, needed] of Object.entries(applicable))
      jobs[job].result = needed ? 'success' : 'skipped';
    assert.equal(scope.browser, false, files.join(', '));
    assert.equal(gatesPassed(jobs, 'pull_request'), true, files.join(', '));
    // A real lint/build failure must still block the same non-component PR.
    jobs.checks.result = 'failure';
    assert.equal(gatesPassed(jobs, 'pull_request'), false);
  }
});

test('aggregate permits only irrelevant skips; every missing or nonpassing required gate fails', () => {
  assert.equal(gatesPassed(fixture(true), 'pull_request'), true);
  assert.equal(gatesPassed(fixture(false), 'pull_request'), true);
  const missingOutput = fixture(false);
  delete missingOutput.scope.outputs.browser;
  assert.equal(gatesPassed(missingOutput, 'pull_request'), false);
  for (const job of Object.keys(fixture(true))) {
    for (const status of ['failure', 'cancelled', 'skipped', undefined]) {
      const jobs = fixture(true);
      jobs[job].result = status;
      assert.equal(
        gatesPassed(jobs, 'pull_request'),
        false,
        `${job}: ${status}`,
      );
    }
  }
  const main = fixture(true);
  main.fallow.result = 'skipped';
  assert.equal(gatesPassed(main, 'push'), true);
  assert.equal(gatesPassed(main, 'pull_request'), false);
});

test('Quality and React release share the complete browser and screen reader gate', () => {
  const read = (name) =>
    readFileSync(
      new URL(`../.github/workflows/${name}.yml`, import.meta.url),
      'utf8',
    );
  for (const name of ['quality', 'release']) {
    assert.match(read(name), /uses: \.\/\.github\/workflows\/browser\.yml/);
  }
  assert.match(
    read('release'),
    /needs: \[version, prior, browser-accessibility, verify\]/,
  );
  assert.match(read('quality'), /run: node scripts\/ci-gate\.mjs/);
  // Reusable runs default to the policy's required job list, which Quality
  // narrows to the jobs without reusable evidence. Manual runs also include the
  // screen readers that no gate requires.
  assert.deepEqual(manualScreenReaders, ['voiceover-webkit']);
  assert.ok(browserJobs.some((job) => job.id === 'nvda-firefox'));
  for (const id of manualScreenReaders)
    assert.ok(!browserJobs.some((job) => job.id === id), id);
  const browser = read('browser');
  for (const [input, kind] of [
    ['chromium_projects', 'chromium'],
    ['browser_projects', 'browser'],
    ['screen_readers', 'screen-reader'],
  ]) {
    const defaults = [
      ...browser.matchAll(
        new RegExp(
          `${input}:\\n\\s+type: string\\n\\s+default: '([^']+)'`,
          'g',
        ),
      ),
    ].map((match) => JSON.parse(match[1]));
    assert.equal(defaults.length, 2, input);
    const required = browserJobs
      .filter((job) => job.kind === kind)
      .map((job) => job.id);
    const manual = kind === 'screen-reader' ? manualScreenReaders : [];
    assert.deepEqual(defaults, [required, [...required, ...manual]], input);
    assert.ok(browser.includes(`if: inputs.${input} != '[]'`), input);
    assert.ok(browser.includes(`\${{ fromJSON(inputs.${input}) }}`), input);
    assert.ok(
      read('quality').includes(
        `${input}: \${{ needs.scope.outputs.${input} }}`,
      ),
      input,
    );
  }
  assert.match(read('browser'), /fail-fast: false/);
  assert.match(
    read('browser'),
    /CI_BROWSER_PROJECT: \$\{\{ matrix.project \}\}/,
  );
  assert.match(read('browser'), /--project=\$\{\{ matrix.project \}\}/);
  assert.doesNotMatch(
    read('browser'),
    /continue-on-error|--grep|--pass-with-no-tests/,
  );
});

test('Linux browser jobs use a pinned image matching the Playwright dependency', () => {
  const { devDependencies } = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  );
  const workflow = readFileSync(
    new URL('../.github/workflows/browser.yml', import.meta.url),
    'utf8',
  );
  const [linux, screenReader] = workflow.split('\n  screen-reader:\n');
  const image = linux.match(
    /image: mcr\.microsoft\.com\/playwright:v([\d.]+)-noble@sha256:[a-f0-9]{64}\n/,
  );
  assert.equal(image?.[1], devDependencies['@playwright/test']);
  assert.doesNotMatch(linux, /install-deps|--with-deps/);
  assert.match(linux, /PLAYWRIGHT_BROWSERS_PATH=\$RUNNER_TEMP\/cold-browsers/);
  assert.match(
    linux,
    /if: inputs\.cache_mode == 'cold'\n\s+run: pnpm exec playwright install --only-shell/,
  );
  assert.match(
    linux,
    /export HOME=\/root\n\s+git config --global --add safe\.directory "\$GITHUB_WORKSPACE"/,
  );
  assert.doesNotMatch(screenReader, /container:/);
});

test('releases skip a verification job only when prior evidence was reused', () => {
  for (const [name, gates] of [
    ['release', ['checks', 'browser']],
    ['release-cli', ['checks']],
  ]) {
    const workflow = readFileSync(
      new URL(`../.github/workflows/${name}.yml`, import.meta.url),
      'utf8',
    );
    assert.ok(
      workflow.includes(
        `run: node scripts/prior-verification.mjs ${name}.yml ${gates.join(',')}\n`,
      ),
    );
    assert.match(workflow, /actions: read/);
    assert.match(
      workflow,
      /FULL_VERIFICATION: \$\{\{ inputs\.full_verification \}\}/,
    );
    const publish = workflow.split('\n  release:\n')[1];
    const condition = publish.split('    runs-on:')[0];
    assert.match(
      condition,
      /!cancelled\(\) && needs\.prior\.result == 'success'/,
    );
    const jobs = { checks: 'verify', browser: 'browser-accessibility' };
    for (const gate of gates) {
      const job = jobs[gate];
      assert.ok(
        condition.includes(
          `(needs.${job}.result == 'success' || (needs.${job}.result == 'skipped' && needs.prior.outputs.${gate} == 'reuse'))`,
        ),
        `${name} ${gate}`,
      );
      assert.ok(
        workflow.includes(
          `  ${job}:\n    needs: prior\n    if: needs.prior.outputs.${gate} == 'run'\n`,
        ),
        `${name} ${job}`,
      );
    }
    // Publication always rebuilds, packs and tests the exact archive it uploads.
    assert.match(publish, /verify-(react|cli)-package\.mjs/);
    assert.doesNotMatch(publish, /run: pnpm check/);
    // The React archive has no prepack, so it must be built before any pack.
    const reactPack = publish.search(
      /npm pack \.\/packages\/react|pnpm --filter @utakata-ui\/react pack/,
    );
    if (reactPack !== -1)
      assert.ok(
        publish.indexOf('run: pnpm --filter @utakata-ui/react build') !== -1 &&
          publish.indexOf('run: pnpm --filter @utakata-ui/react build') <
            reactPack,
        name,
      );
  }
});

test('releases default to verification and expose the token only to explicit manual publication', () => {
  for (const name of ['release', 'release-cli']) {
    const workflow = readFileSync(
      new URL(`../.github/workflows/${name}.yml`, import.meta.url),
      'utf8',
    );
    assert.match(workflow, /default: verify/);
    assert.match(workflow, /options: \[verify, oidc, token\]/);
    assert.match(
      workflow,
      /if: github.event_name == 'push' \|\| inputs.release_mode == 'oidc'/,
    );
    assert.match(
      workflow,
      /if: github.event_name == 'workflow_dispatch' && inputs.release_mode == 'token'/,
    );
    assert.equal((workflow.match(/secrets\.NPM_TOKEN/g) ?? []).length, 1);
    const [verification, tokenStep] = workflow.split(
      '      - name: Publish with npm Environment token',
    );
    assert.doesNotMatch(verification, /secrets\.NPM_TOKEN/);
    assert.match(tokenStep, /node scripts\/publish-npm-token\.mjs/);
    assert.equal((workflow.match(/^\s+environment:/gm) ?? []).length, 1);
    assert.ok(
      workflow.includes(
        "    environment: ${{ (github.event_name == 'push' || inputs.release_mode != 'verify') && 'npm' || '' }}\n",
      ),
    );
    assert.match(workflow, /git merge-base --is-ancestor HEAD origin\/main/);
    assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
  }
});

test('Chromium results come from a report that requires every shard', () => {
  const workflow = readFileSync(
    new URL('../.github/workflows/browser.yml', import.meta.url),
    'utf8',
  );
  const [, shards] = /shard: \[([\d, ]+)\]/.exec(workflow);
  const count = shards.split(',').length;
  assert.ok(
    workflow.includes(`CI_BROWSER_SHARD: \${{ matrix.shard }}/${count}`),
  );
  const [, report] = workflow.split('\n  chromium-report:\n');
  assert.match(report, /^ {4}name: browser \(\$\{\{ matrix.project \}\}\)/);
  for (const shard of shards.split(',').map(Number))
    assert.ok(report.includes(`test -s blob-report/shard-${shard}.zip`));
  // merge-reports ignores reporter failures, so the evidence must be checked.
  assert.match(
    report,
    /merge-reports --config=playwright.config.ts blob-report\n(?:\s+#.*\n)*\s+jq --exit-status '\.status == "passed"' test-results\/browser-evidence\.json\n/,
  );
});

test('screen reader jobs execute on real OS runners and retain output', () => {
  const workflow = readFileSync(
    new URL('../.github/workflows/browser.yml', import.meta.url),
    'utf8',
  );
  for (const [reader, os] of [
    ['voiceover-webkit', 'macos-15'],
    ['nvda-firefox', 'windows-2025'],
  ])
    assert.ok(workflow.includes(reader) && workflow.includes(os), reader);
  assert.match(workflow, /pnpm exec guidepup setup --ci/);
  assert.match(workflow, /pnpm exec guidepup install/);
  assert.match(workflow, /run: pnpm test:a11y:screen-reader/);
  assert.match(workflow, /name: screen-reader \(\$\{\{ matrix.reader \}\}\)/);
});

test('release workflows publish only changed package.json versions on main', () => {
  for (const [workflowName, target] of [
    ['release', 'react'],
    ['release-cli', 'cli'],
  ]) {
    const workflow = readFileSync(
      new URL(`../.github/workflows/${workflowName}.yml`, import.meta.url),
      'utf8',
    );
    assert.ok(workflow.includes(`paths: [packages/${target}/package.json]`));
    assert.match(workflow, /branches: \[main\]/);
    assert.doesNotMatch(workflow, /tags:/);
    assert.ok(
      workflow.includes(`run: node scripts/release-version.mjs ${target}`),
    );
    assert.match(workflow, /if: needs.version.outputs.release == 'true'/);
    assert.ok(workflow.includes(`utakata-ui-${target}-`));
    assert.ok(workflow.includes('needs.version.outputs.version'));
  }
});

test('browser jobs are each either executed or validly reused, and only failed ones rerun', () => {
  const fingerprint = 'b'.repeat(64);
  const proof = (extra = {}) => ({
    runId: 12,
    attempt: 1,
    sha: 'a'.repeat(40),
    fingerprint,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    url: 'https://github.com/owner/project/actions/runs/12',
    ...extra,
  });
  const failed = browserJobs.at(-1);
  // The previous run failed only NVDA: every other job is reused.
  const reuse = Object.fromEntries(
    browserJobs
      .filter((job) => job !== failed)
      .map((job) => [`browser:${job.id}`, proof()]),
  );
  const plan = browserPlan(true, reuse);
  assert.deepEqual(JSON.parse(plan.browser_plan), [failed.name]);
  assert.equal(plan.browser_projects, '[]');
  assert.equal(plan.screen_readers, JSON.stringify([failed.id]));
  assert.deepEqual(browserPlan(false, {}), {
    browser_plan: '[]',
    chromium_projects: '[]',
    browser_projects: '[]',
    screen_readers: '[]',
  });
  const jobs = (overrides = {}) => {
    const state = fixture(true);
    Object.assign(state.scope.outputs, {
      reuse: JSON.stringify(reuse),
      fingerprints: JSON.stringify({ browser: fingerprint }),
      ...plan,
      ...overrides,
    });
    return state;
  };
  assert.equal(gatesPassed(jobs(), 'pull_request'), true);
  const allReused = {
    ...reuse,
    [`browser:${failed.id}`]: proof(),
  };
  const skippedAll = jobs({
    reuse: JSON.stringify(allReused),
    ...browserPlan(true, allReused),
  });
  skippedAll['browser-accessibility'].result = 'skipped';
  assert.equal(gatesPassed(skippedAll, 'pull_request'), true);
  // Known-invalid plans and proofs never pass.
  const without = { ...reuse };
  delete without['browser:chromium-light'];
  for (const [label, overrides, result] of [
    ['seven reused, nothing planned', { browser_plan: '[]' }, 'skipped'],
    ['one job neither reused nor planned', { reuse: JSON.stringify(without) }],
    [
      'overlap',
      {
        browser_plan: JSON.stringify([failed.name, browserJobs[0].name]),
      },
    ],
    [
      'unknown planned job',
      { browser_plan: JSON.stringify([failed.name, 'browser (unknown)']) },
    ],
    [
      'unknown reused job',
      {
        reuse: JSON.stringify({ ...reuse, 'browser:unknown': proof() }),
      },
    ],
    [
      'wrong fingerprint',
      {
        reuse: JSON.stringify({
          ...reuse,
          'browser:chromium-light': proof({ fingerprint: 'c'.repeat(64) }),
        }),
      },
    ],
    [
      'expired',
      {
        reuse: JSON.stringify({
          ...reuse,
          'browser:chromium-light': proof({
            expiresAt: new Date(Date.now() - 1).toISOString(),
          }),
        }),
      },
    ],
    ['planned work skipped', {}, 'skipped'],
    ['planned work failed', {}, 'failure'],
    ['invalid plan', { browser_plan: '{}' }],
    ['matrix drops a planned job', { screen_readers: '[]' }],
    [
      'matrix runs a job of the wrong kind',
      {
        browser_projects: JSON.stringify([failed.id]),
        screen_readers: '[]',
      },
    ],
    [
      'matrix runs an unplanned job',
      { chromium_projects: JSON.stringify([browserJobs[0].id]) },
    ],
  ]) {
    const state = jobs(overrides);
    if (result) state['browser-accessibility'].result = result;
    assert.equal(gatesPassed(state, 'pull_request'), false, label);
  }
  // Browser reuse is never accepted for a change that does not need it.
  const irrelevant = jobs();
  irrelevant.scope.outputs.browser = 'false';
  irrelevant['browser-accessibility'].result = 'skipped';
  assert.equal(gatesPassed(irrelevant, 'pull_request'), false);
});
