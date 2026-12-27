import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createPublicProgram } from '../../../scripts/public-api-jsdoc.mjs';
import { checkPublicApi } from './cli.mjs';
import { aliases, booleanPrefixes, vocabulary } from './rules.mjs';
// Track all public exports in Vitest's affected-test graph.
import '../../react/src/index.ts';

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

  it('detects a violation introduced in a component source', () => {
    const file = resolve(
      import.meta.dirname,
      '../../react/src/components/Button.tsx',
    );
    const source = readFileSync(file, 'utf8');
    const mutated = source.replace(
      'variant?: ButtonVariant;',
      '$& isLoading?: boolean;',
    );
    expect(mutated).not.toBe(source);
    const { unlisted } = checkPublicApi(
      createPublicProgram(new Map([[file, mutated]])),
    );
    expect(unlisted.map(({ key }) => key)).toContain(
      'Button.isLoading|boolean-name|is',
    );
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

  it('lists the vocabulary and boolean prefixes of rules.mjs', () => {
    const rows = rowsUnder('## 規則');
    expect(rows.filter(([rule]) => rule.startsWith('`vocabulary/'))).toEqual(
      Object.entries(vocabulary).map(([name, values]) => [
        `\`vocabulary/${name}\``,
        code(values),
      ]),
    );
    expect(rows.find(([rule]) => rule === '`boolean-name`')?.[1]).toContain(
      `${code(booleanPrefixes)} で始めない`,
    );
    expect(
      rows.slice(Object.keys(vocabulary).length).map(([rule]) => rule),
    ).toEqual([
      '`alias`',
      '`boolean-name`',
      '`callback-name`',
      '`change-callback`',
    ]);
  });

  it('lists the aliases of rules.mjs', () => {
    expect(rowsUnder('## 標準の名前')).toEqual(
      Object.entries(aliases).map(([standard, names]) => [
        code([standard]),
        code(names),
      ]),
    );
  });
});
