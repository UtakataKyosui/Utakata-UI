import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
// @ts-expect-error The inventory is a plain ESM script without declarations.
import * as api from '../../../../scripts/public-api-jsdoc.mjs';
import baselineJson from '../../../../scripts/public-api-jsdoc-baseline.json';
import initialBaseline from '../../../../scripts/public-api-jsdoc-initial.json';
import { Button } from '../components/Button.js';
import { componentManifest } from '../metadata/manifest.js';
// Track all public exports in Vitest's affected-test graph.
import '../index.js';

const repoRoot = resolve(import.meta.dirname, '../../../..');
const baselinePath = 'scripts/public-api-jsdoc-baseline.json';
type Baseline = { undocumented: string[] };
const baseline: Baseline = baselineJson;
const git = (...args: string[]) =>
  execFileSync('git', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

function previousBaseline(): Baseline {
  let revision: string;
  if (process.env.GITHUB_EVENT_NAME === 'pull_request') {
    const eventPath = process.env.GITHUB_EVENT_PATH;
    if (!eventPath) throw new Error('Missing GitHub pull request event file');
    const event = JSON.parse(readFileSync(eventPath, 'utf8'));
    const sha = event.pull_request?.base?.sha;
    if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha))
      throw new Error('Missing GitHub pull request base commit');
    revision = sha;
  } else {
    try {
      revision = git('merge-base', 'HEAD', 'origin/main');
    } catch {
      return initialBaseline;
    }
  }
  // An empty tree listing means the gate has not landed on the base yet.
  if (!git('ls-tree', revision, '--', baselinePath)) return initialBaseline;
  return JSON.parse(git('show', `${revision}:${baselinePath}`)) as Baseline;
}

function addedExceptions(current: Baseline, previous: Baseline) {
  const allowed = new Set(previous.undocumented);
  return current.undocumented.filter((name) => !allowed.has(name));
}

const key = (item: { kind: string; name: string }) =>
  `${item.kind}:${item.name}`;

describe('public API JSDoc', { timeout: 60_000 }, () => {
  const items = api.inventory();

  it('allows the baseline only to shrink', () => {
    expect(
      addedExceptions(baseline, previousBaseline()),
      'document public exports instead of adding baseline exceptions',
    ).toEqual([]);
  });

  it('rejects new exceptions and exceptions removed from the base', () => {
    const removed = 'type:PreviouslyDocumentedProps';
    const introduced = 'value:NewUndocumentedExport';
    const prior = { undocumented: ['type:ExistingProps'] };
    expect(addedExceptions({ undocumented: [] }, prior)).toEqual([]);
    expect(
      addedExceptions(
        { undocumented: [...prior.undocumented, removed, introduced] },
        prior,
      ),
    ).toEqual([removed, introduced]);
  });

  it('documents every own public export that is not in the shrinking baseline', () => {
    const undocumented = items
      .filter((item: { documented: boolean }) => !item.documented)
      .map(key);
    expect(
      undocumented.filter(
        (name: string) => !baseline.undocumented.includes(name),
      ),
      'new or changed public exports need a /** ... */ summary',
    ).toEqual([]);
  });

  it('keeps the baseline honest: documented exports must be removed from it', () => {
    const undocumented = new Set(
      items
        .filter((item: { documented: boolean }) => !item.documented)
        .map(key),
    );
    expect(
      baseline.undocumented.filter((name) => !undocumented.has(name)),
      'remove these now-documented (or removed) exports from the baseline',
    ).toEqual([]);
  });

  it('documents Button, Dialog and Field, the reviewed representatives', () => {
    for (const name of ['Button', 'ButtonProps', 'Dialog', 'Field'])
      expect(
        items.find((item: { name: string }) => item.name === name)?.documented,
        name,
      ).toBe(true);
  });

  it('matches Button defaults documented in JSDoc to the manifest and runtime', () => {
    const program = api.createPublicProgram();
    for (const prop of ['size', 'variant'] as const) {
      const documented = api.propertyDocumentation(
        program,
        'ButtonProps',
        prop,
      );
      expect(documented.tags.defaultValue.replace(/['"]/g, '')).toBe(
        String(componentManifest.components.Button.props[prop].default),
      );
    }
    render(<Button>Save</Button>);
    const classes = screen.getByRole('button', { name: 'Save' }).className;
    expect(classes).toContain('ui-button--md');
    expect(classes).toContain('ui-button--solid');
  });

  describe('known-invalid sources are detected', () => {
    const button = resolve(
      repoRoot,
      'packages/react/src/components/Button.tsx',
    );
    const source = readFileSync(button, 'utf8');
    const check = (text: string) =>
      api
        .inventory(api.createPublicProgram(new Map([[button, text]])))
        .find((item: { name: string }) => item.name === 'Button').documented;

    it('passes the real source', () => expect(check(source)).toBe(true));
    it('fails when the comment is removed', () =>
      expect(
        check(
          source.replace(
            /\/\*\*(?:(?!\*\/)[\s\S])*\*\/\nexport const Button/,
            'export const Button',
          ),
        ),
      ).toBe(false));
    it('fails when the comment only repeats the name', () =>
      expect(
        check(
          source.replace(
            /\/\*\*(?:(?!\*\/)[\s\S])*\*\/\nexport const Button/,
            '/** Button */\nexport const Button',
          ),
        ),
      ).toBe(false));
  });
});
