import { expect, type Locator, type Page, test } from '@playwright/test';

// Chromium only: these tests move focus with the real Tab key and compare
// rendered pixels. `forcedColors` is Chromium's emulation of the media feature,
// not the Windows high contrast mode on a device.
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
          caret: 'hide',
        })
      ).toString('base64'),
    ]);
  return Object.fromEntries(shots) as Record<Side, string>;
}

// Share of each side, outside the control's border box, where focusing changed
// at least one pixel. A removed or clipped indicator leaves a side below 1.
function changedShare(page: Page, side: Side, before: string, after: string) {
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
      const horizontal = side === 'top' || side === 'bottom';
      const length = horizontal ? first.width : first.height;
      const depth = horizontal ? first.height : first.width;
      let changed = 0;
      for (let along = 0; along < length; along++) {
        for (let across = 0; across < depth; across++) {
          const x = horizontal ? along : across;
          const y = horizontal ? across : along;
          const index = (y * first.width + x) * 4;
          const difference = [0, 1, 2].reduce(
            (sum, channel) =>
              sum +
              Math.abs(
                (first.data[index + channel] ?? 0) -
                  (second.data[index + channel] ?? 0),
              ),
            0,
          );
          if (difference > 24) {
            changed++;
            break;
          }
        }
      }
      return changed / length;
    },
    { side, sources: [before, after] },
  );
}

async function expectIndicator(page: Page, target: Locator) {
  await expect(target).toBeFocused();
  // Reach the control again from the keyboard so both states share a scroll
  // position and the focused state is keyboard focus.
  await target.scrollIntoViewIfNeeded();
  const focused = await bands(page, target);
  await target.evaluate((element: HTMLElement) => element.blur());
  const resting = await bands(page, target);
  const shares: Record<string, number> = {};
  for (const side of ['top', 'right', 'bottom', 'left'] as const)
    shares[side] = await changedShare(page, side, resting[side], focused[side]);
  for (const [side, share] of Object.entries(shares))
    expect(
      share,
      `focus indicator on the ${side} side of ${await target.evaluate((node) => node.outerHTML.slice(0, 90))} ${JSON.stringify(shares)} ${JSON.stringify(await target.boundingBox())}`,
    ).toBeGreaterThan(0.95);
  return shares;
}

async function tabTo(page: Page, target: Locator) {
  for (let step = 0; step < 20; step++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((node) => node === document.activeElement))
      return;
  }
  throw new Error('Tab never reached the control');
}

// Restores keyboard focus after expectIndicator's blur.
async function refocus(page: Page, target: Locator) {
  await page.keyboard.press('Shift+Tab');
  await tabTo(page, target);
}

async function open(page: Page, forced: boolean) {
  await page.emulateMedia({ forcedColors: forced ? 'active' : 'none' });
  await page.goto('/?v2-reference=candidate');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

for (const forced of [false, true]) {
  const mode = forced ? 'forced colors' : 'standard colors';
  test(`candidate controls paint an unclipped keyboard focus indicator (${mode})`, async ({
    page,
  }) => {
    await open(page, forced);
    const evidence: Record<string, Record<string, number>> = {};
    const check = async (name: string, target: Locator) => {
      await tabTo(page, target);
      evidence[name] = await expectIndicator(page, target);
      await refocus(page, target);
    };
    await check('Control: name', page.getByRole('textbox', { name: '表示名' }));
    await check(
      'Button: save',
      page.getByRole('button', { name: '設定を保存' }),
    );
    await check(
      'Control: search',
      page.getByRole('textbox', { name: 'メンバー名で検索' }),
    );
    const trigger = page.getByRole('button', { name: 'Akari を編集' });
    await check('IconButton: edit', trigger);
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'メンバー名を編集' });
    await expect(
      dialog.getByRole('textbox', { name: 'メンバー名' }),
    ).toBeFocused();
    await check('Button: cancel', dialog.getByRole('button', { name: '取消' }));
    await check(
      'Button: submit',
      dialog.getByRole('button', { name: '変更を保存' }),
    );
    await check(
      'Control: dialog name',
      dialog.getByRole('textbox', { name: 'メンバー名' }),
    );
    await test.info().attach('focus-indicator', {
      body: JSON.stringify(evidence),
      contentType: 'application/json',
    });
  });

  for (const [problem, content] of [
    [
      'removed',
      '[data-candidate-size]:focus-visible { outline: none !important; box-shadow: none !important; }',
    ],
    [
      'clipped',
      '.ui-field:has([data-candidate-control]) { overflow: hidden; }',
    ],
  ] as const) {
    test(`the focus check rejects a ${problem} indicator (${mode})`, async ({
      page,
    }) => {
      await open(page, forced);
      await page.addStyleTag({ content });
      const input = page.getByRole('textbox', { name: '表示名' });
      await tabTo(page, input);
      await expect(expectIndicator(page, input)).rejects.toThrow(
        /focus indicator on the/,
      );
    });
  }
}

