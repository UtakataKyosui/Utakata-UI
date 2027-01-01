import { readdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { horizontalOverflow } from './overflow.js';

// The published usage examples (packages/docs/examples/**/recipes), with real
// key presses in light and dark. Not covered here: real zoom, screen reader
// output and touch.
const directory = new URL(
  '../../packages/docs/examples/recipes/',
  import.meta.url,
);
const ids = readdirSync(directory).map((file) => file.replace(/\.tsx$/, ''));

const show = async (page: Page, name: string) => {
  await page.goto(`/?usage-recipe=${name}`);
  await expect(page.getByRole('main', { name })).toBeVisible();
};
const button = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true });

/**
 * Axe in the current state; incomplete results fail as well. While a modal or
 * list popup is open Base UI hides the rest of the page, which axe can only
 * report as "needs review", so those states check the open popup itself. The
 * decorative check mark is a single glyph whose contrast axe cannot compute.
 */
async function checkAxe(page: Page, name: string, popup?: string) {
  const builder = new AxeBuilder({ page });
  if (popup) builder.include(popup).exclude('.ui-select__item-indicator');
  const { violations, incomplete } = await builder.analyze();
  await test.info().attach(`${name.replace('/', '-')}-axe`, {
    body: JSON.stringify({ violations, incomplete }),
    contentType: 'application/json',
  });
  expect.soft(violations, name).toEqual([]);
  expect.soft(incomplete, name).toEqual([]);
}

/** Tabs from the start of the page until `target` has focus. */
async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 12; presses++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((node) => node === document.activeElement))
      return;
  }
  throw new Error(`Tab does not reach ${target}`);
}

async function expectFieldError(
  input: Locator,
  message: string,
  timeout = 5000,
) {
  await expect(input).toHaveAttribute('aria-invalid', 'true', { timeout });
  await expect(input).toHaveAccessibleDescription(new RegExp(message), {
    timeout,
  });
}

for (const id of ids)
  test(`${id}: ja and en pass axe and fit a 320px viewport`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      // Full Chromium asks for a favicon, which the fixture does not have.
      if (message.location().url.endsWith('/favicon.ico')) return;
      if (['error', 'warning'].includes(message.type()))
        errors.push(message.text());
    });
    for (const name of [`ja/${id}`, `en/${id}`]) {
      await page.setViewportSize({ width: 1280, height: 720 });
      await show(page, name);
      await checkAxe(page, name);
      await page.setViewportSize({ width: 320, height: 640 });
      expect.soft(await horizontalOverflow(page), name).toEqual([]);
    }
    expect(errors).toEqual([]);
  });

const fieldText = {
  ja: {
    label: 'メールアドレス',
    empty: 'メールアドレスを入力してください。',
    sent: '登録しました。',
  },
  en: {
    label: 'Email address',
    empty: 'Enter your email address.',
    sent: 'Subscribed.',
  },
};
for (const locale of ['ja', 'en'] as const)
  test(`field-validation-errors (${locale}): Enter shows a linked error and a fix can be sent`, async ({
    page,
  }) => {
    const t = fieldText[locale];
    await show(page, `${locale}/field-validation-errors`);
    const input = page.getByLabel(t.label);
    await tabTo(page, input);
    await page.keyboard.press('Enter');
    await expectFieldError(input, t.empty);
    await expect(input).toBeFocused();
    await checkAxe(page, `${locale}/field-validation-errors`);
    await page.keyboard.type('name@example.com');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText(t.sent);
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });

