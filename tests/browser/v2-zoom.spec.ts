import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type BrowserContext,
  test as base,
  chromium,
  expect,
  type Locator,
  type Page,
} from '@playwright/test';
import { horizontalOverflow } from './v2-overflow.js';

// Real browser zoom, the same page zoom as the browser menu. An extension is
// the only scriptable route to it, so this spec needs the full Chromium build
// and a persistent context with no emulated viewport. Viewport resizing,
// deviceScaleFactor, CSS zoom and CDP emulation are deliberately not used.
declare const chrome: {
  tabs: {
    query(query: { active: boolean }): Promise<{ id?: number }[]>;
    setZoom(tabId: number, factor: number): Promise<void>;
    getZoom(tabId: number): Promise<number>;
  };
};

const extension = fileURLToPath(new URL('./zoom-extension', import.meta.url));
const windowSize = { width: 1280, height: 800 };

const test = base.extend<{ zoomContext: BrowserContext }>({
  zoomContext: async ({ colorScheme, baseURL, launchOptions }, use) => {
    const profile = await mkdtemp(join(tmpdir(), 'utakata-zoom-'));
    const context = await chromium.launchPersistentContext(profile, {
      ...launchOptions,
      channel: 'chromium',
      viewport: null,
      colorScheme: colorScheme ?? 'light',
      ...(baseURL ? { baseURL } : {}),
      args: [
        ...(launchOptions.args ?? []),
        `--window-size=${windowSize.width},${windowSize.height}`,
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
      ],
    });
    await use(context);
    await context.close();
    await rm(profile, { recursive: true, force: true });
  },
});

const metrics = (page: Page) =>
  page.evaluate(() => ({
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    devicePixelRatio: window.devicePixelRatio,
  }));

async function openZoomed(
  context: BrowserContext,
  version: string,
  factor: number,
) {
  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker'));
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(`/?v2-reference=${version}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const before = await metrics(page);
  const zoom = await worker.evaluate(async (value) => {
    const [tab] = await chrome.tabs.query({ active: true });
    if (tab?.id === undefined) throw new Error('No active tab');
    await chrome.tabs.setZoom(tab.id, value);
    return chrome.tabs.getZoom(tab.id);
  }, factor);
  expect(zoom).toBeCloseTo(factor, 5);
  await expect
    .poll(async () => (await metrics(page)).devicePixelRatio)
    .toBeCloseTo(before.devicePixelRatio * factor, 5);
  const after = await metrics(page);
  // Integer rounding of CSS pixels is allowed, nothing more.
  expect(
    Math.abs(after.innerWidth - before.innerWidth / factor),
  ).toBeLessThanOrEqual(1);
  await test.info().attach('zoom-metrics', {
    body: JSON.stringify({
      browser: context.browser()?.version(),
      version,
      factor,
      before,
      after,
    }),
    contentType: 'application/json',
  });
  return page;
}

async function expectNoPageOverflow(page: Page) {
  expect(await horizontalOverflow(page), 'horizontal page overflow').toEqual(
    [],
  );
}

// Elements wider than the Dialog's content box, which force the reader to
// scroll the popup sideways.
const dialogSpill = (dialog: Locator) =>
  dialog.evaluate((element) => {
    const style = getComputedStyle(element);
    const content =
      element.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    return [...element.querySelectorAll('*')]
      .filter((child) => child.getBoundingClientRect().width > content + 1)
      .map((child) => child.tagName);
  });

// The focused control is inside the viewport (within 1 CSS px of scroll
// rounding at zoom), and the centre and the
// middle of each edge hit the control itself rather than something over it.
async function expectUncovered(target: Locator) {
  await expect(target).toBeFocused();
  const problems = await target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const found: string[] = [];
    if (
      box.left < -1 ||
      box.top < -1 ||
      box.right > window.innerWidth + 1 ||
      box.bottom > window.innerHeight + 1
    )
      found.push('outside the viewport');
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    for (const [pointX, pointY] of [
      [x, y],
      [x, box.top + 2],
      [x, box.bottom - 2],
      [box.left + 2, y],
      [box.right - 2, y],
    ] as const) {
      const hit = document.elementFromPoint(pointX, pointY);
      if (!element.contains(hit))
        found.push(`covered at ${Math.round(pointX)},${Math.round(pointY)}`);
    }
    return found;
  });
  expect(problems).toEqual([]);
}

async function tabTo(page: Page, target: Locator) {
  await page.keyboard.press('Tab');
  await expectUncovered(target);
}

// Factor 4 leaves a 320 CSS px wide, about 200 CSS px high page.
for (const factor of [2, 4]) {
  for (const version of ['current', 'candidate']) {
    test(`${version} stays operable by keyboard at ${factor * 100}% browser zoom`, async ({
      zoomContext,
    }) => {
      const page = await openZoomed(zoomContext, version, factor);
      await expectNoPageOverflow(page);
      const settings = page.getByRole('region', {
        name: 'ワークスペースの設定',
      });
      const trigger = page.getByRole('button', { name: 'Akari を編集' });
      for (const control of [
        settings.getByRole('textbox', { name: '表示名' }),
        settings.getByRole('checkbox'),
        settings.getByRole('button', { name: '設定を保存' }),
        settings.getByRole('link'),
        page.getByRole('textbox', { name: 'メンバー名で検索' }),
        trigger,
        page.getByRole('button', { name: 'Itsuki を編集' }),
        page.getByRole('button', { name: 'Koharu を編集' }),
      ])
        await tabTo(page, control);
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await expectUncovered(trigger);

      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'メンバー名を編集' });
      const input = dialog.getByRole('textbox', { name: 'メンバー名' });
      await expectUncovered(input);
      await expectNoPageOverflow(page);
      // The shipped Field.Control keeps the browser's intrinsic input width,
      // which depends on the installed font, so whether it is wider than the
      // Dialog at 320 CSS px differs between environments. Record it for the
      // current version; the candidate must always fit.
      const spill = await dialogSpill(dialog);
      await test.info().attach('dialog-spill', {
        body: JSON.stringify({ version, factor, spill }),
        contentType: 'application/json',
      });
      if (version === 'candidate') expect(spill).toEqual([]);
      await test.info().attach('zoom-dialog', {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
      await tabTo(page, dialog.getByRole('button', { name: '取消' }));
      await tabTo(page, dialog.getByRole('button', { name: '変更を保存' }));
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expectUncovered(trigger);

      await page.keyboard.press('Enter');
      await expectUncovered(input);
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type('Akari Updated');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expectUncovered(
        page.getByRole('button', { name: 'Akari Updated を編集' }),
      );
      await expectNoPageOverflow(page);
    });
  }
}

test('the zoom checks reject page overflow and a covered control', async ({
  zoomContext,
}) => {
  const page = await openZoomed(zoomContext, 'candidate', 2);
  await expectNoPageOverflow(page);
  const input = page.getByRole('textbox', { name: '表示名' });
  await page.keyboard.press('Tab');
  await expectUncovered(input);
  await page.evaluate(() => {
    const wide = document.createElement('div');
    wide.style.cssText = 'width: 200vw; height: 8px';
    const cover = document.createElement('div');
    cover.style.cssText = 'position: fixed; inset: 0; z-index: 100';
    document.body.append(wide, cover);
  });
  await expect(expectNoPageOverflow(page)).rejects.toThrow(
    /horizontal page overflow/,
  );
  await expect(expectUncovered(input)).rejects.toThrow(/covered at/);
});
