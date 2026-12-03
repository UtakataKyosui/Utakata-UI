import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
// @ts-expect-error The inventory is a plain ESM script without declarations.
import * as api from '../../../../scripts/public-api-jsdoc.mjs';
import { Button } from '../components/Button.js';
import { componentManifest } from '../metadata/manifest.js';

const repoRoot = resolve(import.meta.dirname, '../../../..');
const baseline = JSON.parse(
  readFileSync(
    join(repoRoot, 'scripts/public-api-jsdoc-baseline.json'),
    'utf8',
  ),
) as { undocumented: string[] };
const key = (item: { kind: string; name: string }) =>
  `${item.kind}:${item.name}`;

describe('public API JSDoc', { timeout: 60_000 }, () => {
  const items = api.inventory();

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
