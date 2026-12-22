// Waiting for speech that no key press is guaranteed to catch. This module
// stays free of Playwright so that speech.unit.ts can run it against
// Guidepup's NVDA client.
import { nvda } from '@guidepup/guidepup';
import type { ScreenReaderPlaywright } from '@guidepup/playwright';

type SpeechReader = Pick<
  ScreenReaderPlaywright,
  'name' | 'press' | 'capture' | 'spokenPhraseLog'
>;

// How long one NVDA capture keeps listening before the log is read again.
const LISTEN_MS = 5_000;

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// Readers speak punctuation their own way: NVDA turns "…" into "...." and
// "。" into "ideographic period". Compare the words, not the punctuation.
export function speechText(text: string) {
  return text
    .replace(/\bideographic (?:period|comma|full stop)\b/gi, '')
    .replace(/[\s\p{P}]/gu, '');
}

// Run the action, then stay for ms. NVDA sends speech once, and Guidepup drops
// whatever arrives outside a command: a key press stops listening after one
// quiet second. An NVDA capture hears everything from before the action until
// one quiet second after it returns. It first stops the speech in progress, and
// what arrives during that step is still dropped. NVDA answers that stop only
// if it has spoken (or paused) since the previous one, so after silence the
// step takes its full 1 s timeout plus 250 ms.
// VoiceOver only queries the last phrase after the action, so it just waits.
export async function listen(
  reader: SpeechReader,
  ms: number,
  action?: () => Promise<unknown>,
) {
  const run = async () => {
    await action?.();
    await delay(ms);
  };
  if (reader.name === nvda.name) await reader.capture(run, { capture: true });
  else await run();
}

// Live region updates are spoken after the key press that caused them, or
// with no key press at all. Wait for the reader's own output instead of
// reading the DOM, which would only prove the ARIA tree. NVDA listens without
// pressing anything. VoiceOver records speech only while a command captures
// it, so sample with a lone Shift press: it moves no focus and types nothing.
export async function waitForSpeech(
  reader: SpeechReader,
  since: number,
  expected: string,
  timeout = 15_000,
) {
  const deadline = Date.now() + timeout;
  let spoken = '';
  for (;;) {
    spoken = (await reader.spokenPhraseLog()).slice(since).join(' | ');
    if (speechText(spoken).includes(speechText(expected))) return spoken;
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    if (reader.name === nvda.name) {
      await listen(reader, Math.min(LISTEN_MS, remaining));
    } else {
      await delay(500);
      await reader.press('Shift', { capture: true });
    }
  }
  throw new Error(
    `The reader did not speak ${JSON.stringify(expected)} within ${timeout} ms. Spoken: ${JSON.stringify(spoken)}`,
  );
}

// Collect information about a failure without ever replacing it.
export async function diagnoseOnFailure<T>(
  result: Promise<T>,
  diagnose: () => Promise<unknown>,
) {
  try {
    return await result;
  } catch (error) {
    try {
      await diagnose();
    } catch {
      // The original failure is the result.
    }
    throw error;
  }
}