// WCAG 2.2 SC 2.5.8: at least 24x24, or a 24px circle on the target's centre
// that meets no other target and no other undersized target's circle.
function targetProblems(page: Page) {
  return page.evaluate(() => {
    const targets = [
      ...document.querySelectorAll('button, input, a[href], textarea, select'),
    ].map((element) => {
      const box = element.getBoundingClientRect();
      return {
        candidate: element.hasAttribute('data-candidate-size'),
        name:
          element.getAttribute('aria-label') ??
          element.textContent?.trim() ??
          '',
        box,
        small: box.width < 24 || box.height < 24,
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
      };
    });
    const problems: string[] = [];
    for (const [index, target] of targets.entries()) {
      if (!target.candidate) continue;
      for (const [other, neighbour] of targets.entries()) {
        if (other === index) continue;
        const a = target.box;
        const b = neighbour.box;
        const overlaps =
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom;
        if (overlaps) problems.push(`${target.name} overlaps`);
        if (!target.small) continue;
        const nearestX = Math.max(b.left, Math.min(target.x, b.right));
        const nearestY = Math.max(b.top, Math.min(target.y, b.bottom));
        if (
          Math.hypot(target.x - nearestX, target.y - nearestY) < 12 ||
          (neighbour.small &&
            Math.hypot(target.x - neighbour.x, target.y - neighbour.y) < 24)
        )
          problems.push(`${target.name} is undersized and crowded`);
      }
    }
    return {
      problems,
      candidates: targets
        .filter((target) => target.candidate)
        .map(({ name, box }) => ({
          name,
          width: box.width,
          height: box.height,
        })),
    };
  });
}

test('adjacent candidate controls keep 24px targets, and crowded small ones are rejected', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, false);
  const check = async (label: string, count: number) => {
    const { problems, candidates } = await targetProblems(page);
    expect(candidates).toHaveLength(count);
    for (const { width, height } of candidates) {
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    }
    expect(problems).toEqual([]);
    await test.info().attach(label, {
      body: JSON.stringify(candidates),
      contentType: 'application/json',
    });
  };
  // Two inputs, the save button and three edit buttons.
  await check('page-targets', 6);
  // The token cannot push a candidate below the 24px floor.
  await page.addStyleTag({
    content: ':root { --ui-control-min-md: 10px; }',
  });
  await check('token-floor-targets', 6);
  await page.addStyleTag({
    content:
      '[data-candidate-size] { min-block-size: 0 !important; block-size: 16px !important; min-inline-size: 0 !important; inline-size: 16px !important; padding: 0 !important; overflow: hidden; } [data-candidate-row] { gap: 0 !important; } .v2-reference-members { margin: 0; } .v2-reference-members li { padding: 0 !important; margin: 0 !important; height: 16px; }',
  });
  const { problems } = await targetProblems(page);
  expect(problems.join()).toMatch(/undersized and crowded/);
});
