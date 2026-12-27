import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { expect } from 'vitest';
import { Button } from '../../components/Button.js';
import {
  ConfirmDialog,
  type ConfirmDialogProps,
} from '../../components/ConfirmDialog.js';
import type { QualityCheck } from '../../metadata/quality.js';
import { audit } from '../audit.js';

/** A Promise the check settles by hand, to observe the pending state. */
function deferred() {
  let resolve: () => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

export function renderConfirmDialog(
  onConfirm: ConfirmDialogProps['onConfirm'],
) {
  render(
    <>
      <p>Outside content</p>
      <ConfirmDialog
        trigger={<Button variant="outline">Delete file</Button>}
        title="Delete file?"
        description="This cannot be undone."
        cancelLabel="Cancel"
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        confirmErrorMessage={(error) => `Could not delete: ${String(error)}`}
        variant="destructive"
        onConfirm={onConfirm}
      />
    </>,
  );
  return screen.getByRole('button', { name: 'Delete file' });
}

export async function openConfirmDialog(trigger: HTMLElement) {
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = await screen.findByRole('alertdialog', {
    name: 'Delete file?',
  });
  const cancel = screen.getByRole('button', { name: 'Cancel' });
  await waitFor(() => expect(cancel).toHaveFocus());
  return { dialog, cancel };
}

export async function expectClosedWithFocusOn(trigger: HTMLElement) {
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
  );
  await waitFor(() => expect(trigger).toHaveFocus());
}

const pressEscape = () =>
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: 'Escape',
  });

export const confirmDialogChecks: Record<string, QualityCheck> = {
  'confirm-dialog.semantics': async () => {
    const trigger = renderConfirmDialog(() => {});
    const { dialog } = await openConfirmDialog(trigger);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(dialog).toHaveAccessibleName('Delete file?');
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
    const confirm = screen.getByRole('button', { name: 'Delete' });
    expect(confirm).toHaveClass('ui-button--destructive');
    // The empty alert region is present before any failure, so a later
    // message is a change inside an existing live region.
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    expect((await audit(document.body)).violations).toEqual([]);
  },
  'confirm-dialog.cancel-never-confirms': async () => {
    let confirmations = 0;
    const trigger = renderConfirmDialog(() => {
      confirmations++;
    });
    const { cancel } = await openConfirmDialog(trigger);
    fireEvent.click(cancel);
    await expectClosedWithFocusOn(trigger);
    await openConfirmDialog(trigger);
    pressEscape();
    await expectClosedWithFocusOn(trigger);
    expect(confirmations).toBe(0);
  },
  'confirm-dialog.async-confirmation': async () => {
    const attempts: ReturnType<typeof deferred>[] = [];
    const trigger = renderConfirmDialog(() => {
      const attempt = deferred();
      attempts.push(attempt);
      return attempt.promise;
    });
    await openConfirmDialog(trigger);
    const confirm = screen.getByRole('button', { name: 'Delete' });
    confirm.focus();
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(attempts).toHaveLength(1);
    // Pending: focus stays on the aria-disabled confirming button.
    const busy = await screen.findByRole('button', { name: 'Deleting…' });
    expect(busy).toBe(confirm);
    expect(busy).toHaveAttribute('aria-disabled', 'true');
    expect(busy).toHaveFocus();
    fireEvent.click(busy);
    expect(attempts).toHaveLength(1);
    // Cancel and Escape cannot close while the work runs.
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    pressEscape();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    // A rejection keeps the dialog open and announces the message.
    await act(async () => attempts[0]?.reject('offline'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not delete: offline',
    );
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    const retry = screen.getByRole('button', { name: 'Delete' });
    expect(retry).not.toHaveAttribute('aria-disabled', 'true');
    expect(retry).toHaveFocus();

    // Retrying clears the message; a resolution closes and returns focus.
    fireEvent.click(retry);
    expect(attempts).toHaveLength(2);
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    await act(async () => attempts[1]?.resolve());
    await expectClosedWithFocusOn(trigger);
  },
};
