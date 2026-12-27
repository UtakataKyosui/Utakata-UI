/// <reference types="vite/client" />
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { type ComponentType, useLayoutEffect, useRef, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import EnButtonBasic from '../../../docs/examples/en/recipes/button-basic.js';
import EnButtonDisabled from '../../../docs/examples/en/recipes/button-disabled-reason.js';
import EnButtonPending from '../../../docs/examples/en/recipes/button-pending.js';
import EnButtonVariants from '../../../docs/examples/en/recipes/button-variants-sizes.js';
import EnButtonTooltip from '../../../docs/examples/en/recipes/button-with-tooltip.js';
import EnConfirm from '../../../docs/examples/en/recipes/confirm-before-delete.js';
import EnDialogBasic from '../../../docs/examples/en/recipes/dialog-basic.js';
import EnDialogControlled from '../../../docs/examples/en/recipes/dialog-controlled.js';
import EnDialogFocus from '../../../docs/examples/en/recipes/dialog-focus-return.js';
import EnDialogForm from '../../../docs/examples/en/recipes/dialog-form.js';
import EnDialogLong from '../../../docs/examples/en/recipes/dialog-long-content.js';
import EnFieldReadOnly from '../../../docs/examples/en/recipes/field-disabled-readonly.js';
import EnFieldLabel from '../../../docs/examples/en/recipes/field-label-description.js';
import EnFieldRequired from '../../../docs/examples/en/recipes/field-required.js';
import EnField from '../../../docs/examples/en/recipes/field-validation-errors.js';
import EnSave from '../../../docs/examples/en/recipes/icon-only-save.js';
import JaButtonBasic from '../../../docs/examples/recipes/button-basic.js';
import JaButtonDisabled from '../../../docs/examples/recipes/button-disabled-reason.js';
import JaButtonPending from '../../../docs/examples/recipes/button-pending.js';
import JaButtonVariants from '../../../docs/examples/recipes/button-variants-sizes.js';
import JaButtonTooltip from '../../../docs/examples/recipes/button-with-tooltip.js';
import JaConfirm from '../../../docs/examples/recipes/confirm-before-delete.js';
import JaDialogBasic from '../../../docs/examples/recipes/dialog-basic.js';
import JaDialogControlled from '../../../docs/examples/recipes/dialog-controlled.js';
import JaDialogFocus from '../../../docs/examples/recipes/dialog-focus-return.js';
import JaDialogForm from '../../../docs/examples/recipes/dialog-form.js';
import JaDialogLong from '../../../docs/examples/recipes/dialog-long-content.js';
import JaFieldReadOnly from '../../../docs/examples/recipes/field-disabled-readonly.js';
import JaFieldLabel from '../../../docs/examples/recipes/field-label-description.js';
import JaFieldRequired from '../../../docs/examples/recipes/field-required.js';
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

  it('confirm before delete: repeated confirms and Escape while deleting do not run it twice', async () => {
    render(<t.Confirm />);
    fireEvent.click(screen.getByRole('button', { name: t.trigger }));
    const confirm = await screen.findByRole('button', { name: t.confirm });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    fireEvent.keyDown(confirm, { key: 'Escape' });
    // The mock fails only on its first attempt: a second run would delete.
    // The alert region exists before a failure, so wait for its message.
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(t.failed),
    );
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('status', { hidden: true })).toBeEmptyDOMElement();
  });

  it('confirm before delete: a failure keeps the dialog open and a retry can succeed', async () => {
    render(<t.Confirm />);
    fireEvent.click(screen.getByRole('button', { name: t.trigger }));
    const confirm = await screen.findByRole('button', { name: t.confirm });
    fireEvent.click(confirm);
    // The alert region exists before a failure, so wait for its message.
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(t.failed),
    );
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('status', { hidden: true })).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole('button', { name: t.confirm }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(t.deleted),
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});

