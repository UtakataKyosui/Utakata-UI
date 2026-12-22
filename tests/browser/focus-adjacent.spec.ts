import { expect, type Locator, type Page, test } from '@playwright/test';

// Chromium only. Focus moves with the real Tab key and the indicator is judged
// from rendered pixels: on every side of the focused button, at least 2 CSS px
// of thickness must change by 3:1 or more between unfocused and focused.
// `forcedColors` is Chromium's emulation, not Windows high contrast mode.
test.use({ viewport: { width: 640, height: 900 } });

const band = 8;
type Side = 'top' | 'right' | 'bottom' | 'left';

async function bands(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('No box');
  // Skip the rounded corners; they are not part of a straight side.
  const corner = Math.min(10, box.width / 4, box.height / 4);
  const clips: Record<Side, [number, number, number, number]> = {
    top: [box.x + corner, box.y - band, box.width - 2 * corner, band],
    bottom: [box.x + corner, box.y + box.height, box.width - 2 * corner, band],
    left: [box.x - band, box.y + corner, band, box.height - 2 * corner],
    right: [box.x + box.width, box.y + corner, band, box.height - 2 * corner],
  };
  const shots: [Side, string][] = [];
  for (const [side, [x, y, width, height]] of Object.entries(clips) as [
    Side,
    [number, number, number, number],
  ][])
    shots.push([
      side,
      (
        await page.screenshot({
          clip: { x, y, width, height },
          animations: 'disabled',
        })
      ).toString('base64'),
    ]);
  return Object.fromEntries(shots) as Record<Side, string>;
}

// Number of 1px lines parallel to a side that change by at least 3:1 along at
// least 95% of the side.
function contrastingLines(
  page: Page,
  side: Side,
  before: string,
  after: string,
) {
  return page.evaluate(
    async ({ side, sources }) => {
      const [first, second] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image();
          image.src = `data:image/png;base64,${source}`;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext('2d');
          if (!context) throw new Error('No canvas context');
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height);
        }),
      );
      if (!first || !second) throw new Error('Missing screenshot');
      const luminance = (data: Uint8ClampedArray, index: number) => {
        const [r = 0, g = 0, b = 0] = [0, 1, 2].map((channel) => {
          const value = (data[index + channel] ?? 0) / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const horizontal = side === 'top' || side === 'bottom';
      const length = horizontal ? first.width : first.height;
      const depth = horizontal ? first.height : first.width;
      let lines = 0;
      for (let across = 0; across < depth; across++) {
        let changed = 0;
        for (let along = 0; along < length; along++) {
          const x = horizontal ? along : across;
          const y = horizontal ? across : along;
          const index = (y * first.width + x) * 4;
          const [low, high] = [
            luminance(first.data, index),
            luminance(second.data, index),
          ].sort((a, b) => a - b) as [number, number];
          if ((high + 0.05) / (low + 0.05) >= 3) changed++;
        }
        if (changed / length >= 0.95) lines++;
      }
      return lines;
    },
    { side, sources: [before, after] },
  );
}

async function indicator(page: Page, target: Locator) {
  await expect(target).toBeFocused();
  const focused = await bands(page, target);
  await target.evaluate((element: HTMLElement) => element.blur());
  const resting = await bands(page, target);
  const lines: Record<string, number> = {};
  for (const side of ['top', 'right', 'bottom', 'left'] as const)
    lines[side] = await contrastingLines(
      page,
      side,
      resting[side],
      focused[side],
    );
  // Restore keyboard focus for the next Tab.
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  return lines;
}

function weakSides(evidence: Record<string, Record<string, number>>) {
  return Object.entries(evidence).flatMap(([name, lines]) =>
    Object.entries(lines)
      .filter(([, count]) => count < 2)
      .map(([side, count]) => `${name} ${side}: ${count}`),
  );
}

const names = [
  'Row first',
  'Row middle',
  'Row last',
  'Column first',
  'Column middle',
  'Column last',
  'Stacked first',
  'Stacked middle',
  'Stacked last',
  'Before outline',
  'Outline between',
  'Destructive between',
  'After destructive',
];

async function measureAll(page: Page) {
  const evidence: Record<string, Record<string, number>> = {};
  for (const name of names) {
    await page.keyboard.press('Tab');
    const button = page.getByRole('button', { name, exact: true });
    evidence[name] = await indicator(page, button);
  }
  return evidence;
}

async function open(page: Page, forced: boolean) {
  await page.emulateMedia({ forcedColors: forced ? 'active' : 'none' });
  await page.goto('/?focus-adjacent');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

for (const forced of [false, true]) {
  const mode = forced ? 'forced colors' : 'standard colors';
  test(`the focus indicator stays visible between touching buttons (${mode})`, async ({
    page,
  }) => {
    await open(page, forced);
    const evidence = await measureAll(page);
    await test.info().attach('focus-adjacent', {
      body: JSON.stringify(evidence),
      contentType: 'application/json',
    });
    await page.keyboard.press('Shift+Tab');
    await test.info().attach('focus-adjacent-screenshot', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    expect(weakSides(evidence)).toEqual([]);
  });
}

// Known-invalid control: the translucent ring alone, as shipped before, merges
// with a touching primary button.
test('the adjacent focus check rejects the translucent ring alone', async ({
  page,
}) => {
  await open(page, false);
  await page.addStyleTag({
    content:
      '.ui-button:focus-visible { outline: none !important; box-shadow: var(--ui-focus-ring) !important; }',
  });
  expect(weakSides(await measureAll(page)).join()).toMatch(
    /Row middle left: 0/,
  );
});

test('a consumer --ui-focus-ring stays the topmost focus shadow', async ({
  page,
}) => {
  await open(page, false);
  await page.addStyleTag({
    content: ':root { --ui-focus-ring: 0 0 0 3px rgb(255, 0, 0); }',
  });
  await page.keyboard.press('Tab');
  const button = page.getByRole('button', { name: 'Row first' });
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS(
    'box-shadow',
    /^rgb\(255, 0, 0\) 0px 0px 0px 3px/,
  );
});
