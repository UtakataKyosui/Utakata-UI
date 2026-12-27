import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error The inspector is a plain ESM script without declarations.
import { inspectPublicProps } from '../../../../packages/api-conventions/src/inspect.mjs';
// @ts-expect-error The program helper is a plain ESM script without declarations.
import { createPublicProgram } from '../../../../scripts/public-api-jsdoc.mjs';
import {
  coverage,
  validateCoverage,
  validatePublicProps,
} from '../../../../tests/browser/coverage.js';
import { componentManifest } from '../metadata/manifest.js';
// Track all public components in Vitest's affected-test graph.
import '../index.js';

describe('public browser coverage registration', () => {
  const components = componentManifest.components;
  it('registers the current public components, axes and state checks', () => {
    expect(() => validateCoverage(components)).not.toThrow();
  });
  it('rejects a new public value until its fixture and coverage are reviewed', () => {
    expect(() =>
      validateCoverage({
        ...components,
        Button: {
          ...components.Button,
          variants: [...components.Button.variants, 'new'],
        },
      }),
    ).toThrow(/axes/);
    expect(() =>
      validateCoverage({ ...components, Future: components.Button }),
    ).toThrow(/component/);
  });
  it('rejects missing states, stale registrations and unknown checks', () => {
    expect(() =>
      validateCoverage(components, {
        ...coverage,
        Button: {
          ...coverage.Button,
          states: { enabled: 'baseline.rendered-axe' },
        },
      }),
    ).toThrow(/state definitions/);
    expect(() =>
      validateCoverage(components, {
        ...coverage,
        Button: { ...coverage.Button, states: {} },
      }),
    ).toThrow(/states/);
    expect(() =>
      validateCoverage(components, {
        ...coverage,
        Button: {
          ...coverage.Button,
          states: { ...coverage.Button.states, enabled: 'invented.check' },
        },
      }),
    ).toThrow(/Unknown/);
  });
});

describe('public prop values', { timeout: 60_000 }, () => {
  const ownRoot = resolve(import.meta.dirname, '..');
  const inspect = (overrides?: Map<string, string>) =>
    inspectPublicProps({
      program: createPublicProgram(overrides),
      entry: resolve(ownRoot, 'index.ts'),
      ownRoot,
    });
  const components = inspect();
  /** The public components after one edit to a component source. */
  const inspectEdited = (name: string, from: string, to: string) => {
    const file = resolve(ownRoot, `components/${name}.tsx`);
    const source = readFileSync(file, 'utf8');
    const edited = source.replace(from, to);
    expect(edited).not.toBe(source);
    return inspect(new Map([[file, edited]]));
  };

  it('registers every enumerated value that the public types accept', () => {
    expect(() => validatePublicProps(components)).not.toThrow();
  });

  it('rejects a value added only to a public type', () => {
    expect(() =>
      validatePublicProps(
        inspectEdited(
          'ConfirmDialog',
          "variant?: 'solid' | 'destructive';",
          "variant?: 'solid' | 'destructive' | 'ghost';",
        ),
      ),
    ).toThrow(/ConfirmDialog: variant/);
  });

  it('rejects a new enumerated prop, also on a part whose axis is measured elsewhere', () => {
    expect(() =>
      validatePublicProps(
        inspectEdited(
          'ScrollArea',
          "scrollbar?: 'auto' | 'hidden';",
          "$& density?: 'compact' | 'comfortable';",
        ),
      ),
    ).toThrow(/ScrollArea: density/);
    // The axis measures one part, so either part now lacks a registration.
    const { 'Feedback.variant': _, ...props } = coverage.Alert.props;
    expect(() =>
      validatePublicProps(components, {
        ...coverage,
        Alert: { ...coverage.Alert, props },
      }),
    ).toThrow(/Alert: \w+\.variant/);
  });

  it('rejects stale registrations, unreasoned exclusions and unknown checks', () => {
    const withProps = (props: Record<string, Record<string, string>>) => ({
      ...coverage,
      Button: { ...coverage.Button, props },
    });
    expect(() =>
      validatePublicProps(
        components,
        withProps({ tone: { calm: 'coverage.public-props' } }),
      ),
    ).toThrow(/Stale public prop registration: Button: tone/);
    expect(() =>
      validatePublicProps(components, withProps({ size: { excluded: ' ' } })),
    ).toThrow(/reason/);
    expect(() =>
      validateCoverage(
        componentManifest.components,
        withProps({ size: { sm: 'invented.check' } }),
      ),
    ).toThrow(/Unknown/);
  });
});