// Button, Field/Input/Textarea and Dialog recipes.
const more = {
  ja: {
    Basic: JaButtonBasic,
    Variants: JaButtonVariants,
    Disabled: JaButtonDisabled,
    Pending: JaButtonPending,
    Tooltip: JaButtonTooltip,
    LabelDescription: JaFieldLabel,
    Required: JaFieldRequired,
    ReadOnly: JaFieldReadOnly,
    DialogBasic: JaDialogBasic,
    DialogControlled: JaDialogControlled,
    DialogForm: JaDialogForm,
    DialogLong: JaDialogLong,
    DialogFocus: JaDialogFocus,
    addToCart: 'カートに追加',
    cartCount: (count: number) => `カートの商品: ${count} 点`,
    addItem: '商品をカートに追加',
    checkout: '注文手続きへ進む',
    emptyReason: 'カートが空のため、注文手続きへ進めません。',
    checkoutStarted: '注文手続きを開始しました。',
    publish: '記事を公開',
    publishing: '公開中…',
    published: '記事を公開しました。',
    saveDraft: '下書きを保存',
    duplicate: '下書きを複製',
    duplicateTip: '現在の内容から新しい下書きを作ります',
    displayName: '表示名',
    displayNameHelp: 'コメント欄でほかの利用者に表示されます。',
    bio: '自己紹介',
    bioHelp: '200文字以内。改行できます。',
    fullName: '氏名（必須）',
    company: '会社名（任意）',
    fullNameMissing: '氏名を入力してください。',
    send: '送信する',
    sent: '送信しました。',
    memberId: '会員番号',
    invoiceNote: '請求書の備考',
    invoiceHelp: '請求書払いのプランでのみ入力できます。',
    shipping: '配送について',
    shippingDescription: 'ご注文から 3〜5 営業日でお届けします。',
    close: '閉じる',
    details: '工藤 蓮さんの詳細',
    memberTitle: '工藤 蓮さん',
    changeName: '表示名を変更',
    save: '保存',
    cancel: 'キャンセル',
    nameMissing: '表示名を入力してください。',
    current: (name: string) => `現在の表示名: ${name}`,
    initialName: 'うたかた',
    renamed: (name: string) => `表示名を「${name}」に変更しました。`,
    releaseNotes: '更新履歴を表示',
    releaseBody: '更新履歴の本文',
    setUp: '通知を設定する',
    turnOn: '受け取る',
    notSetUp: '通知はまだ設定されていません。',
    setUpDone: '通知を設定しました。毎週月曜日にまとめが届きます。',
  },
  en: {
    Basic: EnButtonBasic,
    Variants: EnButtonVariants,
    Disabled: EnButtonDisabled,
    Pending: EnButtonPending,
    Tooltip: EnButtonTooltip,
    LabelDescription: EnFieldLabel,
    Required: EnFieldRequired,
    ReadOnly: EnFieldReadOnly,
    DialogBasic: EnDialogBasic,
    DialogControlled: EnDialogControlled,
    DialogForm: EnDialogForm,
    DialogLong: EnDialogLong,
    DialogFocus: EnDialogFocus,
    addToCart: 'Add to cart',
    cartCount: (count: number) => `Items in cart: ${count}`,
    addItem: 'Add an item to the cart',
    checkout: 'Go to checkout',
    emptyReason: 'Your cart is empty, so you cannot check out yet.',
    checkoutStarted: 'Checkout started.',
    publish: 'Publish article',
    publishing: 'Publishing…',
    published: 'Article published.',
    saveDraft: 'Save draft',
    duplicate: 'Duplicate draft',
    duplicateTip: 'Creates a new draft from the current content',
    displayName: 'Display name',
    displayNameHelp: 'Shown to other people in comments.',
    bio: 'About you',
    bioHelp: 'Up to 200 characters. Line breaks are allowed.',
    fullName: 'Full name (required)',
    company: 'Company (optional)',
    fullNameMissing: 'Enter your full name.',
    send: 'Send',
    sent: 'Sent.',
    memberId: 'Member ID',
    invoiceNote: 'Invoice note',
    invoiceHelp: 'Available only on plans paid by invoice.',
    shipping: 'Shipping details',
    shippingDescription: 'Orders arrive in 3–5 business days.',
    close: 'Close',
    details: 'Details for Ren Kudo',
    memberTitle: 'Ren Kudo',
    changeName: 'Change display name',
    save: 'Save',
    cancel: 'Cancel',
    nameMissing: 'Enter a display name.',
    current: (name: string) => `Current display name: ${name}`,
    initialName: 'Utakata',
    renamed: (name: string) => `Display name changed to “${name}”.`,
    releaseNotes: 'Show release notes',
    releaseBody: 'Release notes list',
    setUp: 'Set up notifications',
    turnOn: 'Turn on',
    notSetUp: 'Notifications are not set up yet.',
    setUpDone: 'Notifications are on. A summary arrives every Monday.',
  },
};

