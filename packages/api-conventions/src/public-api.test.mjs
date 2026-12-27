import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createPublicProgram } from '../../../scripts/public-api-jsdoc.mjs';
// Also tracks all public exports in Vitest's affected-test graph.
import * as publicApi from '../../react/src/index.ts';
import { checkPublicApi } from './cli.mjs';
import {
  negativeWords,
  platformBooleans,
  standards,
  vocabulary,
} from './rules.mjs';

/** Re-exports of Lism CSS and Base UI, which the check leaves out. */
const upstreamComponents = [
  'Box',
  'Container',
  'DirectionProvider',
  'Flex',
  'Frame',
  'Grid',
  'Heading',
  'Stack',
  'Text',
];

/** Manifest entries whose parts are separate exports, not members. */
const separateParts = ['Kbd'];

const isContext = (value) =>
  Boolean(value?.Provider) && Boolean(value?.Consumer);
const isComponent = (value) =>
  !isContext(value) &&
  (typeof value === 'function' || typeof value?.$$typeof === 'symbol');

/** Names of the components in `values`, read at run time without types. */
function runtimeComponents(values, prefix = '', path = []) {
  return Object.keys(values)
    .filter((key) => /^[A-Z]/.test(key))
    .map((key) => ({ name: `${prefix}${key}`, value: values[key] }))
    .filter(({ value }) => Object(value) === value && !path.includes(value))
    .flatMap(({ name, value }) => [
      ...(isComponent(value) ? [name] : []),
      ...(isContext(value)
        ? []
        : runtimeComponents(value, `${name}.`, [...path, value])),
    ]);
}

/** Differences between the public components and the checked ones. */
function coverageGaps(actual, inspected) {
  const covered = [...inspected, ...upstreamComponents];
  return {
    unchecked: actual.filter((name) => !covered.includes(name)),
    unknown: covered.filter((name) => !actual.includes(name)),
  };
}

describe('public api conventions', { timeout: 60_000 }, () => {
  const result = checkPublicApi();

  it('reports no violation outside the baseline and exceptions', () => {
    expect(result.unlisted.map(({ message }) => message)).toEqual([]);
  });

  it('allows the baseline only to shrink', () => {
    expect(
      result.added,
      'fix the violation instead of adding it to baseline.json',
    ).toEqual([]);
  });

  it('keeps no resolved violation in the baseline', () => {
    expect(
      result.resolved,
      'remove these resolved entries from baseline.json',
    ).toEqual([]);
  });

  it('keeps only justified exceptions that are still needed', () => {
    expect(result.invalidExceptions).toEqual([]);
    expect(
      result.staleExceptions,
      'remove these unused exceptions from rules.mjs',
    ).toEqual([]);
  });

  describe('coverage', () => {
    const actual = runtimeComponents(publicApi);
    const complete = { unchecked: [], unknown: [] };

    it('checks exactly the components available at run time', () => {
      expect(coverageGaps(actual, result.components)).toEqual(complete);
    });

    it('fails when a component or part is not checked', () => {
      for (const dropped of ['Button', 'Alert.Root']) {
        const inspected = result.components.filter((name) => name !== dropped);
        expect(coverageGaps(actual, inspected)).toEqual({
          ...complete,
          unchecked: [dropped],
        });
      }
    });

    it('checks every component and part of the manifest', () => {
      const names = Object.entries(
        publicApi.componentManifest.components,
      ).flatMap(([name, { parts = [] }]) => {
        if (parts.length === 0) return [name];
        const prefix = separateParts.includes(name) ? '' : `${name}.`;
        return parts.map((part) => `${prefix}${part}`);
      });
      expect(names.length).toBeGreaterThan(0);
      expect(coverageGaps(names, result.components).unchecked).toEqual([]);
    });
  });

  it('detects a violation introduced in a component source', () => {
    const file = resolve(
      import.meta.dirname,
      '../../react/src/components/Button.tsx',
    );
    const source = readFileSync(file, 'utf8');
    const mutated = source.replace(
      'variant?: ButtonVariant;',
      '$& loading?: boolean;',
    );
    expect(mutated).not.toBe(source);
    const { unlisted } = checkPublicApi(
      createPublicProgram(new Map([[file, mutated]])),
    );
    expect(unlisted.map(({ key }) => key)).toContain(
      'Button.loading|boolean-name|missing-is',
    );
  });

  it('limits controlSize to Field.Control and both sizing props to their values', () => {
    const react = resolve(import.meta.dirname, '../../react/src');
    const mutate = (path, edits) => {
      const file = resolve(react, path);
      const source = readFileSync(file, 'utf8');
      return [
        file,
        edits.reduce((text, [from, to]) => {
          expect(text.split(from), from).toHaveLength(2);
          return text.replace(from, to);
        }, source),
      ];
    };
    const { unlisted } = checkPublicApi(
      createPublicProgram(
        new Map([
          mutate('metadata/manifest.ts', [
            ["controlSizes: ['sm',", "controlSizes: ['huge', 'sm',"],
            ["widths: ['hug',", "widths: ['full', 'hug',"],
          ]),
          mutate('components/Spinner.tsx', [
            ['label?: string;', "$& controlSize?: 'sm';"],
          ]),
        ]),
      ),
    );
    const keys = unlisted.map(({ key }) => key);
    expect(keys).toEqual(
      expect.arrayContaining([
        'Button.width|vocabulary/width|full',
        'Field.Control.controlSize|vocabulary/controlSize|huge',
        'Spinner.controlSize|alias|size',
      ]),
    );
    expect(keys).not.toContain('Field.Control.controlSize|alias|size');
  });
});

describe('README tables', () => {
  const lines = readFileSync(
    resolve(import.meta.dirname, '../README.md'),
    'utf8',
  ).split('\n');
  const code = (values) => values.map((value) => `\`${value}\``).join(' ');
  const rowsUnder = (heading) => {
    const start = lines.indexOf(heading);
    expect(start, heading).toBeGreaterThan(-1);
    const end = lines.findIndex(
      (line, index) => index > start && line.startsWith('## '),
    );
    return lines
      .slice(start, end)
      .filter((line) => line.startsWith('| `'))
      .map((line) =>
        line
          .split('|')
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );
  };

  it('lists the vocabulary and boolean names of rules.mjs', () => {
    const rows = rowsUnder('## 規則');
    expect(rows.filter(([rule]) => rule.startsWith('`vocabulary/'))).toEqual(
      Object.entries(vocabulary).map(([name, values]) => [
        `\`vocabulary/${name}\``,
        code(values),
      ]),
    );
    const text = lines.join('\n');
    expect(text).toContain(`${code(platformBooleans)} は、そのまま使います`);
    expect(text).toContain(`${code(negativeWords)} を付けた否定形`);
    expect(
      rows.slice(Object.keys(vocabulary).length).map(([rule]) => rule),
    ).toEqual([
      '`alias`',
      '`boolean-name`',
      '`error-message`',
      '`callback-name`',
      '`change-callback`',
    ]);
  });

  it('lists the aliases of rules.mjs', () => {
    expect(rowsUnder('## 標準の名前')).toEqual(
      Object.entries(standards).map(([standard, { aliases, example }]) => [
        code([standard]),
        expect.any(String),
        expect.any(String),
        code([example]),
        code(aliases),
      ]),
    );
  });
});
