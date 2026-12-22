// @vitest-environment node
// Guidepup's real NVDAClient, driven by a fake NVDA Remote socket and fake
// time. It reproduces which speech the client records, not how NVDA behaves.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diagnoseOnFailure, waitForSpeech } from './speech.js';

const require = createRequire(import.meta.url);
const lib = dirname(require.resolve('@guidepup/guidepup'));
const tls = require('node:tls');
const installation = require(
  join(lib, 'windows/NVDA/getGuidepupNVDAInstallationPath.js'),
);
const { NVDAClient } = require(join(lib, 'windows/NVDA/NVDAClient.js'));
const { KeyCodes } = require(join(lib, 'windows/KeyCodes.js'));

const ENTER = { keyCode: KeyCodes.Enter };
const SHIFT = { keyCode: KeyCodes.Shift };

let directory: string;
let client: InstanceType<typeof NVDAClient>;
let receive: (message: object) => void;
// One TCP chunk as the client's data handler gets it.
let deliver: (chunk: string) => void;
let socketError: () => void;
let socket: { destroyed: boolean };
let connections: number;
// NVDA answers stopSpeech only if it spoke or paused since the last one.
let spoke: boolean;
let keys: number[];
// What the fake NVDA does when a key goes down.
let onKey: (code: number) => void;

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'nvda-client-'));
  const relay = join(directory, 'userConfig/remoteAccess/localRelay');
  mkdirSync(relay, { recursive: true });
  writeFileSync(join(relay, 'NvdaRemoteRelay.pem'), 'fake');
  vi.spyOn(installation, 'getGuidepupNVDAInstallationPath').mockReturnValue(
    join(directory, 'nvda.exe'),
  );
  keys = [];
  spoke = false;
  connections = 0;
  onKey = () => {};
  vi.spyOn(tls, 'connect').mockImplementation((...args: unknown[]) => {
    let data: (chunk: string) => void = () => {};
    deliver = (chunk) => data(chunk);
    receive = (message) => {
      if ((message as { type: string }).type === 'speak') spoke = true;
      data(`${JSON.stringify(message)}\n`);
    };
    connections++;
    queueMicrotask(args.at(-1) as () => void);
    socket = {
      destroyed: false,
      setEncoding() {},
      on(event: string, handler: (value?: unknown) => void) {
        if (event === 'data') data = handler;
        if (event === 'error') socketError = () => handler(new Error('reset'));
      },
      destroy() {},
      write(line: string, done: () => void) {
        const message = JSON.parse(line);
        if (message.type === 'protocol_version')
          receive({ type: 'channel_joined' });
        if (message.type === 'key' && message.pressed) {
          keys.push(message.vk_code);
          if (message.vk_code === KeyCodes.Control.keyCode && spoke) {
            spoke = false;
            receive({ type: 'cancel' });
          }
          if (message.vk_code === KeyCodes.Shift.keyCode) spoke = true;
          onKey(message.vk_code);
        }
        done();
      },
    } as never;
    return socket;
  });
  vi.useFakeTimers();
  client = new NVDAClient();
  await client.connect({ capture: 'initial' });
});

afterEach(() => {
  client.disconnect();
  vi.useRealTimers();
  vi.restoreAllMocks();
  rmSync(directory, { recursive: true, force: true });
});

function reader(name: string) {
  const press = (command: object) =>
    client.enqueueAndTap(() => client.sendKeyCode(command), { capture: true });
  return {
    name,
    press: async () => void (await press(SHIFT)),
    capture: (action: () => Promise<unknown>, options: object) =>
      client.enqueueAndTap(action, options),
    spokenPhraseLog: () => client.spokenPhraseLog(),
    enter: () => press(ENTER),
  };
}

// NVDA sends an update once, some time after the Enter that caused it.
function speakAfterEnter(ms: number) {
  onKey = (code) => {
    if (code === KeyCodes.Enter.keyCode)
      setTimeout(
        () => receive({ type: 'speak', sequence: ['That name is reserved.'] }),
        ms,
      );
  };
}

async function pressEnterAndWait(name: string, spokenAfter: number) {
  speakAfterEnter(spokenAfter);
  const nvdaReader = reader(name);
  const result = (async () => {
    await nvdaReader.enter();
    return await waitForSpeech(nvdaReader, 0, 'That name is reserved');
  })();
  const settled = result.then(
    () => 'heard',
    () => 'missed',
  );
  await vi.advanceTimersByTimeAsync(30_000);
  return await settled;
}

describe('NVDA speech that starts late', () => {
  // The control for the simulation: sampling with Shift presses, as
  // waitForSpeech did before and still does for VoiceOver.
  it('is lost between Shift samples', async () => {
    expect(await pressEnterAndWait('VoiceOver', 2_500)).toBe('missed');
    expect(keys).toContain(KeyCodes.Shift.keyCode);
  });

  it.each([500, 2_500, 4_000, 7_000])(
    'is recorded %i ms after the key press',
    async (ms) => {
      expect(await pressEnterAndWait('NVDA', ms)).toBe('heard');
      expect(keys).not.toContain(KeyCodes.Shift.keyCode);
    },
  );

  // Known limit: a capture begins by stopping speech and records nothing for
  // 1.25 s when NVDA has nothing to cancel. Here the key press's own stop also
  // timed out, so the key went down at 1.25 s and listening ended at 2.25 s.
  it.each([1_100, 2_000])(
    'is still lost %i ms after the key press, while a capture starts',
    async (ms) => {
      expect(await pressEnterAndWait('NVDA', ms)).toBe('missed');
    },
  );

  it('that never comes still fails', async () => {
    expect(await pressEnterAndWait('NVDA', 20_000)).toBe('missed');
  });
});

// Whether the client can go permanently deaf.
describe('NVDA client connection', () => {
  const speak = (phrase: string) =>
    `${JSON.stringify({ type: 'speak', sequence: [phrase] })}\n`;

  async function pressHearing(...chunks: string[]) {
    onKey = (code) => {
      if (code !== KeyCodes.Enter.keyCode) return;
      chunks.forEach((chunk, index) => {
        setTimeout(() => deliver(chunk), 100 * (index + 1));
      });
    };
    const result = reader('NVDA').enter();
    await vi.advanceTimersByTimeAsync(10_000);
    return (await result).spokenPhrase;
  }

  it('drops joined or split messages but reads the next one', async () => {
    expect(await pressHearing(speak('one') + speak('two'))).toBe('');
    const split = speak('three');
    expect(
      await pressHearing(split.slice(0, 10), split.slice(10), speak('four')),
    ).toBe('four');
  });

  it('silently stops sending keys after a socket error', async () => {
    socketError();
    keys = [];
    expect(await pressHearing(speak('unheard'))).toBe('');
    expect(keys).toEqual([]);
    expect(connections).toBe(1);
  });

  it('reconnects when the socket closed without an error', async () => {
    socket.destroyed = true;
    expect(await pressHearing(speak('again'))).toBe('again');
    expect(connections).toBe(2);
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
