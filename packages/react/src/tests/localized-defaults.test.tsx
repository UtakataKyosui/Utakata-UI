import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Breadcrumb } from '../components/Breadcrumb.js';
import { Pagination } from '../components/Pagination.js';
import { Spinner } from '../components/Spinner.js';
import { componentManifest } from '../metadata/manifest.js';

afterEach(cleanup);

const componentsDirectory = resolve(import.meta.dirname, '../components');
// A string literal outside comments that contains Japanese text.
const japaneseLiteral =
  /(['"`])[^'"`\n]*[\u3040-\u30ff\u4e00-\u9fff][^'"`\n]*\1/;

function componentsWithJapaneseDefaults() {
  return readdirSync(componentsDirectory)
    .filter((file) => file.endsWith('.tsx'))
    .filter((file) =>
      readFileSync(resolve(componentsDirectory, file), 'utf8')
        .split('\n')
        .some((line) => {
          const code = line.trim();
          return (
            !code.startsWith('*') &&
            !code.startsWith('/*') &&
            !code.startsWith('//') &&
            japaneseLiteral.test(code)
          );
        }),
    )
    .map((file) => file.replace(/\.tsx$/, ''));
}

describe('Japanese default labels (#311)', () => {
  it('finds every component that ships Japanese default text', () => {
    expect(componentsWithJapaneseDefaults().sort()).toEqual([
      'Breadcrumb',
      'Calendar',
      'DatePicker',
      'Pagination',
      'Sidebar',
      'Spinner',
    ]);
  });

  it.each(componentsWithJapaneseDefaults())(
    '%s tells consumers to pass its labels in the page language',
    (name) => {
      const components: Record<string, { avoid?: readonly string[] }> =
        componentManifest.components;
      const avoid = components[name]?.avoid ?? [];
      expect(
        avoid.some((entry) => /another language/.test(entry)),
        `${name} manifest avoid list`,
      ).toBe(true);
    },
  );

  it('replaces each Japanese default with the label the page passes', () => {
    render(
      <>
        <Breadcrumb.Root aria-label="Breadcrumb">
          <Breadcrumb.List />
        </Breadcrumb.Root>
        <Pagination.Root aria-label="Pages">
          <Pagination.List>
            <Pagination.Item>
              <Pagination.Previous disabled>Previous</Pagination.Previous>
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Ellipsis label="More pages" />
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Next href="#2">Next</Pagination.Next>
            </Pagination.Item>
          </Pagination.List>
        </Pagination.Root>
        <Spinner label="Loading" />
      </>,
    );
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Loading');
    const text = document.body.textContent ?? '';
    for (const japanese of [
      'パンくずリスト',
      'ページ送り',
      '前のページ',
      '次のページ',
      '省略されたページ',
      '読み込み中',
    ])
      expect(text).not.toContain(japanese);
    expect(text).toContain('More pages');
  });
});
