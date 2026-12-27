// VoiceOver on the macOS runners: its settings, and what to keep when a test
// fails, so that a failed start, a wrong page and missed speech can be told
// apart (#312).
import { execFile } from 'node:child_process';
import { loadavg } from 'node:os';
import { promisify } from 'node:util';
import { voiceOver } from '@guidepup/guidepup';
import {
  type ScreenReaderPlaywright,
  screenReaderTest,
} from '@guidepup/playwright';
import { type Page, test } from '@playwright/test';
import { captureKind } from './speech.js';

const ATTACHMENT = 'voiceover-diagnosis';

// Guidepup polls VoiceOver's last phrase. After the name and role, VoiceOver
// adds a usage hint ("You are currently on a text field..."). When a poll was
// slow (about 0.5 s), the hint had already replaced the name, which was then
// recorded nowhere. No assertion here is about hints, so delay them past the
// end of any test instead of racing them.
const HINT_DELAY = { SCRContextualHelpDelayInSeconds: 600 };

const run = async (file: string, args: string[], timeout = 5_000) =>
  (await promisify(execFile)(file, args, { timeout })).stdout.trim();

export const voiceOverTest = screenReaderTest.extend<{
  voiceOverStartDiagnosis: undefined;
}>({
  screenReaderStartOptions: async ({ screenReaderStartOptions }, use) => {
    await use(
      voiceOver.default()
        ? { ...screenReaderStartOptions, settings: HINT_DELAY }
        : screenReaderStartOptions,
    );
  },
  // When VoiceOver does not start, the screenReader fixture fails and afterEach
  // has no reader to ask. This fixture is set up first, so its teardown still
  // runs then.
  voiceOverStartDiagnosis: [
    async ({ browserName: _ }, use) => {
      await use(undefined);
      const { status, expectedStatus, attachments } = test.info();
      if (
        status !== expectedStatus &&
        !attachments.some(({ name }) => name === ATTACHMENT)
      )
        await diagnoseVoiceOver().catch(() => {});
    },
    { auto: true },
  ],
});

// Without a page and a reader (a failed start), only the runner is described.
export async function diagnoseVoiceOver(
  page?: Page,
  reader?: ScreenReaderPlaywright,
) {
  if (!voiceOver.default()) return;
  const report: Record<string, unknown> = { at: new Date().toISOString() };
  // Independent steps: one that fails or hangs is recorded as such, and its
  // duration is part of the answer.
  const step = async (name: string, answer: () => Promise<unknown>) => {
    const started = Date.now();
    let timer: NodeJS.Timeout | undefined;
    const result = await Promise.race([
      answer().then(
        (value) => ({ value }),
        (error) => ({ error: String(error) }),
      ),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve({ error: 'timed out' }), 10_000);
      }),
    ]);
    clearTimeout(timer);
    report[name] = { ms: Date.now() - started, ...(result as object) };
  };

  if (reader)
    await step('captured', async () => {
      const phrases = await reader.spokenPhraseLog();
      return {
        lastPhrase: captureKind(phrases.at(-1) ?? ''),
        phrases: phrases.slice(-5),
        itemTexts: (await reader.itemTextLog()).slice(-5),
      };
    });
  if (page)
    await step('document', () =>
      page.evaluate(() => ({
        title: document.title,
        focused: document.hasFocus(),
        activeElement: document.activeElement?.outerHTML.slice(0, 200) ?? null,
      })),
    );

  // The runner's desktop and processes. Not collected on a developer's Mac.
  if (process.env.CI) {
    report.loadAverage = loadavg();
    // A failed start was osascript timing out: is osascript slow by itself?
    await step('osascript', () =>
      run('/usr/bin/osascript', ['-e', 'return 1']),
    );
    await step('frontmostApplication', () =>
      run('/usr/bin/osascript', [
        '-l',
        'JavaScript',
        '-e',
        "ObjC.import('AppKit'); $.NSWorkspace.sharedWorkspace.frontmostApplication.localizedName.js",
      ]),
    );
    // pgrep exits with 1, reported as an error, when VoiceOver is not running.
    await step('voiceOverProcess', () => run('pgrep', ['-lx', 'VoiceOver']));
    await step('busiestProcesses', async () =>
      (await run('ps', ['-Aro', 'pcpu,etime,comm'])).split('\n').slice(0, 12),
    );
    await step('desktop', async () => {
      const path = test.info().outputPath('desktop.png');
      await run('screencapture', ['-x', path]);
      await test.info().attach('desktop', { path, contentType: 'image/png' });
    });
  }

  await test.info().attach(ATTACHMENT, {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  });
}
