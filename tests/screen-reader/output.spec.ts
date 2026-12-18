import { release, version } from 'node:os';
import {
  NVDAKeyCodeCommands,
  screenReader as nativeReader,
  nvda,
} from '@guidepup/guidepup';
import {
  type ScreenReaderPlaywright,
  screenReaderTest as test,
} from '@guidepup/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

// Where the page and the reader are when keyboard navigation goes wrong.
async function readerState(page: Page, reader: ScreenReaderPlaywright) {
  const phrases = (await reader.spokenPhraseLog()).slice(-5);
  const focus = await page.evaluate(() => {
    const node = document.activeElement;
    return {
      documentFocused: document.hasFocus(),
      activeElement: node
        ? `${node.tagName.toLowerCase()} ${node.getAttribute('aria-label') ?? node.textContent?.trim().slice(0, 40) ?? ''}`
        : null,
    };
  });
  let windowTitle: string | undefined;
  if (reader.name === nvda.name) {
    await nvda.perform(NVDAKeyCodeCommands.reportTitle);
    windowTitle = await nvda.lastSpokenPhrase();
  }
  return JSON.stringify({
    pageTitle: await page.title(),
    windowTitle,
    ...focus,
    lastPhrases: phrases,
  });
}

// Everything the reader said for one key press, joined in order. The reader
// can follow the control's name and role with a separate usage hint (VoiceOver
// says "You are currently on a text field..."), and the hint is often the last
// phrase, so checking only the last phrase misses the announcement (#312).
async function pressAndCapture(reader: ScreenReaderPlaywright, key: string) {
  const before = (await reader.spokenPhraseLog()).length;
  await reader.press(key, { capture: true });
  return (await reader.spokenPhraseLog()).slice(before).join(' | ');
}

async function tabToControl(reader: ScreenReaderPlaywright, target: Locator) {
  for (let count = 0; count < 32; count++) {
    const spoken = await pressAndCapture(reader, 'Tab');
    if (await target.evaluate((node) => node === document.activeElement))
      return spoken;
  }
  throw new Error(
    `Reader keyboard did not reach the target control within 32 Tab presses: ${await readerState(target.page(), reader)}`,
  );
}

test.beforeEach(async ({ page, screenReader }) => {
  // Setup installs assets for the directly pinned core package. The adapter
  // must use that same singleton rather than a second installed core version.
  expect(screenReader).toBe(nativeReader);
  // The browser matrix covers every visual variant. Reader output needs only
  // the named field and modal; traversing 21 unrelated buttons adds minutes of
  // spoken usage hints on VoiceOver before reaching either target.
  await page.goto('/?reader');
  const heading = page.getByRole('heading', {
    name: 'Layout contract / 表示検証',
    exact: true,
  });
  await expect(heading).toBeVisible();
  // Bringing a tab to front does not select it in the OS screen reader.
  // The official integration activates the browser and enters web content.
  await screenReader.navigateToWebContent();
  if (screenReader.name === nvda.name) {
    // Firefox may focus the page before its virtual cursor is ready for
    // Ctrl+Home. Anchor the test at the fixture heading, then ask NVDA to
    // report focus. The actual controls are still reached with OS key presses.
    await heading.evaluate((node) => node.setAttribute('tabindex', '-1'));
    await heading.focus();
    await expect(heading).toBeFocused();
    const before = (await screenReader.spokenPhraseLog()).length;
    await nvda.perform(NVDAKeyCodeCommands.reportCurrentFocus, {
      capture: true,
    });
    const spoken = (await screenReader.spokenPhraseLog()).slice(before);
    if (!spoken.some((phrase) => phrase.includes('Layout contract')))
      throw new Error(
        `NVDA did not announce the focused fixture heading: ${await readerState(page, screenReader)}`,
      );
  }
});

test.afterEach(async ({ browser, page, screenReader }) => {
  await test.info().attach('screen-reader-output', {
    body: JSON.stringify({
      reader: screenReader.name,
      readerVersion: screenReader.version,
      os: version(),
      osRelease: release(),
      browser: browser.version(),
      project: test.info().project.name,
      phrases: await screenReader.spokenPhraseLog(),
      limit: 'Captured screen reader output; no user comprehension assessment.',
    }),
    contentType: 'application/json',
  });
  // Firefox on Windows can hang closing its accessibility tree after NVDA has
  // exited. Close the page while the reader can still service it, then stop
  // the reader explicitly. Cleanup failures must fail, not be swallowed by
  // the adapter's best-effort finalizer.
  try {
    await page.close();
  } finally {
    await screenReader.stop();
  }
});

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