const confirmText = {
  ja: {
    trigger: 'report.pdf を削除',
    cancel: 'キャンセル',
    failed: 'ファイルを削除できませんでした。もう一度お試しください。',
    deleted: 'report.pdf を削除しました。',
  },
  en: {
    trigger: 'Delete report.pdf',
    cancel: 'Cancel',
    failed: 'The file could not be deleted. Try again.',
    deleted: 'report.pdf was deleted.',
  },
};
async function expectSafeCancel(
  page: Page,
  t: (typeof confirmText)['en'],
  key: 'Enter' | 'Escape',
  timeout = 5000,
) {
  const trigger = button(page, t.trigger);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(button(page, t.cancel)).toBeFocused({ timeout });
  await page.keyboard.press(key);
  await expect(page.getByRole('alertdialog')).toBeHidden({ timeout });
  await expect(trigger).toBeFocused({ timeout });
  await expect(page.getByRole('status')).toBeEmpty({ timeout });
}
for (const locale of ['ja', 'en'] as const)
  test(`confirm-before-delete (${locale}): keyboard cancel is safe, a failure can be retried once at a time`, async ({
    page,
  }) => {
    const t = confirmText[locale];
    await show(page, `${locale}/confirm-before-delete`);
    await expectSafeCancel(page, t, 'Enter');
    await expectSafeCancel(page, t, 'Escape');
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('alertdialog');
    await expect(button(page, t.cancel)).toBeFocused();
    await checkAxe(
      page,
      `${locale}/confirm-before-delete`,
      '[role="alertdialog"]',
    );
    await page.keyboard.press('Tab');
    // The mock fails only once, so a double run would delete here.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(dialog.getByRole('alert')).toHaveText(t.failed);
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('status')).toHaveText(t.deleted);
    await expect(button(page, t.trigger)).toBeFocused();
  });

test('known-invalid controls: a broken error reference and a cancel that deletes are detected', async ({
  page,
}) => {
  await show(page, 'en/field-validation-errors');
  const input = page.getByLabel('Email address');
  await input.press('Enter');
  await expectFieldError(input, fieldText.en.empty);
  await input.evaluate((node) => node.removeAttribute('aria-describedby'));
  await expect(
    expectFieldError(input, fieldText.en.empty, 500),
  ).rejects.toThrow(/toHaveAccessibleDescription/);

  await show(page, 'en/confirm-before-delete');
  await page.evaluate((deleted) => {
    document.addEventListener('click', (event) => {
      if ((event.target as Element).textContent !== 'Cancel') return;
      const status = document.querySelector('[role="status"]');
      if (status) status.textContent = deleted;
    });
  }, confirmText.en.deleted);
  await expect(
    expectSafeCancel(page, confirmText.en, 'Enter', 500),
  ).rejects.toThrow(/toBeEmpty/);
});

test('settings-form: goes to the first error, keeps input after a failure and saves on retry', async ({
  page,
}) => {
  await show(page, 'en/settings-form');
  const name = page.getByLabel('Display name (required)');
  const email = page.getByLabel('Email address (required)');
  const save = button(page, 'Save settings');
  await tabTo(page, save);
  await page.keyboard.press('Enter');
  await expectFieldError(name, 'Enter a display name.');
  await expectFieldError(email, 'Enter an address like');
  await expect(email).toHaveAccessibleDescription(/We send notifications here/);
  await expect(name).toBeFocused();
  await checkAxe(page, 'en/settings-form');

  await page.keyboard.type('Utakata');
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');
  await page.keyboard.press('Enter');
  await expect(email).toBeFocused();
  await page.keyboard.type('name@example.com');
  await tabTo(page, save);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText(/could not be saved/);
  await expect(name).toHaveValue('Utakata');
  await expect(save).toBeFocused();
  await checkAxe(page, 'en/settings-form');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Settings saved.');
});

test('dialog-form and dialog-focus-return: Escape returns to the trigger, a removed trigger hands focus on', async ({
  page,
}) => {
  await show(page, 'en/dialog-form');
  const change = button(page, 'Change display name');
  await tabTo(page, change);
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Change display name' });
  await expect(dialog.getByLabel('Display name')).toBeFocused();
  await checkAxe(page, 'en/dialog-form', '[role="dialog"]');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(change).toBeFocused();

  await show(page, 'en/dialog-focus-return');
  await tabTo(page, button(page, 'Set up notifications'));
  await page.keyboard.press('Enter');
  await button(page, 'Turn on').press('Enter');
  await expect(page.getByText(/^Notifications are on/)).toBeFocused();
});

