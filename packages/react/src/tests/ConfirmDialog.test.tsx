import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../components/Button.js';
import {
  ConfirmDialog,
  type ConfirmDialogProps,
} from '../components/ConfirmDialog.js';
import {
  confirmDialogManifest,
  confirmDialogQualityRules,
} from '../metadata/components/ConfirmDialog.js';
import {
  confirmDialogChecks,
  expectClosedWithFocusOn,
  openConfirmDialog,
  renderConfirmDialog,
} from './quality/ConfirmDialog.checks.js';
import { expectAutomatedQuality, settle } from './quality-helpers.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const trigger = <Button>Delete</Button>;
const text = {
  title: 'Delete file?',
  description: 'This cannot be undone.',
  confirmLabel: 'Delete',
  cancelLabel: 'Cancel',
  confirmErrorMessage: 'Could not delete.',
  onConfirm: () => {},
};

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const uncontrolled: ConfirmDialogProps = { ...text, trigger };
const controlled: ConfirmDialogProps = {
  ...text,
  open: true,
  onOpenChange: () => {},
};
const controlledWithTrigger: ConfirmDialogProps = {
  ...text,
  trigger,
  open: false,
  onOpenChange: () => {},
  variant: 'destructive',
  pendingLabel: 'Deleting…',
  confirmErrorMessage: (error) => String(error),
};
const { title: _title, ...noTitleText } = text;
// @ts-expect-error The dialog name `title` is required.
const noTitle: ConfirmDialogProps = { ...noTitleText, trigger };
const { description: _description, ...noDescriptionText } = text;
// @ts-expect-error The consequence `description` is required.
const noDescription: ConfirmDialogProps = { ...noDescriptionText, trigger };
const { confirmLabel: _confirm, ...noConfirmText } = text;
// @ts-expect-error The confirming button text is required.
const noConfirmLabel: ConfirmDialogProps = { ...noConfirmText, trigger };
const { cancelLabel: _cancel, ...noCancelText } = text;
// @ts-expect-error The cancel button text is required.
const noCancelLabel: ConfirmDialogProps = { ...noCancelText, trigger };
const { onConfirm: _onConfirm, ...noHandlerText } = text;
// @ts-expect-error The confirming handler is required.
const noOnConfirm: ConfirmDialogProps = { ...noHandlerText, trigger };
const { confirmErrorMessage: _error, ...noErrorText } = text;
// @ts-expect-error A failure message is required.
const noErrorMessage: ConfirmDialogProps = { ...noErrorText, trigger };
// @ts-expect-error Without a trigger the dialog must be controlled.
const noWayToOpen: ConfirmDialogProps = { ...text };
// @ts-expect-error A controlled dialog needs onOpenChange.
const openWithoutChange: ConfirmDialogProps = { ...text, open: true };
// @ts-expect-error defaultOpen applies only to an uncontrolled dialog.
const controlledDefault: ConfirmDialogProps = {
  ...text,
  open: true,
  onOpenChange: () => {},
  defaultOpen: true,
};
// @ts-expect-error Children cannot replace the generated structure.
const withChildren: ConfirmDialogProps = { ...text, trigger, children: 'x' };
const withAriaLabel: ConfirmDialogProps = {
  ...text,
  trigger,
  // @ts-expect-error The name comes from `title`.
  'aria-label': 'x',
};
const withLabelledBy: ConfirmDialogProps = {
  ...text,
  trigger,
  // @ts-expect-error The name comes from `title`.
  'aria-labelledby': 'x',
};
const withDescribedBy: ConfirmDialogProps = {
  ...text,
  trigger,
  // @ts-expect-error The description comes from `description`.
  'aria-describedby': 'x',
};
const withNodeTitle: ConfirmDialogProps = {
  ...text,
  trigger,
  // @ts-expect-error `title` is a string, so it cannot be empty JSX.
  title: <></>,
};
// @ts-expect-error Only solid and destructive confirm styles are accepted.
const badVariant: ConfirmDialogProps = { ...text, trigger, variant: 'ghost' };
const spreadWithoutTitle = { ...noTitleText, trigger };
// @ts-expect-error Spreads without `title` are still rejected.
const spreadNoTitle = <ConfirmDialog {...spreadWithoutTitle} />;
void [
  uncontrolled,
  controlled,
  controlledWithTrigger,
  noTitle,
  noDescription,
  noConfirmLabel,
  noCancelLabel,
  noOnConfirm,
  noErrorMessage,
  noWayToOpen,
  openWithoutChange,
  controlledDefault,
  withChildren,
  withAriaLabel,
  withLabelledBy,
  withDescribedBy,
  withNodeTitle,
  badVariant,
  spreadNoTitle,
];

