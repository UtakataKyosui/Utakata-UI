import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
// @ts-expect-error The helper is a plain ESM script without declarations.
import { readJsonAtBase } from '../../../../scripts/base-revision.mjs';
// @ts-expect-error The inventory is a plain ESM script without declarations.
import * as api from '../../../../scripts/public-api-jsdoc.mjs';
import baselineJson from '../../../../scripts/public-api-jsdoc-baseline.json';
import initialBaseline from '../../../../scripts/public-api-jsdoc-initial.json';
import { Button } from '../components/Button.js';
import { componentManifest } from '../metadata/manifest.js';
// Track all public exports in Vitest's affected-test graph.
import '../index.js';
import '../components.js';
import '../hooks.js';

const repoRoot = resolve(import.meta.dirname, '../../../..');
const baselinePath = 'scripts/public-api-jsdoc-baseline.json';
type Baseline = { undocumented: string[] };
const baseline: Baseline = baselineJson;
const previousBaseline = (): Baseline =>
  readJsonAtBase(baselinePath) ?? initialBaseline;

function addedExceptions(current: Baseline, previous: Baseline) {
  const allowed = new Set(previous.undocumented);
  return current.undocumented.filter((name) => !allowed.has(name));
}

const key = (item: { kind: string; name: string }) =>
  `${item.kind}:${item.name}`;

describe('public API JSDoc', { timeout: 60_000 }, () => {
  const items = api.inventory();

  it('covers every public entry and lists a shared declaration once', () => {
    const find = (name: string) =>
      items.filter((item: { name: string }) => item.name === name);
    expect(find('Button')).toMatchObject([{ entries: ['.', './components'] }]);
    expect(find('useSidebar')).toMatchObject([{ entries: ['.', './hooks'] }]);
    for (const name of ['useAccessibilityRef', 'AccessibilityRefTarget'])
      expect(find(name), name).toMatchObject([
        { entries: ['./hooks'], documented: true },
      ]);
  });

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
    it('fails when a hook exported only from the hooks entry loses its comment', () => {
      const file = resolve(repoRoot, 'packages/react/src/hooks.ts');
      const text = readFileSync(file, 'utf8').replace(
        /\/\*\*(?:(?!\*\/)[\s\S])*\*\/\nexport function useAccessibilityRef/,
        'export function useAccessibilityRef',
      );
      expect(
        api
          .inventory(api.createPublicProgram(new Map([[file, text]])))
          .find((item: { name: string }) => item.name === 'useAccessibilityRef')
          .documented,
      ).toBe(false);
    });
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
