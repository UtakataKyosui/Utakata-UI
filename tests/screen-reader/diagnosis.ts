// What to keep when the reader did not reach the page, did not speak or did not
// let the page close, on CI runners.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { promisify } from 'node:util';
import { nvda } from '@guidepup/guidepup';
import type { ScreenReaderPlaywright } from '@guidepup/playwright';
import { type Page, test } from '@playwright/test';
import { nvdaLogPath } from './nvda-log.js';

// Saves the desktop and prints the foreground window, then every process that
// owns a window or is a browser: Responding is false for a hung window, and
// the parent shows what opened an unexpected one. The second look at Firefox
// tells a busy main thread from a blocked one. CI runners only.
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
"foreground: $((Get-Process -Id $id).ProcessName): $title"
$parents = @{}
Get-CimInstance Win32_Process | ForEach-Object { $parents[[int]$_.ProcessId] = [int]$_.ParentProcessId }
Get-Process | Where-Object { $_.MainWindowTitle -or $_.ProcessName -eq 'firefox' } | ForEach-Object {
  $parent = Get-Process -Id $parents[$_.Id] -ErrorAction SilentlyContinue
  "$($_.ProcessName) $($_.Id) (parent $($parent.ProcessName), started $($_.StartTime.ToString('HH:mm:ss')), responding $($_.Responding), cpu $($_.CPU)): $($_.MainWindowTitle)"
}
Start-Sleep -Seconds 2
Get-Process firefox -ErrorAction SilentlyContinue | Where-Object MainWindowTitle | ForEach-Object {
  $main = $_.Threads | Sort-Object StartTime | Select-Object -First 1
  "firefox $($_.Id) 2 s later: cpu $($_.CPU), main thread $($main.ThreadState) $($main.WaitReason)"
}
$area = [System.Windows.Forms.SystemInformation]::VirtualScreen
$image = New-Object System.Drawing.Bitmap $area.Width, $area.Height
[System.Drawing.Graphics]::FromImage($image).CopyFromScreen($area.Location, [System.Drawing.Point]::Empty, $area.Size)
$image.Save($env:DESKTOP_PNG)
`;

// NVDA replaces its log on the next start, so attach it during the test.
export async function attachNvdaLog(reader: ScreenReaderPlaywright) {
  if (!process.env.CI || reader.name !== nvda.name) return;
  const path = nvdaLogPath();
  if (existsSync(path))
    await test.info().attach('nvda.log', { path, contentType: 'text/plain' });
}

export async function diagnoseReader(page: Page) {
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

  // PowerShell takes a while to start and compile, hence the longer limit.
  if (process.env.CI && process.platform === 'win32')
    await step(
      'windows',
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
        return stdout.trim().split(/\r?\n/);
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

  await test.info().attach('reader-diagnosis', {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  });
}
