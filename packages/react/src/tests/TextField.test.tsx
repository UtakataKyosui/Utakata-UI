import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TextField, type TextFieldProps } from '../components/TextField.js';
import { inputManifest } from '../metadata/components/Input.js';
import {
  textFieldManifest,
  textFieldQualityRules,
} from '../metadata/components/TextField.js';
import { textFieldChecks } from './quality/TextField.checks.js';
import { expectAutomatedQuality, settle } from './quality-helpers.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const labelled: TextFieldProps = { label: 'Email' };
const full: TextFieldProps = {
  label: 'Email',
  type: 'email',
  name: 'email',
  autoComplete: 'email',
  description: <>Used for receipts.</>,
  errorMessage: 'Enter an address.',
  required: true,
  size: 'lg',
  w: '100%',
};
const controlled: TextFieldProps = {
  label: 'Name',
  value: 'a',
  onValueChange: () => {},
};
const uncontrolled: TextFieldProps = { label: 'Name', defaultValue: 'a' };
// @ts-expect-error The visible label is required.
const noLabel: TextFieldProps = { name: 'email' };
// @ts-expect-error The label is a plain string, not JSX.
const jsxLabel: TextFieldProps = { label: <b>Email</b> };
// @ts-expect-error aria-label would compete with the visible label.
const ariaLabel: TextFieldProps = { label: 'Email', 'aria-label': 'x' };
const labelledBy: TextFieldProps = {
  label: 'Email',
  // @ts-expect-error aria-labelledby would replace the visible label.
  'aria-labelledby': 'x',
};
const describedBy: TextFieldProps = {
  label: 'Email',
  // @ts-expect-error The description and error are linked internally.
  'aria-describedby': 'x',
};
// @ts-expect-error The invalid state comes from `errorMessage`.
const ariaInvalid: TextFieldProps = { label: 'Email', 'aria-invalid': true };
// @ts-expect-error TextField renders no children.
const withChildren: TextFieldProps = { label: 'Email', children: 'x' };
// @ts-expect-error `render` would replace the native input.
const withRender: TextFieldProps = { label: 'Email', render: <textarea /> };
// @ts-expect-error Only single-line text types are accepted.
const numberType: TextFieldProps = { label: 'Age', type: 'number' };
// @ts-expect-error Choose controlled or uncontrolled, not both.
const both: TextFieldProps = { label: 'Name', value: 'a', defaultValue: 'b' };
const spreadNoLabel = { name: 'email' };
// @ts-expect-error Spreads without `label` are still rejected.
const spreadMissingLabel = <TextField {...spreadNoLabel} />;
const spreadAria = { label: 'Email', 'aria-label': 'x' };
// @ts-expect-error Spreads cannot add a competing name.
const spreadAriaLabel = <TextField {...spreadAria} />;
function Wrapper(props: TextFieldProps) {
  return <TextField {...props} />;
}
const wrapped = <Wrapper label="Email" defaultValue="a" />;
// @ts-expect-error Wrappers keep the value contract.
const wrappedBoth = <Wrapper label="Email" value="a" defaultValue="b" />;
void [
  labelled,
  full,
  controlled,
  uncontrolled,
  noLabel,
  jsxLabel,
  ariaLabel,
  labelledBy,
  describedBy,
  ariaInvalid,
  withChildren,
  withRender,
  numberType,
  both,
  spreadMissingLabel,
  spreadAriaLabel,
  wrapped,
  wrappedBoth,
];

describe('TextField', () => {
  it('passes its automated quality rules without diagnostics', async () => {
    await expectAutomatedQuality(textFieldQualityRules, textFieldChecks);
  });

  it('keeps the manifest aligned with the public contract and Input sizes', () => {
    expect(Object.keys(textFieldManifest.props)).toEqual(
      expect.arrayContaining([
        'label',
        'description',
        'errorMessage',
        'type',
        'value',
        'defaultValue',
        'required',
      ]),
    );
    expect([...textFieldManifest.sizes]).toEqual([...inputManifest.sizes]);
  });

  it('styles the field container and keeps the input classes', () => {
    const { container } = render(
      <TextField label="Email" className="signup" p="1rem" size="sm" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(
      'ui-field',
      'ui-text-field',
      'ui-text-field--sm',
      'signup',
      '-p',
    );
    expect(root.style.getPropertyValue('--p')).toBe('1rem');
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveClass(
      'ui-input',
      'ui-input--sm',
    );
  });

  it('warns in development when a dynamic label is blank', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<TextField label="   " />);
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('TextField'),
      ),
    ).toBe(true);
  });

  it('does not warn for a meaningful label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<TextField label="Email" description="Used for receipts." />);
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });
});
