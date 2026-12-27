import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error The helper is a plain ESM script without declarations.
import { readJsonAtBase } from '../../../../scripts/base-revision.mjs';

describe('base revision reader', () => {
  let directory: string;
  const head = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: import.meta.dirname,
    encoding: 'utf8',
  }).trim();
  const pullRequest = (sha: unknown) => {
    const eventPath = join(directory, 'event.json');
    writeFileSync(
      eventPath,
      JSON.stringify({ pull_request: { base: { sha } } }),
    );
    vi.stubEnv('GITHUB_EVENT_NAME', 'pull_request');
    vi.stubEnv('GITHUB_EVENT_PATH', eventPath);
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'base-revision-'));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true });
  });

  it('reads JSON at the pull request base and reports an absent file', () => {
    pullRequest(head);
    expect(readJsonAtBase('package.json').name).toBe('utakata-ui');
    expect(readJsonAtBase('scripts/no-such-baseline.json')).toBeUndefined();
  });

  it('rejects a pull request without a usable event or base commit', () => {
    for (const sha of [undefined, 'main', head.slice(0, 7)]) {
      pullRequest(sha);
      expect(() => readJsonAtBase('package.json')).toThrow(
        'Missing GitHub pull request base commit',
      );
    }
    vi.stubEnv('GITHUB_EVENT_PATH', '');
    expect(() => readJsonAtBase('package.json')).toThrow(
      'Missing GitHub pull request event file',
    );
  });

  it('has no base when a local checkout has no merge base', () => {
    vi.stubEnv('GITHUB_EVENT_NAME', '');
    vi.stubEnv('GIT_DIR', directory);
    expect(readJsonAtBase('package.json')).toBeUndefined();
  });
});
