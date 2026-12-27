import { expect } from '@playwright/test';
import {
  enterWebContent,
  pressAndCapture,
  recordAndStop,
  tabToControl,
  test,
} from './reader.js';

// The browser matrix covers every visual variant. Reader output needs only
// the named field and modal; traversing 21 unrelated buttons adds minutes of
// spoken usage hints on VoiceOver before reaching either target.
test.use({ fixturePath: '/?reader' });

test.beforeEach(async ({ page, screenReader }) => {
  const heading = page.getByRole('heading', {
    name: 'Layout contract / 表示検証',
    exact: true,
  });
  await enterWebContent(page, screenReader, heading, 'Layout contract');
});

test.afterEach(recordAndStop);

test('[assistive.control-name] reader navigation announces the email control name and role', async ({
  page,
  screenReader,
}) => {
  const input = page.getByLabel('Contact email / 連絡先', { exact: true });
  await expect(input).toBeVisible();
  const spoken = await tabToControl(screenReader, input);
  expect(spoken).toContain('Contact email');
  expect(spoken).toMatch(/edit|text.*field/i);
});

test('[assistive.dialog-output] opening and closing the dialog announces context and returns focus', async ({
  page,
  screenReader,
}) => {
  const trigger = page.getByRole('button', {
    name: 'Review / 確認',
    exact: true,
  });
  await tabToControl(screenReader, trigger);
  const opened = await pressAndCapture(screenReader, 'Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(opened).toContain('設定確認');
  const closed = await pressAndCapture(screenReader, 'Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(closed).toContain('Review');
});

test('output detector rejects a control whose accessible name was replaced', async ({
  page,
  screenReader,
}) => {
  // Keep a structural locator: replacing the name must not invalidate the
  // locator before the capture action can focus the same control.
  const input = page.locator('.layout-contract input');
  await expect(input).toHaveCount(1);
  await page
    .getByText('Contact email / 連絡先', { exact: true })
    .evaluate((node) => node.remove());
  await input.evaluate((node) => {
    node.removeAttribute('aria-labelledby');
    node.setAttribute('aria-label', 'Negative control');
  });
  const spoken = await tabToControl(screenReader, input);
  expect(spoken).toContain('Negative control');
  expect(spoken).toMatch(/edit|text.*field/i);
  expect(() => expect(spoken).toContain('Contact email')).toThrow();
});