const closed = () =>
  waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe.each(['ja', 'en'] as const)('button recipes (%s)', (locale) => {
  const t = more[locale];

  it('basic: a named native button that reports its result', async () => {
    const { container } = render(<t.Basic />);
    const button = screen.getByRole('button', { name: t.addToCart });
    expect(button).toHaveAttribute('type', 'button');
    expect(screen.getByRole('status')).toHaveTextContent(t.cartCount(0));
    fireEvent.click(button);
    expect(screen.getByRole('status')).toHaveTextContent(t.cartCount(1));
    expect((await audit(container)).violations).toEqual([]);
  });

  it('variants and sizes: every button keeps a visible-text name', async () => {
    const { container } = render(<t.Variants />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(9);
    for (const button of buttons)
      expect(button).toHaveAccessibleName(button.textContent ?? '');
    expect((await audit(container)).violations).toEqual([]);
  });

  it('disabled: stays focusable, explains why and enables when allowed', async () => {
    const { container } = render(<t.Disabled />);
    const checkout = screen.getByRole('button', { name: t.checkout });
    expect(checkout).toHaveAttribute('aria-disabled', 'true');
    expect(checkout).not.toHaveAttribute('tabindex', '-1');
    expect(checkout).toHaveAccessibleDescription(t.emptyReason);
    checkout.focus();
    expect(checkout).toHaveFocus();
    fireEvent.click(checkout);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect((await audit(container)).violations).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: t.addItem }));
    expect(checkout).not.toHaveAttribute('aria-disabled', 'true');
    expect(checkout).toHaveAccessibleDescription(t.cartCount(1));
    fireEvent.click(checkout);
    expect(screen.getByRole('status')).toHaveTextContent(t.checkoutStarted);
  });

  it('pending: keeps focus, hides the spinner and ignores repeated clicks', async () => {
    const { container } = render(<t.Pending />);
    const button = screen.getByRole('button', { name: t.publish });
    button.focus();
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAccessibleName(t.publishing);
    expect(button).toHaveFocus();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    fireEvent.click(button);
    expect((await audit(container)).violations).toEqual([]);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(t.published),
    );
    expect(button).toHaveAccessibleName(t.publish);
    expect(button).toHaveFocus();
  });

  it('tooltip: the icon button is named by aria-label and the tooltip adds a description', async () => {
    const { container } = render(<t.Tooltip />);
    expect(
      screen.getByRole('button', { name: t.saveDraft }),
    ).toBeInTheDocument();
    const duplicate = screen.getByRole('button', { name: t.duplicate });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    fireEvent.focus(duplicate);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent(t.duplicateTip);
    expect(duplicate).toHaveAccessibleName(t.duplicate);
    expect(duplicate).toHaveAccessibleDescription(t.duplicateTip);
    expect((await audit(container)).violations).toEqual([]);
  });
});

describe.each(['ja', 'en'] as const)('field recipes (%s)', (locale) => {
  const t = more[locale];

  it('label and description: both controls get a name and a description', async () => {
    const { container } = render(<t.LabelDescription />);
    expect(screen.getByLabelText(t.displayName)).toHaveAccessibleDescription(
      t.displayNameHelp,
    );
    const bio = screen.getByLabelText(t.bio);
    expect(bio.tagName).toBe('TEXTAREA');
    expect(bio).toHaveAccessibleDescription(t.bioHelp);
    expect((await audit(container)).violations).toEqual([]);
  });

  it('required: an empty submit shows the error on the required field only', async () => {
    const { container } = render(<t.Required />);
    const name = screen.getByLabelText(t.fullName);
    const company = screen.getByLabelText(t.company);
    expect(name).toBeRequired();
    expect(company).not.toBeRequired();
    fireEvent.click(screen.getByRole('button', { name: t.send }));
    expect(await screen.findByText(t.fullNameMissing)).toBeVisible();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription(
      expect.stringContaining(t.fullNameMissing),
    );
    expect(name).toHaveFocus();
    expect(company).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect((await audit(container)).violations).toEqual([]);

    fireEvent.change(name, { target: { value: 'Utakata' } });
    expect(screen.queryByText(t.fullNameMissing)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.send }));
    expect(screen.getByRole('status')).toHaveTextContent(t.sent);
  });

  it('disabled and read-only: read-only stays focusable, disabled explains why', async () => {
    const { container } = render(<t.ReadOnly />);
    const memberId = screen.getByLabelText(t.memberId);
    expect(memberId).toHaveAttribute('readonly');
    expect(memberId).toBeEnabled();
    memberId.focus();
    expect(memberId).toHaveFocus();
    const note = screen.getByLabelText(t.invoiceNote);
    expect(note).toBeDisabled();
    expect(note).toHaveAccessibleDescription(t.invoiceHelp);
    expect((await audit(container)).violations).toEqual([]);
  });
});

