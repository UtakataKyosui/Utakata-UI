import { release, version } from 'node:os';
import {
  NVDAKeyCodeCommands,
  screenReader as nativeReader,
  nvda,
} from '@guidepup/guidepup';
import type { ScreenReaderPlaywright } from '@guidepup/playwright';
import {
  type Browser,
  expect,
  type Locator,
  type Page,
} from '@playwright/test';
import { attachNvdaLog, diagnoseReader } from './diagnosis.js';
import {
  announcedMain,
  diagnoseOnFailure,
  judgements,
  type SpeechMark,
  waitForSpeech,
} from './speech.js';
import { diagnoseVoiceOver, voiceOverTest } from './voiceover.js';

export {
  markSpeech,
  speechDuring,
  speechText,
  waitForSpeech,
} from './speech.js';

// NVDA ships with logging off, and speech is judged from its IO log. The log
// also records typed keys, so outside CI it takes NVDA_IO_LOG=1.
export const test = voiceOverTest.extend<{ fixturePath: string }>({
  fixturePath: ['/', { option: true }],
  // The adapter starts the reader after this fixture, so load the test page
  // here and not in beforeEach. NVDA takes its first focus event from Firefox
  // while it starts. When Firefox was loading a page at that moment, NVDA gave
  // up on the event after 0.5 s and its record of the foreground window stayed
  // "Desktop" for the whole test, however often the window changed (#210).
  page: async ({ page, fixturePath }, use) => {
    await page.goto(fixturePath);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await use(page);
  },
  screenReaderStartOptions: async ({ screenReaderStartOptions }, use) => {
    await use(
      (process.env.CI || process.env.NVDA_IO_LOG === '1') && nvda.default()
        ? {
            ...screenReaderStartOptions,
            settings: { general: { loggingLevel: 'IO' } },
          }
        : screenReaderStartOptions,
    );
  },
});

// waitForSpeech for speech that must arrive: on failure, record why it might
// not have. Negative controls expect the failure and call waitForSpeech.
export async function expectSpeech(
  page: Page,
  reader: ScreenReaderPlaywright,
  since: SpeechMark,
  expected: string,
) {
  return await diagnoseOnFailure(waitForSpeech(reader, since, expected), () =>
    diagnoseReader(page),
  );
}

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
// says "You are currently on a text field..."), so read every phrase. VoiceOver
// joins what it caught for one press into one phrase, and a hint that arrives
// before Guidepup reads the name replaces it; voiceover.ts prevents that (#312).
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
  await diagnoseOnFailure(
    anchorReader(page, reader, heading, headingText),
    () => diagnoseReader(page),
  );
}

async function anchorReader(
  page: Page,
  reader: ScreenReaderPlaywright,
  heading: Locator,
  headingText: string,
) {
  await reader.navigateToWebContent();
  if (reader.name !== nvda.name) {
    // Navigation ends by moving to the first item of the page, the fixture's
    // main landmark. Without that announcement the reader is somewhere else,
    // and a later failure would say nothing about the component.
    if (!announcedMain(await reader.lastSpokenPhrase()))
      throw new Error(
        `VoiceOver did not enter the fixture page: ${await readerState(page, reader)}`,
      );
    return;
  }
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

// Once per worker: the windows that were open without anything going wrong.
let desktopRecorded = false;

export async function recordAndStop({
  browser,
  page,
  screenReader,
}: {
  browser: Browser;
  page: Page;
  screenReader: ScreenReaderPlaywright;
}) {
  // Kept for passing tests too: only a comparison with a normal start shows
  // what was different when NVDA lost the page (#210).
  await attachNvdaLog(screenReader).catch(() => {});
  if (!desktopRecorded) {
    desktopRecorded = true;
    await diagnoseReader(page).catch(() => {});
  }
  await test.info().attach('screen-reader-output', {
    body: JSON.stringify({
      reader: screenReader.name,
      readerVersion: screenReader.version,
      os: version(),
      osRelease: release(),
      browser: browser.version(),
      project: test.info().project.name,
      phrases: await screenReader.spokenPhraseLog(),
      // What speech judgements used. On NVDA it comes from nvda.log, so it
      // can hold speech that phrases above missed.
      judged: judgements.splice(0),
      limit: 'Captured screen reader output; no user comprehension assessment.',
    }),
    contentType: 'application/json',
  });
  if (test.info().status !== test.info().expectedStatus)
    await diagnoseVoiceOver(page, screenReader).catch(() => {});
  // Firefox on Windows can hang closing its accessibility tree after NVDA has
  // exited. Close the page while the reader can still service it, then stop
  // the reader explicitly. Cleanup failures must fail, not be swallowed by
  // the adapter's best-effort finalizer.
  // If Firefox does hang here, record its state while it hangs (#210). The
  // close is still awaited, so the test still fails.
  const hung = setTimeout(() => {
    diagnoseReader(page)
      .then(() => attachNvdaLog(screenReader))
      .catch(() => {});
  }, 30_000);
  try {
    await page.close();
  } finally {
    clearTimeout(hung);
    await screenReader.stop();
  }
}
