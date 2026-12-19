import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../components/Button.js';
import {
  TitledDialog,
  type TitledDialogProps,
} from '../components/TitledDialog.js';
import {
  titledDialogManifest,
  titledDialogQualityRules,
} from '../metadata/components/TitledDialog.js';
import {
  checkControlledTitledDialog,
  titledDialogChecks,
} from './quality/TitledDialog.checks.js';
import { expectAutomatedQuality, settle } from './quality-helpers.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const trigger = <Button>Open</Button>;
const body = <p>Body</p>;

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const uncontrolled: TitledDialogProps = {
  trigger,
  title: 'Settings',
  closeLabel: 'Close',
  children: body,
};
const controlled: TitledDialogProps = {
  open: true,
  onOpenChange: () => {},
  title: 'Settings',
  description: 'Update your preferences.',
  closeLabel: 'Close',
  actions: <Button>Save</Button>,
  children: body,
};
// @ts-expect-error The `title` that names the dialog is required.
const noTitle: TitledDialogProps = {
  trigger,
  closeLabel: 'Close',
  children: body,
};
const nodeTitle: TitledDialogProps = {
  trigger,
  // @ts-expect-error The title must be a string.
  title: <b>x</b>,
  closeLabel: 'Close',
  children: body,
};
// @ts-expect-error The close button text is required.
const noClose: TitledDialogProps = { trigger, title: 't', children: body };
// @ts-expect-error The body is required.
const noBody: TitledDialogProps = { trigger, title: 't', closeLabel: 'Close' };
// @ts-expect-error A trigger or controlled open state is required.
const noTrigger: TitledDialogProps = {
  title: 't',
  closeLabel: 'Close',
  children: body,
};
// @ts-expect-error Controlled open needs onOpenChange.
const openOnly: TitledDialogProps = {
  open: true,
  title: 't',
  closeLabel: 'Close',
  children: body,
};
// @ts-expect-error defaultOpen belongs to the uncontrolled form.
const mixedOpen: TitledDialogProps = {
  open: true,
  defaultOpen: true,
  onOpenChange: () => {},
  title: 't',
  closeLabel: 'Close',
  children: body,
};
const ariaLabel: TitledDialogProps = {
  ...uncontrolled,
  // @ts-expect-error The title names the dialog; aria-label is rejected.
  'aria-label': 'x',
};
const describedBy: TitledDialogProps = {
  ...uncontrolled,
  // @ts-expect-error The description is generated from `description`.
  'aria-describedby': 'x',
};
const role: TitledDialogProps = {
  ...uncontrolled,
  // @ts-expect-error The dialog role is fixed.
  role: 'alertdialog',
};
const spreadProps = { trigger, closeLabel: 'Close', children: body };
// @ts-expect-error Spreads without `title` are still rejected.
const spreadNoTitle = <TitledDialog {...spreadProps} />;
void [
  uncontrolled,
  controlled,
  noTitle,
  nodeTitle,
  noClose,
  noBody,
  noTrigger,
  openOnly,
  mixedOpen,
  ariaLabel,
  describedBy,
  role,
  spreadNoTitle,
];

describe('TitledDialog', () => {
  it('passes its automated quality rules without diagnostics', async () => {
    await expectAutomatedQuality(titledDialogQualityRules, titledDialogChecks);
  });

  it('keeps the manifest props aligned with the public contract', () => {
    expect(Object.keys(titledDialogManifest.props)).toEqual(
      expect.arrayContaining([
        'title',
        'description',
        'children',
        'closeLabel',
        'actions',
        'trigger',
        'open',
        'onOpenChange',
      ]),
    );
  });

  it('honors controlled open, initialFocus and finalFocus', async () => {
    await checkControlledTitledDialog();
  });

  it('renders no description element when description is omitted', async () => {
    render(
      <TitledDialog
        defaultOpen
        trigger={trigger}
        title="Settings"
        closeLabel="Close"
      >
        {body}
      </TitledDialog>,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Settings' });
    expect(dialog).not.toHaveAttribute('aria-describedby');
    expect(dialog.querySelector('.ui-dialog__description')).toBe(null);
  });

  it('warns in development when a dynamic title is blank', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <TitledDialog defaultOpen trigger={trigger} title="  " closeLabel="Close">
        {body}
      </TitledDialog>,
    );
    await screen.findByRole('dialog');
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('Dialog.Popup'),
      ),
    ).toBe(true);
  });
});
