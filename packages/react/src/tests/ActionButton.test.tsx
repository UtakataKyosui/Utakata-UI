import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ActionButton,
  type ActionButtonProps,
} from '../components/ActionButton.js';
import {
  actionButtonManifest,
  actionButtonQualityRules,
} from '../metadata/components/ActionButton.js';
import { actionButtonChecks } from './quality/ActionButton.checks.js';
import { expectAutomatedQuality, settle } from './quality-helpers.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const icon = <svg viewBox="0 0 8 8" focusable="false" />;

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const named: ActionButtonProps = { label: 'Save draft' };
const styled: ActionButtonProps = {
  label: 'Remove',
  startIcon: icon,
  endIcon: icon,
  variant: 'destructive',
  size: 'lg',
  disabled: true,
  'aria-describedby': 'reason',
};
// @ts-expect-error The visible `label` is required.
const noLabel: ActionButtonProps = { startIcon: icon };
// @ts-expect-error The label must be a string.
const nodeLabel: ActionButtonProps = { label: <b>Save</b> };
// @ts-expect-error Children cannot replace the label.
const withChildren: ActionButtonProps = { label: 'Save', children: 'Save' };
const withAriaLabel: ActionButtonProps = {
  label: 'Save',
  // @ts-expect-error The visible label is the name; aria-label is rejected.
  'aria-label': 'x',
};
const withLabelledBy: ActionButtonProps = {
  label: 'Save',
  // @ts-expect-error aria-labelledby would replace the visible label.
  'aria-labelledby': 'x',
};
// @ts-expect-error isIconOnly belongs to Button and IconButton.
const withIconOnly: ActionButtonProps = { label: 'Save', isIconOnly: true };
// @ts-expect-error Square targets are for icon-only buttons.
const withSquare: ActionButtonProps = { label: 'Save', isSquare: true };
// @ts-expect-error Only manifest variants are accepted.
const badVariant: ActionButtonProps = { label: 'a', variant: 'neon' };
const spreadProps = { startIcon: icon };
// @ts-expect-error Spreads without `label` are still rejected.
const spreadNoLabel = <ActionButton {...spreadProps} />;
void [
  named,
  styled,
  noLabel,
  nodeLabel,
  withChildren,
  withAriaLabel,
  withLabelledBy,
  withIconOnly,
  withSquare,
  badVariant,
  spreadNoLabel,
];

describe('ActionButton', () => {
  it('passes its automated quality rules without diagnostics', async () => {
    await expectAutomatedQuality(actionButtonQualityRules, actionButtonChecks);
  });

  it('keeps the manifest props aligned with the public contract', () => {
    expect(Object.keys(actionButtonManifest.props)).toEqual(
      expect.arrayContaining([
        'label',
        'startIcon',
        'endIcon',
        'variant',
        'size',
        'disabled',
      ]),
    );
    expect(actionButtonManifest.variants).toContain('destructive');
  });

  it('warns in development when a dynamic label is blank', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ActionButton label="   " startIcon={icon} />);
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('ActionButton'),
      ),
    ).toBe(true);
  });

  it('does not warn for a meaningful label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ActionButton label="Save draft" startIcon={icon} />);
    await settle();
    expect(warn).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeVisible();
  });
});
