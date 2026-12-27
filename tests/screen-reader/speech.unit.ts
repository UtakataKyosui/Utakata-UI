// @vitest-environment node
// NVDA's log format and the judgements made from it, without NVDA.
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  markNvdaLog,
  nvdaLogPath,
  parseSequence,
  speechSince,
} from './nvda-log.js';
import {
  announcedMain,
  captureKind,
  diagnoseOnFailure,
  judgements,
  markSpeech,
  speechDuring,
  waitForSpeech,
} from './speech.js';

const lines = (...all: string[]) => all.map((line) => `${line}\r\n`).join('');
const speak = (at: string, sequence: string) =>
  lines(
    `IO - speech.speech.speak (${at}) - MainThread (7092):`,
    `Speaking ${sequence}`,
  );

// Excerpts of the log of CI run 51042280551.
const START = lines(
  'INFO - __main__ (11:12:15.365) - MainThread (7092):',
  'Starting NVDA version 2026.3 AMD64',
);
const BEFORE =
  START +
  speak(
    '11:12:34.100',
    "[LangChangeCommand ('en_US'), 'Display name', 'edit', 'required', 'has auto complete', 'Try admin for a reserved name or offline for an unexpected failure.', CancellableSpeech (still valid), 'selected slow']",
  );
const AFTER_ENTER =
  lines(
    'IO - inputCore.InputManager.executeGesture (11:12:35.696) - winInputHook (904):',
    'Input: kb(desktop):enter',
  ) +
  speak('11:12:36.960', "[LangChangeCommand ('en_US'), 'Saving profile…  ']") +
  speak(
    '11:12:36.977',
    "[LangChangeCommand ('en_US'), 'That name is reserved. Enter a different name.  ']",
  );

let directory: string;
const write = (content: string | Buffer) =>
  writeFileSync(nvdaLogPath(), content);

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'nvda-log-'));
  for (const name of ['TMPDIR', 'TEMP', 'TMP']) vi.stubEnv(name, directory);
  judgements.length = 0;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

describe('parseSequence', () => {
  it.each([
    [`['a', "it's", 'say \\'no\\' "twice"']`, `a, it's, say 'no' "twice"`],
    [
      `['back\\\\slash', 'two\\nlines', '\\u200bz\\xa0\\U0001f600']`,
      'back\\slash, two\nlines, \u200bz\u00a0😀',
    ],
    [
      "[LangChangeCommand ('en_US'), CharacterModeCommand(True), 'a', BreakCommand(time=100), PhonemeCommand('ipa', text='not said'), EndUtteranceCommand()]",
      'a',
    ],
    ["[CallbackCommand(name=say-all:line (1)), 'a, ] b']", 'a, ] b'],
  ])('reads the words of %s', (source, text) => {
    expect(parseSequence(source)).toEqual({ text, cancelled: false });
  });

  it('marks an utterance NVDA had already cancelled', () => {
    expect(
      parseSequence("['Save', CancellableSpeech (cancelled)]").cancelled,
    ).toBe(true);
    expect(parseSequence("['CancellableSpeech (cancelled)']").cancelled).toBe(
      false,
    );
  });

  it('rejects what it cannot read', () => {
    expect(() => parseSequence("['open")).toThrow('Unterminated');
    expect(() => parseSequence("['a', ")).toThrow('Unterminated');
  });
});

describe('the NVDA log', () => {
  it('gives only the speech after the mark', () => {
    write(BEFORE);
    const mark = markNvdaLog();
    write(BEFORE + AFTER_ENTER);
    expect(speechSince(mark).map(({ text }) => text)).toEqual([
      'Saving profile…',
      'That name is reserved. Enter a different name.',
    ]);
  });

  it('counts only speech records', () => {
    write(BEFORE);
    const mark = markNvdaLog();
    write(
      BEFORE +
        lines(
          'IO - inputCore.InputManager.executeGesture (11:12:58.418) - winInputHook (904):',
          "Speaking ['not speech']",
          'IO - speech.speech.speakTypedCharacters (11:12:58.500) - MainThread (7092):',
          "typed word: Speaking ['x']",
        ),
    );
    expect(speechSince(mark)).toEqual([]);
  });

  it('waits for a line that is still being written', () => {
    write(BEFORE);
    const mark = markNvdaLog();
    const full = Buffer.from(BEFORE + AFTER_ENTER);
    // Stop inside the three bytes of "…".
    write(full.subarray(0, full.indexOf('…') + 1));
    expect(speechSince(mark)).toEqual([]);
    write(full);
    expect(speechSince(mark)).toHaveLength(2);
  });

  it('does not take a record that began before the mark', () => {
    const [header] = speak('11:12:36.000', "['old']").split('\r\n');
    write(`${BEFORE}${header}\r\n`);
    const mark = markNvdaLog();
    write(BEFORE + speak('11:12:36.000', "['old']"));
    expect(speechSince(mark)).toEqual([]);
  });

  it('fails when missing, without speech records, or replaced', () => {
    expect(() => markNvdaLog()).toThrow('cannot be read');
    write(START);
    expect(() => markNvdaLog()).toThrow('no speech records');
    write(BEFORE);
    const mark = markNvdaLog();
    write(BEFORE.replace('11:12:15.365', '11:13:00.000') + AFTER_ENTER);
    expect(() => speechSince(mark)).toThrow('replaced');
    write(START);
    expect(() => speechSince(mark)).toThrow('replaced');
  });
});

