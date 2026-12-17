import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { type ComponentType, useLayoutEffect, useRef, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import EnConfirm from '../../../docs/examples/en/recipes/confirm-before-delete.js';
import EnField from '../../../docs/examples/en/recipes/field-validation-errors.js';
import EnSave from '../../../docs/examples/en/recipes/icon-only-save.js';
import JaConfirm from '../../../docs/examples/recipes/confirm-before-delete.js';
import JaField from '../../../docs/examples/recipes/field-validation-errors.js';
import JaSave from '../../../docs/examples/recipes/icon-only-save.js';
import { audit } from './audit.js';

afterEach(cleanup);

// These render the published examples in jsdom. Synthetic events are not
// browser keyboard behavior; real-browser checks are tracked separately.
const text = {
  ja: {
    Save: JaSave,
    Field: JaField,
    Confirm: JaConfirm,
    save: '保存',
    saving: '保存中…',
    saved: '保存しました。',
    email: 'メールアドレス',
    empty: 'メールアドレスを入力してください。',
    format: 'name@example.com の形式で入力してください。',
    subscribe: '登録する',
    registered: '登録しました。',
    trigger: 'report.pdf を削除',
    cancel: 'キャンセル',
    confirm: '削除する',
    failed: 'ファイルを削除できませんでした。もう一度お試しください。',
    deleted: 'report.pdf を削除しました。',
  },
  en: {
    Save: EnSave,
    Field: EnField,
    Confirm: EnConfirm,
    save: 'Save',
    saving: 'Saving…',
    saved: 'Saved.',
    email: 'Email address',
    empty: 'Enter your email address.',
    format: 'Enter an email address like name@example.com.',
    subscribe: 'Subscribe',
    registered: 'Subscribed.',
    trigger: 'Delete report.pdf',
    cancel: 'Cancel',
    confirm: 'Delete',
    failed: 'The file could not be deleted. Try again.',
    deleted: 'report.pdf was deleted.',
  },
} as const;

async function expectCancelKeepsTheFile(
  Confirm: ComponentType,
  t: (typeof text)['en'] | (typeof text)['ja'],
) {
  render(<Confirm />);
  const trigger = screen.getByRole('button', { name: t.trigger });
  fireEvent.click(trigger);
  const cancel = await screen.findByRole('button', { name: t.cancel });
  await waitFor(() => expect(cancel).toHaveFocus());
  fireEvent.click(cancel);
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
  );
  expect(
    screen.getByRole('status'),
    `Cancelling must leave the deletion status empty (${t.deleted})`,
  ).toBeEmptyDOMElement();
  await waitFor(() => expect(trigger).toHaveFocus());
}

describe.each(['ja', 'en'] as const)('usage recipes (%s)', (locale) => {
  const t = text[locale];

  it('icon-only save: names the icon button and blocks double saves', async () => {
    const { container } = render(<t.Save />);
    const buttons = screen.getAllByRole('button', { name: t.save });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0] as HTMLElement);
    expect(buttons[0]).toBeDisabled();
    expect(buttons[1]).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(t.saving);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(t.saved),
    );
    expect((await audit(container)).violations).toEqual([]);
  });

  it('field errors: label, description and error are associated; focus returns to the input', async () => {
    const { container } = render(<t.Field />);
    const input = screen.getByLabelText(t.email);
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    fireEvent.click(screen.getByRole('button', { name: t.subscribe }));
    expect(await screen.findByText(t.empty)).toBeVisible();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(expect.stringContaining(t.empty));
    expect(input).toHaveFocus();
    expect((await audit(container)).violations).toEqual([]);

    fireEvent.change(input, { target: { value: 'not-an-address' } });
    expect(screen.queryByText(t.empty)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.subscribe }));
    expect(await screen.findByText(t.format)).toBeVisible();

    fireEvent.change(input, { target: { value: 'name@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: t.subscribe }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(t.registered),
    );
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('confirm before delete: cancelling never deletes and focus returns to the trigger', async () => {
    await expectCancelKeepsTheFile(t.Confirm, t);
  });

  it('confirm before delete: a failure keeps the dialog open and a retry can succeed', async () => {
    render(<t.Confirm />);
    fireEvent.click(screen.getByRole('button', { name: t.trigger }));
    const confirm = await screen.findByRole('button', { name: t.confirm });
    fireEvent.click(confirm);
    expect(await screen.findByRole('alert')).toHaveTextContent(t.failed);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('status', { hidden: true })).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole('button', { name: t.confirm }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(t.deleted),
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});

// A deliberately wrong dialog: Cancel performs the deletion.
function BrokenConfirm() {
  const [open, setOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (open) cancel.current?.focus();
    else if (deleted) trigger.current?.focus();
  }, [open, deleted]);

  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen(true)}>
        {text.en.trigger}
      </button>
      {open ? (
        <div role="alertdialog" aria-label="Delete">
          <button
            ref={cancel}
            type="button"
            onClick={() => {
              setDeleted(true);
              setOpen(false);
            }}
          >
            {text.en.cancel}
          </button>
        </div>
      ) : null}
      <p role="status">{deleted ? text.en.deleted : ''}</p>
    </>
  );
}

describe('known-invalid control', () => {
  it('the cancel check fails for a dialog whose Cancel deletes the file', async () => {
    await expect(
      expectCancelKeepsTheFile(BrokenConfirm, text.en),
    ).rejects.toThrow('Cancelling must leave the deletion status empty');
    expect(screen.getByRole('status')).toHaveTextContent(text.en.deleted);
  });
});