function ControlledConfirm({ changes }: { changes: boolean[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Remove member</Button>
      <ConfirmDialog
        {...text}
        open={open}
        onOpenChange={(next) => {
          changes.push(next);
          setOpen(next);
        }}
      />
    </>
  );
}

function SwappingOwner({
  first,
  second,
  confirmation,
}: {
  first: (open: boolean) => void;
  second: (open: boolean) => void;
  confirmation: Promise<void>;
}) {
  const [open, setOpen] = useState(true);
  const [swapped, setSwapped] = useState(false);
  const handler = swapped ? second : first;
  return (
    <>
      <Button onClick={() => setSwapped(true)}>Swap handler</Button>
      <ConfirmDialog
        {...text}
        open={open}
        onOpenChange={(next) => {
          handler(next);
          setOpen(next);
        }}
        onConfirm={() => confirmation}
      />
    </>
  );
}

describe('ConfirmDialog', () => {
  it('passes its automated quality rules without diagnostics', async () => {
    await expectAutomatedQuality(
      confirmDialogQualityRules,
      confirmDialogChecks,
    );
  });

  it('keeps the manifest props aligned with the public contract', () => {
    expect(Object.keys(confirmDialogManifest.props)).toEqual(
      expect.arrayContaining([
        'title',
        'description',
        'confirmLabel',
        'cancelLabel',
        'onConfirm',
        'confirmErrorMessage',
        'trigger',
        'open',
        'onOpenChange',
        'variant',
      ]),
    );
  });

  it('closes after a synchronous confirmation', async () => {
    const onConfirm = vi.fn();
    const trigger = renderConfirmDialog(onConfirm);
    await openConfirmDialog(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await expectClosedWithFocusOn(trigger);
  });

  it('keeps the dialog open when onConfirm throws synchronously', async () => {
    const trigger = renderConfirmDialog(() => {
      throw new Error('denied');
    });
    await openConfirmDialog(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not delete: Error: denied',
    );
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('clears an earlier error when the dialog opens again', async () => {
    const trigger = renderConfirmDialog(() => Promise.reject('offline'));
    const { cancel } = await openConfirmDialog(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('offline');
    fireEvent.click(cancel);
    await expectClosedWithFocusOn(trigger);
    await openConfirmDialog(trigger);
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it('asks a controlled owner to close and waits for it', async () => {
    const changes: boolean[] = [];
    render(<ControlledConfirm changes={changes} />);
    const opener = screen.getByRole('button', { name: 'Remove member' });
    opener.focus();
    fireEvent.click(opener);
    await screen.findByRole('alertdialog', { name: 'Delete file?' });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await expectClosedWithFocusOn(opener);
    expect(changes).toEqual([false]);
  });

  it('closes through the latest onOpenChange after a pending confirmation', async () => {
    let finish: () => void = () => {};
    const confirmation = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const first = vi.fn();
    const second = vi.fn();
    render(
      <SwappingOwner
        first={first}
        second={second}
        confirmation={confirmation}
      />,
    );
    await screen.findByRole('alertdialog', { name: 'Delete file?' });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    // The owner re-renders with a new handler while the work is pending.
    act(() => {
      screen
        .getByRole('button', { name: 'Swap handler', hidden: true })
        .click();
    });
    await act(async () => {
      finish();
      await confirmation;
    });
    expect(second).toHaveBeenCalledWith(false);
    expect(first).not.toHaveBeenCalled();
  });

  it('warns in development when a dynamic title is blank', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <ConfirmDialog {...text} title="   " trigger={trigger} defaultOpen />,
    );
    await screen.findByRole('alertdialog');
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('AlertDialog.Popup'),
      ),
    ).toBe(true);
  });
});
