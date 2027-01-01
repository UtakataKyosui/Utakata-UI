import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  TextareaField,
  type TextareaFieldProps,
} from '../components/TextareaField.js';
import { textareaManifest } from '../metadata/components/Textarea.js';
import {
  textareaFieldManifest,
  textareaFieldQualityRules,
} from '../metadata/components/TextareaField.js';
import { textareaFieldChecks } from './quality/TextareaField.checks.js';
import { expectAutomatedQuality, settle } from './quality-helpers.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const labelled: TextareaFieldProps = { label: 'Message' };
const full: TextareaFieldProps = {
  label: 'Message',
  name: 'message',
  rows: 5,
  maxLength: 500,
  description: <>Up to 500 characters.</>,
  errorMessage: 'Write at least 10 characters.',
  required: true,
  size: 'lg',
  w: '100%',
};
const controlled: TextareaFieldProps = {
  label: 'Name',
  value: 'a',
  onValueChange: () => {},
};
const uncontrolled: TextareaFieldProps = { label: 'Name', defaultValue: 'a' };
// @ts-expect-error The visible label is required.
const noLabel: TextareaFieldProps = { name: 'message' };
// @ts-expect-error The label is a plain string, not JSX.
const jsxLabel: TextareaFieldProps = { label: <b>Message</b> };
// @ts-expect-error aria-label would compete with the visible label.
const ariaLabel: TextareaFieldProps = { label: 'Message', 'aria-label': 'x' };
const labelledBy: TextareaFieldProps = {
  label: 'Message',
  // @ts-expect-error aria-labelledby would replace the visible label.
  'aria-labelledby': 'x',
};
const describedBy: TextareaFieldProps = {
  label: 'Message',
  // @ts-expect-error The description and error are linked internally.
  'aria-describedby': 'x',
};
const ariaInvalid: TextareaFieldProps = {
  label: 'Message',
  // @ts-expect-error The invalid state comes from `errorMessage`.
  'aria-invalid': true,
};
// @ts-expect-error TextareaField renders no children.
const withChildren: TextareaFieldProps = { label: 'Message', children: 'x' };
// @ts-expect-error `render` would replace the native textarea.
const withRender: TextareaFieldProps = { label: 'Message', render: <input /> };
// @ts-expect-error Choose controlled or uncontrolled, not both.
const both: TextareaFieldProps = {
  label: 'Name',
  value: 'a',
  defaultValue: 'b',
};
const spreadNoLabel = { name: 'message' };
// @ts-expect-error Spreads without `label` are still rejected.
const spreadMissingLabel = <TextareaField {...spreadNoLabel} />;
const spreadAria = { label: 'Message', 'aria-label': 'x' };
// @ts-expect-error Spreads cannot add a competing name.
const spreadAriaLabel = <TextareaField {...spreadAria} />;
function Wrapper(props: TextareaFieldProps) {
  return <TextareaField {...props} />;
}
const wrapped = <Wrapper label="Message" defaultValue="a" />;
// @ts-expect-error Wrappers keep the value contract.
const wrappedBoth = <Wrapper label="Message" value="a" defaultValue="b" />;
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
  both,
  spreadMissingLabel,
  spreadAriaLabel,
  wrapped,
  wrappedBoth,
];

describe('TextareaField', () => {
  it('passes its automated quality rules without diagnostics', async () => {
    await expectAutomatedQuality(
      textareaFieldQualityRules,
      textareaFieldChecks,
    );
  });

  it('keeps the manifest aligned with the public contract and Textarea sizes', () => {
    expect(Object.keys(textareaFieldManifest.props)).toEqual(
      expect.arrayContaining([
        'label',
        'description',
        'errorMessage',
        'rows',
        'value',
        'defaultValue',
        'maxLength',
        'required',
      ]),
    );
    expect([...textareaFieldManifest.sizes]).toEqual([
      ...textareaManifest.sizes,
    ]);
  });

  it('styles the field container and keeps the textarea classes', () => {
    const { container } = render(
      <TextareaField label="Message" className="contact" p="1rem" size="sm" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(
      'ui-field',
      'ui-textarea-field',
      'ui-textarea-field--sm',
      'contact',
      '-p',
    );
    expect(root.style.getPropertyValue('--p')).toBe('1rem');
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveClass(
      'ui-textarea',
      'ui-textarea--sm',
    );
  });

  it('warns in development when a dynamic label is blank', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<TextareaField label="   " />);
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('TextareaField'),
      ),
    ).toBe(true);
  });

  it('does not warn for a meaningful label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <TextareaField label="Message" description="Up to 500 characters." />,
    );
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });
});
