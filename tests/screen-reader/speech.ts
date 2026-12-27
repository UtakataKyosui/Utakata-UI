// Judging speech that no key press is guaranteed to catch. This module stays
// free of Playwright so that speech.unit.ts can run it.
import { NVDAKeyCodeCommands, nvda } from '@guidepup/guidepup';
import type { ScreenReaderPlaywright } from '@guidepup/playwright';
import { type LogMark, markNvdaLog, speechSince } from './nvda-log.js';

type SpeechReader = Pick<
  ScreenReaderPlaywright,
  'name' | 'press' | 'perform' | 'spokenPhraseLog'
>;

export type SpeechMark = LogMark | number;

// The speech each judgement was made from, for the test's evidence.
export const judgements: {
  expected?: string;
  heard?: boolean;
  phrases: string[];
}[] = [];

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// Readers speak punctuation their own way: NVDA turns "…" into "...." and
// "。" into "ideographic period". Compare the words, not the punctuation.
export function speechText(text: string) {
  return text
    .replace(/\bideographic (?:period|comma|full stop)\b/gi, '')
    .replace(/[\s\p{P}]/gu, '');
}

const USAGE_HINT =
  /You are currently on (?:a|an) [^.]*\.(?: (?:To|Press|This item) [^.]*\.)*/g;

// What one VoiceOver capture holds. A capture with only a usage hint means the
// name was spoken but replaced before Guidepup read it, or not spoken at all:
// it cannot be judged as a wrong name (#312).
export function captureKind(phrase: string) {
  if (!speechText(phrase)) return 'nothing';
  return speechText(phrase.replace(USAGE_HINT, '')) ? 'speech' : 'only a hint';
}

// VoiceOver says "main" for the landmark, alone or after its first item.
export function announcedMain(phrase: string) {
  return /\bmain\b/i.test(phrase);
}

// Where the reader's speech is now. Mark before the action to be judged.
export async function markSpeech(reader: SpeechReader): Promise<SpeechMark> {
  if (reader.name === nvda.name) return markNvdaLog();
  return (await reader.spokenPhraseLog()).length;
}

// NVDA's speech comes from its log. Guidepup only records what arrives while
// one of its commands is listening, and drops the rest.
async function phrasesSince(
  reader: SpeechReader,
  mark: SpeechMark,
  includeCancelled = false,
) {
  if (typeof mark === 'number')
    return (await reader.spokenPhraseLog()).slice(mark);
  return speechSince(mark)
    .filter((utterance) => includeCancelled || !utterance.cancelled)
    .map((utterance) => utterance.text);
}

// Live region updates are spoken after the key press that caused them, or
// with no key press at all. Wait for the reader's own output instead of
// reading the DOM, which would only prove the ARIA tree. VoiceOver records
// speech only while a command captures it, so sample with a lone Shift press:
// it moves no focus and types nothing.
export async function waitForSpeech(
  reader: SpeechReader,
  since: SpeechMark,
  expected: string,
  timeout = 15_000,
) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const phrases = await phrasesSince(reader, since);
    const spoken = phrases.join(' | ');
    const heard = speechText(spoken).includes(speechText(expected));
    if (heard || Date.now() >= deadline) {
      judgements.push({ expected, heard, phrases });
      if (heard) return spoken;
      throw new Error(
        `The reader did not speak ${JSON.stringify(expected)} within ${timeout} ms. Spoken: ${JSON.stringify(spoken)}`,
      );
    }
    if (typeof since === 'number') {
      await delay(500);
      await reader.press('Shift', { capture: true });
    } else await delay(200);
  }
}

// Everything said since the mark, after waiting ms, to check what was not said.
// A silent or missing log would pass such a check, so NVDA is then asked for
// the window title and that answer must appear in the log.
export async function speechDuring(
  reader: SpeechReader,
  since: SpeechMark,
  ms: number,
) {
  await delay(ms);
  if (typeof since !== 'number') {
    const asked = markNvdaLog();
    await reader.perform(NVDAKeyCodeCommands.reportTitle);
    const deadline = Date.now() + 10_000;
    while (speechSince(asked).length === 0) {
      if (Date.now() >= deadline)
        throw new Error(
          'NVDA logged no answer to a title request, so its log cannot show what it did not say.',
        );
      await delay(200);
    }
  }
  const phrases = await phrasesSince(reader, since, true);
  judgements.push({ phrases });
  return phrases.join(' | ');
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
