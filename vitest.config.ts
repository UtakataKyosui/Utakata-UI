import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@utakata-ui/react/manifest': new URL(
        './packages/react/src/metadata/manifest.ts',
        import.meta.url,
      ).pathname,
      '@utakata-ui/react/hooks': new URL(
        './packages/react/src/hooks.ts',
        import.meta.url,
      ).pathname,
      // Docs examples import the public entry; test them against source.
      '@utakata-ui/react': new URL(
        './packages/react/src/index.ts',
        import.meta.url,
      ).pathname,
    },
  },
  test: {
    // Bound CPU/memory pressure on GitHub's two-core runners. Keep test
    // timeouts unchanged so slow or hung checks still fail.
    ...(process.env.CI ? { maxWorkers: 2 } : {}),
    environment: 'jsdom',
    setupFiles: ['./packages/react/src/tests/test-setup.ts'],
    include: [
      'packages/api-conventions/src/**/*.test.mjs',
      'packages/cli/src/**/*.test.ts',
      'packages/react/src/**/*.test.tsx',
      // Screen reader test helpers. Not *.test.ts: Playwright would run it.
      'tests/screen-reader/**/*.unit.ts',
    ],
  },
});
