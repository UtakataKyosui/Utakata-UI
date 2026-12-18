import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { componentManifest } from '../../packages/react/src/metadata/manifest.js';
import {
  evaluateQuality,
  formatQualityReport,
} from '../../packages/react/src/metadata/quality.js';

const section = 'section[aria-label="ConfirmDialog states"]';
// Known-invalid controls shorten this so detecting a failure stays cheap.
let timeout = 5000;

test.beforeEach(() => {
  timeout = 5000;
});

function confirmDialog(page: Page) {
  const root = page.locator(section);
  return {
    before: root.getByRole('button', { name: 'Before confirm dialog' }),
    trigger: root.getByRole('button', { name: 'Remove member' }),
    dialog: page.getByRole('alertdialog', {
      name: 'Remove Avery from the team?',
    }),
    cancel: page.getByRole('button', { name: 'Keep member', exact: true }),
    confirm: page.getByRole('button', { name: 'Remove', exact: true }),
    pending: page.getByRole('button', { name: 'Removing…', exact: true }),
    alert: page.getByRole('alert').filter({ hasText: 'could not be removed' }),
    attempts: root.getByLabel('Confirm attempts'),
    removals: root.getByLabel('Removals'),
  };
}

async function open(page: Page) {
  const { before, trigger, dialog, cancel } = confirmDialog(page);
  await before.focus();
  await page.keyboard.press('Tab');
  await expect(trigger).toBeFocused({ timeout });
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible({ timeout });
  await expect(cancel).toBeFocused({ timeout });
}

const insideDialog = (page: Page) =>
  page.evaluate(
    () => document.activeElement?.closest('[role="alertdialog"]') !== null,
  );

async function verifyContainment(page: Page) {
  const { dialog, confirm } = confirmDialog(page);
  await open(page);
  await expect(dialog).toHaveAccessibleDescription(
    'Avery loses access to every team project.',
  );
  await page.keyboard.press('Tab');
  await expect(confirm).toBeFocused({ timeout });
  // Base UI's focus guards briefly hold focus before redirecting it, so the
  // focus must settle back inside the popup rather than be sampled instantly.
  for (const key of [
    'Tab',
    'Tab',
    'Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Shift+Tab',
  ]) {
    await page.keyboard.press(key);
    await expect
      .poll(() => insideDialog(page), { timeout, message: key })
      .toBe(true);
  }
}

async function verifyDismissal(page: Page) {
  const {
    dialog,
    trigger,
    cancel,
    confirm,
    pending,
    alert,
    attempts,
    removals,
  } = confirmDialog(page);
  await open(page);
  // A pointer press outside the popup does not close it.
  await page.mouse.click(2, 2);
  await expect(dialog).toBeVisible();
  // Chromium moves focus off Cancel when the backdrop is pressed, as in the
  // AlertDialog test, so focus Cancel again before activating it by keyboard.
  // Cancel closes without confirming and restores focus.
  await cancel.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0, { timeout });
  await expect(trigger).toBeFocused({ timeout });
  // Escape closes without confirming and restores focus.
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible({ timeout });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0, { timeout });
  await expect(trigger).toBeFocused({ timeout });
  await expect(attempts).toHaveText('0');
  // The first confirmation fails: repeated Enter runs it once, and the
  // dialog stays open with the message and focus on the confirm button.
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible({ timeout });
  await page.keyboard.press('Tab');
  await expect(confirm).toBeFocused({ timeout });
  await page.keyboard.press('Enter');
  await expect(pending).toBeFocused({ timeout });
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(alert).toHaveText('Avery could not be removed. Try again.', {
    timeout,
  });
  await expect(dialog).toBeVisible();
  await expect(confirm).toBeFocused({ timeout });
  await expect(attempts).toHaveText('1');
  // The retry succeeds, closes the dialog and returns focus to the trigger.
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0, { timeout });
  await expect(trigger).toBeFocused({ timeout });
  await expect(attempts).toHaveText('2');
  await expect(removals).toHaveText('1');
}

async function runRule(
  page: Page,
  browser: { version(): string },
  id: string,
  body: () => Promise<void>,
) {
  const rules = componentManifest.components.ConfirmDialog.qualityRules.filter(
    (rule) => rule.id === id && rule.verification === 'browser',
  );
  expect(rules).toHaveLength(1);
  const report = await evaluateQuality(rules, {
    [id]: async () => {
      await page.locator(section).scrollIntoViewIfNeeded();
      const axe = await new AxeBuilder({ page }).include(section).analyze();
      await test.info().attach(`${id}-axe`, {
        body: JSON.stringify(axe),
        contentType: 'application/json',
      });
      expect(axe.violations).toEqual([]);
      expect(axe.incomplete).toEqual([]);
      await body();
    },
  });
  await test.info().attach(`${id}-evidence`, {
    body: JSON.stringify({
      browser: browser.version(),
      platform: process.platform,
      project: test.info().project.name,
      report,
    }),
    contentType: 'application/json',
  });
  expect(report.automatedPassed, formatQualityReport(report.results)).toBe(
    true,
  );
}

test('[confirm-dialog.initial-focus-containment] real Tab keeps focus inside and starts on Cancel', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  await runRule(page, browser, 'confirm-dialog.initial-focus-containment', () =>
    verifyContainment(page),
  );
});

test('[confirm-dialog.dismissal-focus-return] Cancel and Escape never confirm; failure stays open, success returns focus', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  await runRule(page, browser, 'confirm-dialog.dismissal-focus-return', () =>
    verifyDismissal(page),
  );
});

test('ConfirmDialog detector rejects an Escape that confirms', async ({
  page,
}) => {
  await page.goto('/');
  timeout = 1000;
  // Turn Escape inside the popup into a press of the confirming button.
  await page.evaluate(() => {
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        const confirm = [
          ...document.querySelectorAll<HTMLButtonElement>(
            '[role="alertdialog"] button',
          ),
        ].find((button) => button.textContent === 'Remove');
        confirm?.click();
      },
      true,
    );
  });
  await expect(verifyDismissal(page)).rejects.toThrow();
});