test('unsaved-changes-dialog: Escape keeps the draft, discarding moves focus to the result', async ({
  page,
}) => {
  await show(page, 'en/unsaved-changes-dialog');
  const note = page.getByLabel('Note');
  const finish = button(page, 'Finish editing');
  await tabTo(page, note);
  await page.keyboard.type('Draft');
  await tabTo(page, finish);
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('alertdialog', { name: 'Save your changes?' });
  await expect(button(dialog, 'Keep editing')).toBeFocused();
  await checkAxe(page, 'en/unsaved-changes-dialog', '[role="alertdialog"]');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(finish).toBeFocused();
  await expect(note).toHaveValue('Draft');

  await page.keyboard.press('Enter');
  await expect(button(dialog, 'Keep editing')).toBeFocused();
  await button(dialog, 'Save and leave').press('Enter');
  await expect(page.getByText('Saved note: Draft')).toBeFocused();

  await button(page, 'Edit note').press('Enter');
  await note.fill('Changed');
  await finish.press('Enter');
  await button(dialog, 'Discard changes').press('Enter');
  await expect(page.getByText('Saved note: Draft')).toBeFocused();

  // Without changes nothing is asked.
  await button(page, 'Edit note').press('Enter');
  await finish.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Saved note: Draft')).toBeFocused();
});

test('menu-item-with-confirm: cancelling and deleting both return to the menu button', async ({
  page,
}) => {
  await show(page, 'en/menu-item-with-confirm');
  const trigger = button(page, 'Actions for report.pdf');
  const dialog = page.getByRole('alertdialog');
  const status = page.getByRole('status');
  async function choose() {
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('menuitem', { name: 'Duplicate' }),
    ).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(button(dialog, 'Cancel')).toBeFocused();
  }
  await tabTo(page, trigger);
  await choose();
  await checkAxe(page, 'en/menu-item-with-confirm', '[role="alertdialog"]');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(status).toBeEmpty();
  await choose();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('Old versions were deleted.');
  await expect(trigger).toBeFocused();
});

test('required-choice and select-all-items: keyboard selection, linked error and mixed state', async ({
  page,
}) => {
  await show(page, 'en/required-choice');
  const group = page.getByRole('radiogroup', {
    name: 'Delivery method (required)',
  });
  const next = button(page, 'Continue to payment');
  await tabTo(page, next);
  await page.keyboard.press('Enter');
  await expect(group).toHaveAccessibleDescription(/choose a delivery method/);
  await expect(group).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('radio').first()).toBeFocused();
  await checkAxe(page, 'en/required-choice');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: /^Express/ })).toBeChecked();
  await expect(group).not.toHaveAttribute('aria-invalid', 'true');
  await next.press('Enter');
  await expect(page.getByRole('status')).toHaveText(/Express/);

  await show(page, 'en/select-all-items');
  const all = page.getByRole('checkbox', { name: 'Select all' });
  await expect(all).toHaveAttribute('aria-checked', 'mixed');
  await tabTo(page, all);
  await page.keyboard.press('Space');
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(4);
  await page.keyboard.press('Space');
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
  await expect(button(page, 'Download selected files')).toBeDisabled();
});

test('switch-saves-immediately: a failed save restores the setting and says so', async ({
  page,
}) => {
  await show(page, 'en/switch-saves-immediately');
  const toggle = page.getByRole('switch', { name: 'Email notifications' });
  await expect(toggle).toHaveAccessibleDescription(/Saved as soon as/);
  await tabTo(page, toggle);
  await page.keyboard.press('Space');
  await expect(toggle).toBeChecked();
  await expect(page.getByRole('status')).toHaveText(/was not saved/);
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeFocused();
  await checkAxe(page, 'en/switch-saves-immediately');
  await page.keyboard.press('Space');
  await expect(toggle).toBeChecked();
  await expect(toggle).not.toHaveAttribute('aria-readonly', 'true');
  await expect(toggle).toBeChecked();
  await expect(page.getByRole('status')).toBeEmpty();
});

