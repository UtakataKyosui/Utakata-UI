// What NVDA said, read from its own log at the IO level. speech.speak writes
// one "Speaking [...]" record for what it is about to hand to the synthesizer,
// whether or not anything is listening on the Remote connection.
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// A position in the log of one NVDA run.
export type LogMark = { run: string; offset: number };

export type Utterance = { text: string; cancelled: boolean };

// The guidepup NVDA writes to its default log and replaces it on each start.
export const nvdaLogPath = () => join(tmpdir(), 'nvda.log');

const HEADER = /^[A-Z]+ - (\S+) \(\d\d:\d\d:\d\d\.\d{3}\) - .*:$/;
const ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t' };

function unreadable(reason: string, cause?: unknown) {
  return new Error(
    `Cannot judge speech from ${nvdaLogPath()}: ${reason}. The log needs loggingLevel IO, which CI sets; elsewhere set NVDA_IO_LOG=1 (the log then records what you type).`,
    { cause },
  );
}

// Python's repr of a string, starting at its quote.
function readString(source: string, start: number) {
  const quote = source[start];
  let text = '';
  for (let i = start + 1; i < source.length; i++) {
    const character = source[i];
    if (character === quote) return { text, end: i + 1 };
    if (character !== '\\') {
      text += character;
      continue;
    }
    const escaped = source[++i] ?? '';
    const digits = { x: 2, u: 4, U: 8 }[escaped];
    if (digits) {
      const code = Number.parseInt(source.slice(i + 1, i + 1 + digits), 16);
      text += String.fromCodePoint(code);
      i += digits;
    } else text += ESCAPES[escaped] ?? escaped;
  }
  throw new Error(`Unterminated string in: ${source}`);
}

// The repr of a speech sequence: the strings are the words; everything else is
// a command such as LangChangeCommand ('en_US'), whose arguments are not said.
export function parseSequence(source: string): Utterance {
  const words: string[] = [];
  let cancelled = false;
  let depth = 0;
  let command = '';
  let i = 1;
  while (i < source.length) {
    const character = source[i] ?? '';
    if (character === "'" || character === '"') {
      const { text, end } = readString(source, i);
      if (depth === 0) words.push(text.trim());
      i = end;
      continue;
    }
    if (depth === 0 && character === ']' && i === source.length - 1)
      return { text: words.filter(Boolean).join(', '), cancelled };
    if (character === '(') depth++;
    if (character === ')') depth--;
    command += character;
    if (depth === 0 && (character === ',' || character === ')')) {
      // NVDA drops an utterance whose focus event has already expired.
      if (command.includes('CancellableSpeech (cancelled)')) cancelled = true;
      command = '';
    }
    i++;
  }
  throw new Error(`Unterminated speech sequence: ${source}`);
}

// Only whole lines: NVDA may be writing the last one, possibly mid-character.
function readLog() {
  let data: Buffer;
  try {
    data = readFileSync(nvdaLogPath());
  } catch (cause) {
    throw unreadable('it cannot be read', cause);
  }
  return data.subarray(0, data.lastIndexOf(0x0a) + 1);
}

function utterances(data: Buffer, from: number) {
  const found: Utterance[] = [];
  let offset = 0;
  let speaking = false;
  while (offset < data.length) {
    const end = data.indexOf(0x0a, offset);
    const line = data.toString('utf8', offset, end).replace(/\r$/, '');
    const header = HEADER.exec(line);
    if (header)
      speaking = offset >= from && header[1] === 'speech.speech.speak';
    else if (speaking && line.startsWith('Speaking [')) {
      found.push(parseSequence(line.slice('Speaking '.length)));
      speaking = false;
    }
    offset = end + 1;
  }
  return found;
}

const firstLine = (data: Buffer) =>
  data.toString('utf8', 0, data.indexOf(0x0a));

export function markNvdaLog(): LogMark {
  const data = readLog();
  // NVDA has spoken by the time a test marks the log, so no speech record
  // means speech is not being logged, not that there was none.
  if (utterances(data, 0).length === 0)
    throw unreadable('it has no speech records');
  return { run: firstLine(data), offset: data.length };
}

export function speechSince(mark: LogMark) {
  const data = readLog();
  if (data.length < mark.offset || firstLine(data) !== mark.run)
    throw unreadable('NVDA replaced it after the position was marked');
  return utterances(data, mark.offset);
}
