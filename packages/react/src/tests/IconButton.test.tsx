import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IconButton, type IconButtonProps } from '../components/IconButton.js';
import {
  iconButtonManifest,
  iconButtonQualityRules,
} from '../metadata/components/IconButton.js';
import { iconButtonChecks } from './quality/IconButton.checks.js';
import { expectAutomatedQuality, settle } from './quality-helpers.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const icon = <svg viewBox="0 0 8 8" focusable="false" />;

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const named: IconButtonProps = { icon, label: 'Save draft' };
const styled: IconButtonProps = {
  icon,
  label: 'Remove',
  variant: 'destructive',
  size: 'lg',
  disabled: true,
};
// @ts-expect-error The accessible name `label` is required.
const noLabel: IconButtonProps = { icon };
// @ts-expect-error The `icon` is required.
const noIcon: IconButtonProps = { label: 'Save draft' };
// @ts-expect-error Children cannot replace the icon or the name.
const withChildren: IconButtonProps = { icon, label: 'Save', children: 'Save' };
const withAriaLabel: IconButtonProps = {
  icon,
  label: 'Save',
  // @ts-expect-error aria-label is set from `label`, not passed twice.
  'aria-label': 'x',
};
const withLabelledBy: IconButtonProps = {
  icon,
  label: 'a',
  // @ts-expect-error aria-labelledby would bypass the required `label`.
  'aria-labelledby': 'b',
};
// @ts-expect-error Only manifest variants are accepted.
const badVariant: IconButtonProps = { icon, label: 'a', variant: 'neon' };
const spreadProps = { icon };
// @ts-expect-error Spreads without `label` are still rejected.
const spreadNoLabel = <IconButton {...spreadProps} />;
void [
  named,
  styled,
  noLabel,
  noIcon,
  withChildren,
  withAriaLabel,
  withLabelledBy,
  badVariant,
  spreadNoLabel,
];

describe('IconButton', () => {
  it('passes its automated quality rules without diagnostics', async () => {
    await expectAutomatedQuality(iconButtonQualityRules, iconButtonChecks);
  });

  it('keeps the manifest props aligned with the public contract', () => {
    expect(Object.keys(iconButtonManifest.props)).toEqual(
      expect.arrayContaining(['icon', 'label', 'variant', 'size', 'disabled']),
    );
    expect(iconButtonManifest.variants).toContain('destructive');
  });

  it('warns in development when a dynamic label is blank', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<IconButton icon={icon} label="   " />);
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('IconButton'),
      ),
    ).toBe(true);
  });

  it('does not warn for a meaningful label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<IconButton icon={icon} label="Save draft" />);
    await settle();
    expect(warn).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeVisible();
  });
});