test('select-sort-order and compact-filter-bar: labelled controls apply the chosen values', async ({
  page,
}) => {
  await show(page, 'en/select-sort-order');
  const sort = page.getByRole('combobox', { name: 'Sort products' });
  const first = page
    .getByRole('list', { name: 'Products' })
    .locator('li')
    .first();
  await expect(first).toContainText('Chair');
  await tabTo(page, sort);
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('option', { name: 'Newest first' }),
  ).toBeFocused();
  await checkAxe(page, 'en/select-sort-order', '.ui-select__popup');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(sort).toBeFocused();
  await expect(sort).toHaveText(/By name/);
  await expect(first).toContainText('Bookshelf');

  await show(page, 'en/compact-filter-bar');
  await tabTo(page, page.getByLabel('Keyword'));
  await page.keyboard.type('invoice');
  await page.getByLabel('Status').selectOption('open');
  await button(page, 'Apply filter').press('Enter');
  await expect(page.getByRole('status')).toHaveText('Filter: invoice, open');
});

test('search-and-choose: typed text is not a choice, and an option is', async ({
  page,
}) => {
  await show(page, 'en/search-and-choose');
  const input = page.getByRole('combobox', { name: 'Delivery city' });
  const use = button(page, 'Use this city');
  await tabTo(page, input);
  await page.keyboard.type('zzz');
  await expect(
    page.getByText('No matching city. Try another name.'),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await use.press('Enter');
  await expectFieldError(input, 'Choose a city from the options.');
  await expect(input).toBeFocused();
  await input.fill('');
  await page.keyboard.type('kyo');
  await expect(page.getByRole('option', { name: 'Kyoto' })).toBeVisible();
  await checkAxe(page, 'en/search-and-choose', '.ui-combobox__popup');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('Kyoto');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  await use.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Delivering to Kyoto.');
});

test('undo-notification: undo works from the notification by keyboard and from the page', async ({
  page,
}) => {
  await show(page, 'en/undo-notification');
  const archive = button(page, 'Archive');
  const inbox = button(page, 'Move to inbox');
  await tabTo(page, archive);
  await page.keyboard.press('Enter');
  await expect(inbox).toBeFocused();
  // Base UI exposes the buttons once the notification region has focus (F6).
  const undo = button(page, 'Undo');
  await expect(page.getByText('Archived', { exact: true })).toBeVisible();
  await page.keyboard.press('F6');
  await expect(undo).toBeVisible();
  await checkAxe(page, 'en/undo-notification', '.ui-toast__content');
  await tabTo(page, undo);
  await page.keyboard.press('Enter');
  await expect(undo).toBeHidden();
  await expect(archive).toBeVisible();

  await archive.press('Enter');
  await expect(page.getByText('Archived', { exact: true })).toBeVisible();
  await page.keyboard.press('F6');
  await button(page, 'Close').press('Enter');
  await expect(undo).toBeHidden();
  await inbox.press('Enter');
  await expect(archive).toBeFocused();
});

test('loading-empty-error: a failure, no results and a list are told apart', async ({
  page,
}) => {
  await show(page, 'en/loading-empty-error');
  const load = button(page, 'Load reports');
  const status = page.getByRole('status');
  await tabTo(page, load);
  await page.keyboard.press('Enter');
  await expect(status.first()).toHaveText('Loading reports…');
  await expect(page.locator('[aria-busy="true"]')).toBeVisible();
  await expect(status.last()).toHaveText(/could not be loaded/);
  await expect(button(page, 'Try again')).toBeFocused();
  await checkAxe(page, 'en/loading-empty-error');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'No reports this month' }),
  ).toBeVisible();
  await expect(status.first()).toHaveText('0 report(s) found.');
  await checkAxe(page, 'en/loading-empty-error');
  await button(page, 'Include past reports').press('Enter');
  await expect(status.first()).toHaveText('2 report(s) found.');
  await expect(page.getByRole('listitem')).toHaveCount(2);
});
