// @vitest-environment node
// Guidepup's real NVDAClient, driven by a fake NVDA Remote socket and fake
// time. It reproduces which speech the client records, not how NVDA behaves.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waitForSpeech } from './speech.js';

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
  onKey = () => {};
  vi.spyOn(tls, 'connect').mockImplementation((...args: unknown[]) => {
    let data: (chunk: string) => void = () => {};
    receive = (message) => data(`${JSON.stringify(message)}\n`);
    queueMicrotask(args.at(-1) as () => void);
    return {
      setEncoding() {},
      on(event: string, handler: (chunk: string) => void) {
        if (event === 'data') data = handler;
      },
      destroy() {},
      write(line: string, done: () => void) {
        const message = JSON.parse(line);
        if (message.type === 'protocol_version')
          receive({ type: 'channel_joined' });
        if (message.type === 'key' && message.pressed) {
          keys.push(message.vk_code);
          if (message.vk_code === KeyCodes.Control.keyCode)
            receive({ type: 'cancel' });
          onKey(message.vk_code);
        }
        done();
      },
    };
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
    expect(await pressEnterAndWait('VoiceOver', 1_500)).toBe('missed');
    expect(keys).toContain(KeyCodes.Shift.keyCode);
  });

  it.each([500, 1_500, 4_000, 8_000])(
    'is recorded %i ms after the key press',
    async (ms) => {
      expect(await pressEnterAndWait('NVDA', ms)).toBe('heard');
      expect(keys).not.toContain(KeyCodes.Shift.keyCode);
    },
  );

  // Known limit: a capture begins by stopping speech and does not record what
  // arrives meanwhile. The key press stops listening 1 s after the key.
  it('is still lost while the next capture is starting', async () => {
    expect(await pressEnterAndWait('NVDA', 1_100)).toBe('missed');
  });

  it('that never comes still fails', async () => {
    expect(await pressEnterAndWait('NVDA', 20_000)).toBe('missed');
  });
});