describe.each(['ja', 'en'] as const)('dialog recipes (%s)', (locale) => {
  const t = more[locale];

  it('basic: named and described; Close and Escape return focus to the trigger', async () => {
    render(<t.DialogBasic />);
    const trigger = screen.getByRole('button', { name: t.shipping });
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: t.shipping });
    expect(dialog).toHaveAccessibleDescription(t.shippingDescription);
    expect((await audit(dialog)).violations).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: t.close }));
    await closed();
    await waitFor(() => expect(trigger).toHaveFocus());

    fireEvent.click(trigger);
    await screen.findByRole('dialog');
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    });
    await closed();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('controlled: opens the selected item and returns focus to its button', async () => {
    render(<t.DialogControlled />);
    const details = screen.getByRole('button', { name: t.details });
    details.focus();
    fireEvent.click(details);
    expect(
      await screen.findByRole('dialog', { name: t.memberTitle }),
    ).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    });
    await closed();
    await waitFor(() => expect(details).toHaveFocus());
    // Escape went through onOpenChange, so the same button opens it again.
    fireEvent.click(details);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('form: errors keep the dialog open, saving closes it, cancelling discards input', async () => {
    render(<t.DialogForm />);
    const trigger = screen.getByRole('button', { name: t.changeName });
    fireEvent.click(trigger);
    const input = await screen.findByLabelText(t.displayName);
    await waitFor(() => expect(input).toHaveFocus());
    expect(input).toHaveValue(t.initialName);
    expect(screen.getByRole('button', { name: t.cancel })).toHaveAttribute(
      'type',
      'button',
    );

    fireEvent.change(input, { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.nameMissing)).toBeVisible();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveFocus();
    const dialog = screen.getByRole('dialog', { name: t.changeName });
    expect((await audit(dialog)).violations).toEqual([]);

    fireEvent.change(input, { target: { value: 'Sakura' } });
    fireEvent.click(screen.getByRole('button', { name: t.save }));
    await closed();
    expect(screen.getByRole('status')).toHaveTextContent(t.renamed('Sakura'));
    expect(screen.getByText(t.current('Sakura'))).toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());

    fireEvent.click(trigger);
    const reopened = await screen.findByLabelText(t.displayName);
    expect(reopened).toHaveValue('Sakura');
    fireEvent.change(reopened, { target: { value: 'Discarded' } });
    fireEvent.click(screen.getByRole('button', { name: t.cancel }));
    await closed();
    expect(screen.getByText(t.current('Sakura'))).toBeInTheDocument();
  });

  it('long content: focuses the named, keyboard-scrollable body', async () => {
    render(<t.DialogLong />);
    fireEvent.click(screen.getByRole('button', { name: t.releaseNotes }));
    const body = await screen.findByRole('region', { name: t.releaseBody });
    await waitFor(() => expect(body).toHaveFocus());
    expect(body).toHaveAttribute('tabindex', '0');
    expect((await audit(screen.getByRole('dialog'))).violations).toEqual([]);
  });

  it('focus return: cancel returns to the trigger; confirming moves focus to the result', async () => {
    render(<t.DialogFocus />);
    const trigger = screen.getByRole('button', { name: t.setUp });
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('button', { name: t.cancel }));
    await closed();
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(screen.getByText(t.notSetUp)).toBeInTheDocument();

    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('button', { name: t.turnOn }));
    await closed();
    expect(
      screen.queryByRole('button', { name: t.setUp }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(t.setUpDone)).toHaveFocus());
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

// Every published example, including ones without a dedicated test above.
// Flows with real keys run in tests/browser/usage-recipes.spec.ts.
type RecipeModules = Record<string, { default: ComponentType }>;
const published = {
  ja: import.meta.glob('../../../docs/examples/recipes/*.tsx', {
    eager: true,
  }) as RecipeModules,
  en: import.meta.glob('../../../docs/examples/en/recipes/*.tsx', {
    eager: true,
  }) as RecipeModules,
};
const byName = (modules: RecipeModules) =>
  new Map(
    Object.entries(modules).map(([path, module]) => [
      path.split('/').pop() ?? path,
      module.default,
    ]),
  );
// Element, role, type and state of everything rendered, without any wording.
const structure = (container: HTMLElement) =>
  [...container.querySelectorAll('*')].map((element) =>
    [
      element.tagName,
      ...['role', 'type', 'required', 'aria-invalid', 'aria-checked'].map(
        (name) => element.getAttribute(name),
      ),
    ].join(' '),
  );

describe('all published recipes', () => {
  const ja = byName(published.ja);
  const en = byName(published.en);

  it('exist in both locales', () => {
    expect(ja.size).toBeGreaterThan(0);
    expect([...en.keys()].sort()).toEqual([...ja.keys()].sort());
  });

  it.each([...ja.keys()])('%s: same structure in ja and en', async (name) => {
    const Ja = ja.get(name) as ComponentType;
    const En = en.get(name) as ComponentType;
    const first = render(<Ja />);
    const expected = structure(first.container);
    expect((await audit(first.container)).violations).toEqual([]);
    first.unmount();
    const second = render(<En />);
    expect(structure(second.container)).toEqual(expected);
    expect((await audit(second.container)).violations).toEqual([]);
  });
});
