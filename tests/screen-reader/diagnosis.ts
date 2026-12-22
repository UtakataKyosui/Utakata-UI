// What to keep when the reader did not speak. Nothing here can make a test
// pass: phrases these commands produce are recorded as diagnosis only.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { NVDAKeyCodeCommands, nvda } from '@guidepup/guidepup';
import type { ScreenReaderPlaywright } from '@guidepup/playwright';
import { type Page, test } from '@playwright/test';

// Saves the desktop and prints the foreground window. CI runners only.
const DESKTOP_SCRIPT = `
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type -Namespace Win -Name User32 -MemberDefinition @'
[DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow();
[DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(System.IntPtr window, System.Text.StringBuilder text, int count);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr window, out uint id);
'@
$window = [Win.User32]::GetForegroundWindow()
$title = New-Object System.Text.StringBuilder 512
[void][Win.User32]::GetWindowText($window, $title, 512)
$id = [uint32]0
[void][Win.User32]::GetWindowThreadProcessId($window, [ref]$id)
"$((Get-Process -Id $id).ProcessName): $title"
$area = [System.Windows.Forms.SystemInformation]::VirtualScreen
$image = New-Object System.Drawing.Bitmap $area.Width, $area.Height
[System.Drawing.Graphics]::FromImage($image).CopyFromScreen($area.Location, [System.Drawing.Point]::Empty, $area.Size)
$image.Save($env:DESKTOP_PNG)
`;

// The guidepup NVDA writes to its default log, %TEMP%\nvda.log, and replaces it
// on the next start, so attach it while the test is still running.
const nvdaLogPath = join(tmpdir(), 'nvda.log');

export async function attachNvdaLog(reader: ScreenReaderPlaywright) {
  if (!process.env.CI || reader.name !== nvda.name) return;
  if (existsSync(nvdaLogPath))
    await test
      .info()
      .attach('nvda.log', { path: nvdaLogPath, contentType: 'text/plain' });
}

export async function diagnoseSpeechFailure(
  page: Page,
  reader: ScreenReaderPlaywright,
) {
  const report: Record<string, unknown> = { at: new Date().toISOString() };
  // Each step is bounded and independent: a stuck reader must not use up the
  // test timeout or hide the other answers.
  const step = async (
    name: string,
    run: () => Promise<unknown>,
    limit = 10_000,
  ) => {
    const started = Date.now();
    let timer: NodeJS.Timeout | undefined;
    try {
      const value = await Promise.race([
        run(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('timed out')), limit);
        }),
      ]);
      report[name] = { ms: Date.now() - started, value };
    } catch (error) {
      report[name] = { ms: Date.now() - started, error: String(error) };
    } finally {
      clearTimeout(timer);
    }
  };

  // Before asking NVDA anything, which changes what is on screen and spoken.
  // PowerShell takes a while to start and compile, hence the longer limit.
  if (process.env.CI && process.platform === 'win32')
    await step(
      'foregroundWindow',
      async () => {
        const path = test.info().outputPath('desktop.png');
        const { stdout } = await promisify(execFile)(
          'powershell.exe',
          [
            '-NoProfile',
            '-NonInteractive',
            '-EncodedCommand',
            Buffer.from(DESKTOP_SCRIPT, 'utf16le').toString('base64'),
          ],
          {
            env: { ...process.env, DESKTOP_PNG: path },
            timeout: 19_000,
            windowsHide: true,
          },
        );
        await test.info().attach('desktop', { path, contentType: 'image/png' });
        return stdout.trim();
      },
      20_000,
    );
  await step('document', () =>
    page.evaluate(() => {
      const node = document.activeElement;
      return {
        title: document.title,
        focused: document.hasFocus(),
        activeElement: node?.outerHTML.slice(0, 200) ?? null,
      };
    }),
  );

  if (reader.name === nvda.name) {
    await step('phrasesBeforeDiagnosis', async () => {
      return (await reader.spokenPhraseLog()).length;
    });
    // NVDA answers these itself. About 1.3 s or more is normal for each.
    const ask = async (command: () => Promise<unknown>) => {
      const before = (await reader.spokenPhraseLog()).length;
      await command();
      return (await reader.spokenPhraseLog()).slice(before);
    };
    await step('reportTitle', () =>
      ask(() =>
        nvda.perform(NVDAKeyCodeCommands.reportTitle, { capture: true }),
      ),
    );
    await step('reportCurrentFocus', () =>
      ask(() =>
        nvda.perform(NVDAKeyCodeCommands.reportCurrentFocus, { capture: true }),
      ),
    );
    // Do keys sent through NVDA still reach the page? They do not after the
    // client's socket has failed, which it does not report.
    await step('shiftReachesPage', async () => {
      await page.evaluate(() => {
        document.body.dataset.shiftSeen = 'false';
        addEventListener(
          'keydown',
          (event) => {
            if (event.key === 'Shift') document.body.dataset.shiftSeen = 'true';
          },
          true,
        );
      });
      await reader.press('Shift', { capture: true });
      return page.evaluate(() => document.body.dataset.shiftSeen === 'true');
    });
  }

  if (process.env.CI && reader.name === nvda.name)
    report.nvdaLog = existsSync(nvdaLogPath) ? 'attached' : 'not found';
  await test.info().attach('speech-diagnosis', {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  });
  // Last, so that it includes how NVDA handled the questions above.
  await attachNvdaLog(reader);
}
