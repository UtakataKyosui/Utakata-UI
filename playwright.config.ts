import { availableParallelism } from 'node:os';
import { defineConfig } from '@playwright/test';
import { componentManifest } from './packages/react/src/metadata/manifest.js';
import {
  type QualityRule,
  qualityRules,
} from './packages/react/src/metadata/quality.js';
import {
  coverage,
  requiredStateRuleIds,
  validateCoverage,
} from './tests/browser/coverage.js';

const browserRuleIds: string[] = Object.values(
  componentManifest.components,
).flatMap((component) =>
  component.qualityRules
    .filter((rule) => String(rule.verification) === 'browser')
    .map((rule) => rule.id),
);
browserRuleIds.push(
  ...qualityRules.shared
    .filter((rule) => rule.verification === 'browser')
    .map((rule) => rule.id),
);
validateCoverage(componentManifest.components);
browserRuleIds.push('coverage.public-configurations');
browserRuleIds.push(
  ...requiredStateRuleIds.filter((id) => !browserRuleIds.includes(id)),
);
browserRuleIds.push(
  'baseline.rendered-axe',
  'baseline.keyboard-focus',
  'baseline.forced-colors',
);
const manualRules: QualityRule[] = Object.values(
  componentManifest.components,
).flatMap((component) =>
  component.qualityRules.filter((rule) => rule.verification === 'manual'),
);
manualRules.push(
  ...qualityRules.shared.filter((rule) => rule.verification === 'manual'),
);

const isChromiumMatrixJob =
  process.env.CI && process.env.CI_BROWSER_PROJECT?.startsWith('chromium-');

const excluded = new Set<string>(
  isChromiumMatrixJob && process.env.CI_BROWSER_PROJECT
    ? Object.keys(
        JSON.parse(process.env.CI_SUITE_REUSE || '{}')[
          process.env.CI_BROWSER_PROJECT
        ] ?? {},
      )
    : [],
);

// A shard only records its tests. The merged report checks every required rule.
const shard = process.env.CI_BROWSER_SHARD;

export default defineConfig({
  testDir: './tests/browser',
  testIgnore: [
    '**/cross-browser.spec.ts',
    ...Array.from(excluded, (name) => `**/${name}.spec.ts`),
  ],
  forbidOnly: true,
  retries: 0,
  // Cap workers to limit contention with Chromium and the fixture server.
  ...(process.env.CI
    ? { workers: isChromiumMatrixJob ? Math.min(3, availableParallelism()) : 2 }
    : {}),
  // About 315 Chromium tests ran 6.0 minutes on GitHub-hosted runners, so the
  // earlier 360 s limit left tests unrun. 480 s still fits the 540 s job budget.
  globalTimeout: process.env.CI ? 480_000 : 540_000,
  reporter: shard
    ? [['list'], ['blob']]
    : [
        ['list'],
        ['html', { open: 'never' }],
        ...(isChromiumMatrixJob && process.env.PLAYWRIGHT_JSON_OUTPUT_FILE
          ? [['json'] as const]
          : []),
        [
          './scripts/required-browser-checks.mjs',
          {
            requiredIds: browserRuleIds.filter(
              (id) => !excluded.has(id.split('.')[0] ?? ''),
            ),
            projects: process.env.CI_BROWSER_PROJECT
              ? [process.env.CI_BROWSER_PROJECT]
              : undefined,
            manualRules,
            coverage,
          },
        ],
      ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium-light',
      use: { browserName: 'chromium', colorScheme: 'light' },
    },
    {
      name: 'chromium-dark',
      use: { browserName: 'chromium', colorScheme: 'dark' },
    },
  ],
  webServer: {
    // Serve a fixed production bundle: dev dependency optimization can reload
    // the first page after navigation, invalidating keyboard/focus evidence.
    command:
      'pnpm exec vite build --config tests/browser/vite.config.ts && pnpm exec vite preview --config tests/browser/vite.config.ts',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
});
