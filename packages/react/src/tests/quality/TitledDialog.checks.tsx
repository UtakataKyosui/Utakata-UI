import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useRef, useState } from 'react';
import { expect } from 'vitest';
import { Button } from '../../components/Button.js';
import { TitledDialog } from '../../components/TitledDialog.js';
import type { QualityCheck } from '../../metadata/quality.js';
import { audit } from '../audit.js';

function renderTitledDialog() {
  render(
    <>
      <p>Outside content</p>
      <TitledDialog
        trigger={<Button variant="outline">Edit profile</Button>}
        title="Edit profile"
        description="Changes are visible to your team."
        closeLabel="Cancel"
        actions={<Button>Save</Button>}
      >
        <label>
          Display name
          <input defaultValue="utakata" />
        </label>
      </TitledDialog>
    </>,
  );
  return screen.getByRole('button', { name: 'Edit profile' });
}

async function openDialog(trigger: HTMLElement) {
  trigger.focus();
  fireEvent.click(trigger);
  return screen.findByRole('dialog', { name: 'Edit profile' });
}

async function expectClosedWithFocusOn(element: HTMLElement) {
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await waitFor(() => expect(element).toHaveFocus());
}

function ControlledDialog() {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Rename</Button>
      <p ref={result} tabIndex={-1}>
        {open ? 'open' : 'closed'}
      </p>
      <TitledDialog
        open={open}
        onOpenChange={setOpen}
        title="Rename file"
        closeLabel="Close"
        initialFocus={field}
        finalFocus={result}
      >
        <label>
          File name
          <input ref={field} defaultValue="report.pdf" />
        </label>
      </TitledDialog>
    </>
  );
}

export const titledDialogChecks: Record<string, QualityCheck> = {
  'titled-dialog.semantics': async () => {
    const trigger = renderTitledDialog();
    const dialog = await openDialog(trigger);
    expect(dialog).toHaveAccessibleName('Edit profile');
    expect(dialog).toHaveAccessibleDescription(
      'Changes are visible to your team.',
    );
    expect(dialog).toHaveClass('ui-titled-dialog');
    expect(screen.getByRole('heading', { name: 'Edit profile' })).toBeVisible();
    const actions = Array.from(
      dialog.querySelectorAll('.ui-titled-dialog__actions button'),
    ).map((button) => button.textContent);
    expect(actions).toEqual(['Cancel', 'Save']);
    expect(screen.getByRole('textbox', { name: 'Display name' })).toBeVisible();
    expect((await audit(document.body)).violations).toEqual([]);
  },
  'titled-dialog.dismissal': async () => {
    const trigger = renderTitledDialog();
    await openDialog(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await expectClosedWithFocusOn(trigger);
    await openDialog(trigger);
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    });
    await expectClosedWithFocusOn(trigger);
  },
};

/** Controlled open state, initialFocus and finalFocus (used by the unit test). */
export async function checkControlledTitledDialog() {
  render(<ControlledDialog />);
  fireEvent.click(screen.getByRole('button', { name: 'Rename' }));
  await screen.findByRole('dialog', { name: 'Rename file' });
  const field = screen.getByRole('textbox', { name: 'File name' });
  await waitFor(() => expect(field).toHaveFocus());
  expect(screen.getByText('open')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await expectClosedWithFocusOn(screen.getByText('closed'));
}