describe('judging speech', () => {
  // answer: whether NVDA logs a reply to the title request.
  function reader(name: string, answer = true) {
    const phrases: string[] = [];
    return {
      name,
      press: vi.fn(async () => {
        phrases.push('heard by VoiceOver');
      }),
      perform: vi.fn(async () => {
        if (answer)
          appendFileSync(nvdaLogPath(), speak('11:12:58.421', "['title']"));
      }),
      spokenPhraseLog: async () => phrases,
    };
  }

  async function settle<T>(result: Promise<T>) {
    const settled = result.then(
      (value) => ({ value }),
      (error: Error) => ({ error: error.message }),
    );
    await vi.advanceTimersByTimeAsync(30_000);
    return await settled;
  }

  it('hears what NVDA logs later, without pressing a key', async () => {
    write(BEFORE);
    vi.useFakeTimers();
    const nvdaReader = reader('NVDA');
    const mark = await markSpeech(nvdaReader);
    setTimeout(() => write(BEFORE + AFTER_ENTER), 2_000);
    const result = await settle(
      waitForSpeech(nvdaReader, mark, 'That name is reserved'),
    );
    expect(result).toHaveProperty('value');
    expect(nvdaReader.press).not.toHaveBeenCalled();
    expect(judgements).toMatchObject([{ heard: true }]);
  });

  it('does not hear cancelled or earlier speech', async () => {
    write(BEFORE);
    vi.useFakeTimers();
    const nvdaReader = reader('NVDA');
    const mark = await markSpeech(nvdaReader);
    write(
      BEFORE + speak('11:12:36.000', "['gone', CancellableSpeech (cancelled)]"),
    );
    for (const expected of ['gone', 'selected slow'])
      expect(
        await settle(waitForSpeech(nvdaReader, mark, expected, 6_000)),
      ).toHaveProperty('error', expect.stringContaining('did not speak'));
    // A check for silence still counts it.
    expect(await settle(speechDuring(nvdaReader, mark, 0))).toHaveProperty(
      'value',
      expect.stringContaining('gone'),
    );
  });

  it('does not report a missing log as silence', async () => {
    write(BEFORE);
    vi.useFakeTimers();
    const nvdaReader = reader('NVDA', false);
    const mark = await markSpeech(nvdaReader);
    expect(await settle(speechDuring(nvdaReader, mark, 0))).toHaveProperty(
      'error',
      expect.stringContaining('no answer'),
    );
    rmSync(nvdaLogPath());
    const result = await settle(waitForSpeech(nvdaReader, mark, 'x', 6_000));
    expect(result).toHaveProperty(
      'error',
      expect.stringContaining('cannot be read'),
    );
    expect(result).not.toHaveProperty(
      'error',
      expect.stringContaining('did not speak'),
    );
  });

  it('still samples VoiceOver with Shift presses', async () => {
    vi.useFakeTimers();
    const voiceOver = reader('VoiceOver');
    const mark = await markSpeech(voiceOver);
    expect(
      await settle(waitForSpeech(voiceOver, mark, 'heard by VoiceOver')),
    ).toHaveProperty('value');
    expect(voiceOver.press).toHaveBeenCalledWith('Shift', { capture: true });
  });
});

it('keeps the original failure when diagnosing it fails', async () => {
  const failure = new Error('did not speak');
  await expect(
    diagnoseOnFailure(Promise.reject(failure), () =>
      Promise.reject(new Error('diagnosis broke')),
    ),
  ).rejects.toBe(failure);
});

// Phrases VoiceOver gave in CI runs 50074531571, 50080551404 and 50477688018.
describe('VoiceOver captures', () => {
  const hint =
    'You are currently on a text field. To enter text in this field, type. Press Control-Option-Command-Slash to bring up the more content menu.';

  it.each([
    ['', 'nothing'],
    [hint, 'only a hint'],
    ['You are currently on a button. This item is dimmed.', 'only a hint'],
    ['Before contact form button main', 'speech'],
    [`Contact email / 連絡先 edit text email field. ${hint}`, 'speech'],
    [`${hint}. Profile saved.`, 'speech'],
  ])('tells a missed announcement from speech: %s', (phrase, kind) => {
    expect(captureKind(phrase)).toBe(kind);
  });

  it.each([
    ['main', true],
    ['Before contact form button main', true],
    ['', false],
    ['4 items Utakata accessibility fixtures web content', false],
    ['Item Chooser menu 25 items', false],
  ])('knows whether the fixture page was entered: %s', (phrase, entered) => {
    expect(announcedMain(phrase)).toBe(entered);
  });
});
