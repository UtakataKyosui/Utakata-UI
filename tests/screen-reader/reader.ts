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
import {
  type Browser,
  expect,
  type Locator,
  type Page,
} from '@playwright/test';

export { test };

// Where the page and the reader are when keyboard navigation goes wrong.
export async function readerState(page: Page, reader: ScreenReaderPlaywright) {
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
export async function pressAndCapture(
  reader: ScreenReaderPlaywright,
  key: string,
) {
  const before = (await reader.spokenPhraseLog()).length;
  await reader.press(key, { capture: true });
  return (await reader.spokenPhraseLog()).slice(before).join(' | ');
}

export async function tabToControl(
  reader: ScreenReaderPlaywright,
  target: Locator,
  key = 'Tab',
) {
  for (let count = 0; count < 32; count++) {
    const spoken = await pressAndCapture(reader, key);
    if (await target.evaluate((node) => node === document.activeElement))
      return spoken;
  }
  throw new Error(
    `Reader keyboard did not reach the target control within 32 ${key} presses: ${await readerState(target.page(), reader)}`,
  );
}

// Readers speak punctuation their own way: NVDA turns "…" into "...." and
// "。" into "ideographic period". Compare the words, not the punctuation.
export function speechText(text: string) {
  return text
    .replace(/\bideographic (?:period|comma|full stop)\b/gi, '')
    .replace(/[\s\p{P}]/gu, '');
}

// Live region updates are spoken after the key press that caused them, or
// with no key press at all. The adapters only record speech while a command
// captures it (VoiceOver's last-phrase query runs inside the capture), so
// sample with a lone Shift press: it moves no focus and types nothing. Wait
// for the reader's own output instead of reading the DOM, which would only
// prove the ARIA tree.
export async function waitForSpeech(
  reader: ScreenReaderPlaywright,
  since: number,
  expected: string,
  timeout = 15_000,
) {
  const deadline = Date.now() + timeout;
  let spoken = '';
  for (;;) {
    spoken = (await reader.spokenPhraseLog()).slice(since).join(' | ');
    if (speechText(spoken).includes(speechText(expected))) return spoken;
    if (Date.now() >= deadline) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
    await reader.press('Shift', { capture: true });
  }
  throw new Error(
    `The reader did not speak ${JSON.stringify(expected)} within ${timeout} ms. Spoken: ${JSON.stringify(spoken)}`,
  );
}

// Bringing a tab to front does not select it in the OS screen reader. The
// official integration activates the browser and enters web content.
export async function enterWebContent(
  page: Page,
  reader: ScreenReaderPlaywright,
  heading: Locator,
  headingText: string,
) {
  // Setup installs assets for the directly pinned core package. The adapter
  // must use that same singleton rather than a second installed core version.
  expect(reader).toBe(nativeReader);
  await expect(heading).toBeVisible();
  await reader.navigateToWebContent();
  if (reader.name !== nvda.name) return;
  // Firefox may focus the page before its virtual cursor is ready for
  // Ctrl+Home. Anchor the test at the fixture heading, then ask NVDA to
  // report focus. The actual controls are still reached with OS key presses.
  await heading.evaluate((node) => node.setAttribute('tabindex', '-1'));
  await heading.focus();
  await expect(heading).toBeFocused();
  const before = (await reader.spokenPhraseLog()).length;
  await nvda.perform(NVDAKeyCodeCommands.reportCurrentFocus, {
    capture: true,
  });
  const spoken = (await reader.spokenPhraseLog()).slice(before);
  if (!spoken.some((phrase) => phrase.includes(headingText)))
    throw new Error(
      `NVDA did not announce the focused fixture heading: ${await readerState(page, reader)}`,
    );
}

export async function recordAndStop({
  browser,
  page,
  screenReader,
}: {
  browser: Browser;
  page: Page;
  screenReader: ScreenReaderPlaywright;
}) {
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
}
