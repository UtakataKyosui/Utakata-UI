import { expect, type Page, test } from '@playwright/test';
import { horizontalOverflow } from './overflow.js';

test.use({ viewport: { width: 640, height: 900 } });

const sizes = ['sm', 'md', 'lg'] as const;
const steps = [
  ['sm', 32],
  ['md', 44],
  ['lg', 48],
] as const;
// Components that share Button's size classes.
const shared = ['link', 'action', 'group-first', 'group-last'] as const;
// Line height and fonts differ between engines and CI images, so heights that
// follow the text are only compared with their token minimum and attached.
const raisedTokens =
  ':root { --ui-control-min-sm: 5rem; --ui-control-min-md: 5.5rem; --ui-control-min-lg: 6rem; }';

test.beforeEach(async ({ page }) => {
  await page.goto('/?control-sizing');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

const boxes = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-probe]')].map((element) => {
        const { width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return [
          element.getAttribute('data-probe') ?? '',
          {
            width,
            height,
            fontSize: style.fontSize,
            paddingBlock: style.paddingTop,
            paddingInline: style.paddingLeft,
            minHeight: style.minHeight,
            parent: element.parentElement?.getBoundingClientRect().width ?? 0,
          },
        ];
      }),
    ),
  );

async function attach(label: string, value: unknown) {
  await test.info().attach(label, {
    body: JSON.stringify(value),
    contentType: 'application/json',
  });
}

test('[button.control-size] Button sizes follow the control tokens and keep the 24px floor', async ({
  page,
}) => {
  const standard = await boxes(page);
  await attach('standard', standard);
  for (const [size, side] of steps) {
    expect(standard[`text-${size}`]?.minHeight).toBe(`${side}px`);
    expect(standard[`text-${size}`]?.height).toBeGreaterThanOrEqual(side);
    expect(standard[`square-${size}`]?.width).toBe(side);
    expect(standard[`square-${size}`]?.height).toBe(side);
  }
  // Tokens taller than any line of text decide the rendered height exactly.
  const raise = await page.addStyleTag({ content: raisedTokens });
  const raised = await boxes(page);
  await attach('token-raised', raised);
  for (const [size, side] of [
    ['sm', 80],
    ['md', 88],
    ['lg', 96],
  ] as const) {
    expect(raised[`text-${size}`]?.height).toBe(side);
    expect(raised[`control-${size}`]?.height).toBe(side);
    expect(raised[`square-${size}`]?.width).toBe(side);
    expect(raised[`square-${size}`]?.height).toBe(side);
  }
  await raise.evaluate((node) => (node as Element).remove());
  // A token far below the floor cannot shrink a target under 24 by 24.
  await page.addStyleTag({
    content:
      ':root { --ui-control-min-sm: 10px; --ui-control-min-md: 10px; --ui-control-min-lg: 10px; } .ui-button, .ui-field__control { line-height: 1 !important; font-size: 8px !important; }',
  });
  const floor = await boxes(page);
  await attach('token-floor', floor);
  for (const size of sizes) {
    expect(floor[`square-${size}`]?.width).toBe(24);
    expect(floor[`square-${size}`]?.height).toBe(24);
    expect(floor[`text-${size}`]?.minHeight).toBe('24px');
    expect(floor[`text-${size}`]?.height).toBeGreaterThanOrEqual(24);
    expect(floor[`text-${size}`]?.width).toBeGreaterThanOrEqual(24);
    expect(floor[`control-${size}`]?.minHeight).toBe('24px');
    expect(floor[`control-${size}`]?.height).toBeGreaterThanOrEqual(24);
  }
  // Known-invalid control: without the floor the same measurement fails.
  await page.addStyleTag({
    content:
      '.ui-button.ui-button--square { inline-size: 16px !important; block-size: 16px !important; min-height: 0 !important; }',
  });
  expect((await boxes(page))['square-md']?.height).toBeLessThan(24);
});

test('[button.control-size] the md token restores the v1 minimum', async ({
  page,
}) => {
  await page.addStyleTag({
    content: ':root { --ui-control-min-md: 2.5rem; }',
  });
  const restored = await boxes(page);
  await attach('v1-md', restored);
  expect(restored['square-md']?.width).toBe(40);
  expect(restored['square-md']?.height).toBe(40);
  expect(restored['icon-md']?.width).toBe(40);
  expect(restored['text-md']?.minHeight).toBe('40px');
  expect(restored['control-md']?.minHeight).toBe('40px');
});

test('[button.control-size] LinkButton, ActionButton and ButtonGroup follow the control tokens', async ({
  page,
}) => {
  const standard = await boxes(page);
  await attach('shared-standard', standard);
  for (const [size, minimum] of steps)
    for (const name of shared) {
      const probe = `${name}-${size}`;
      expect(standard[probe]?.minHeight, probe).toBe(`${minimum}px`);
      expect(standard[probe]?.height, probe).toBeGreaterThanOrEqual(minimum);
    }

  const restore = await page.addStyleTag({
    content: ':root { --ui-control-min-md: 2.5rem; }',
  });
  const restored = await boxes(page);
  await attach('shared-v1-md', restored);
  for (const name of shared)
    expect(restored[`${name}-md`]?.minHeight, name).toBe('40px');
  await restore.evaluate((node) => (node as Element).remove());

  const raise = await page.addStyleTag({ content: raisedTokens });
  const raised = await boxes(page);
  await attach('shared-token-raised', raised);
  for (const [size, side] of [
    ['sm', 80],
    ['md', 88],
    ['lg', 96],
  ] as const)
    for (const name of shared)
      expect(raised[`${name}-${size}`]?.height, `${name}-${size}`).toBe(side);
  await raise.evaluate((node) => (node as Element).remove());

  const lower = await page.addStyleTag({
    content:
      ':root { --ui-control-min-sm: 10px; --ui-control-min-md: 10px; --ui-control-min-lg: 10px; } .ui-button { line-height: 1 !important; font-size: 8px !important; }',
  });
  const floor = await boxes(page);
  await attach('shared-token-floor', floor);
  for (const size of sizes)
    for (const name of shared) {
      const probe = `${name}-${size}`;
      expect(floor[probe]?.minHeight, probe).toBe('24px');
      expect(floor[probe]?.height, probe).toBeGreaterThanOrEqual(24);
    }
  await lower.evaluate((node) => (node as Element).remove());

  // Known-invalid control: a fixed height detaches them from the tokens.
  await page.addStyleTag({
    content: `${raisedTokens} .ui-link-button, .ui-action-button, .ui-button-group > .ui-button { block-size: 30px !important; min-height: 0 !important; }`,
  });
  const detached = await boxes(page);
  for (const name of shared)
    expect(detached[`${name}-md`]?.height, name).toBe(30);
});

test('[button.control-size] ButtonGroup stays inside a 320px viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const measured = await boxes(page);
  await attach('long-group', measured['long-group']);
  expect(await horizontalOverflow(page)).toEqual([]);
  // Known-invalid control: a group that cannot wrap is detected.
  await page.addStyleTag({
    content:
      '.ui-button-group { flex-wrap: nowrap !important; max-inline-size: none !important; } .ui-button-group > .ui-button { flex: none; white-space: nowrap; }',
  });
  expect(await horizontalOverflow(page)).not.toEqual([]);
});

test('[icon-button.control-size] IconButton is square at every size', async ({
  page,
}) => {
  const standard = await boxes(page);
  await attach('icon', standard);
  for (const [size, side] of [
    ['sm', 32],
    ['md', 44],
    ['lg', 48],
  ] as const) {
    expect(standard[`icon-${size}`]?.width).toBe(side);
    expect(standard[`icon-${size}`]?.height).toBe(side);
  }
  // Text enlargement scales both axes together.
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  const large = await boxes(page);
  expect(large['icon-md']?.width).toBe(88);
  expect(large['icon-md']?.height).toBe(88);
});

test('[button.width-fill] fill takes the container and wraps; hug and Lism widths stay', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const measured = await boxes(page);
  await attach('widths', measured);
  const fill = measured.fill;
  expect(fill?.width).toBe(fill?.parent);
  // Wrapping: taller than the one-line Button next to it.
  const oneLine = measured.hug?.height ?? Number.POSITIVE_INFINITY;
  expect(fill?.height).toBeGreaterThan(oneLine);
  expect(measured['row-fill']?.height).toBeGreaterThan(oneLine);
  expect(measured['group-fill']?.width).toBeGreaterThan(200);
  expect(measured.hug?.width).toBeLessThan((measured.hug?.parent ?? 0) / 2);
  expect(measured['lism-w']?.width).toBe(160);
  expect(await horizontalOverflow(page)).toEqual([]);
  // Known-invalid control: an unwrapped label overflows and is detected.
  await page.addStyleTag({
    content:
      '.ui-button--fill { white-space: nowrap !important; overflow-wrap: normal !important; min-inline-size: max-content !important; }',
  });
  expect(await horizontalOverflow(page)).not.toEqual([]);
});

test('[field.control-size] Field.Control follows controlSize and the container width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const measured = await boxes(page);
  await attach('controls', measured);
  for (const [size, minimum, fontSize, paddingBlock, paddingInline] of [
    ['sm', 32, '14px', '4px', '8px'],
    ['md', 44, '16px', '8px', '12px'],
    ['lg', 48, '18px', '10px', '14px'],
  ] as const) {
    const control = measured[`control-${size}`];
    expect(control?.fontSize).toBe(fontSize);
    expect(control?.paddingBlock).toBe(paddingBlock);
    expect(control?.paddingInline).toBe(paddingInline);
    expect(control?.minHeight).toBe(`${minimum}px`);
    expect(control?.height).toBeGreaterThanOrEqual(minimum);
    expect(control?.width).toBe(control?.parent);
  }
  for (const probe of ['row-control', 'native-size', 'textarea'])
    expect(measured[probe]?.width, probe).toBe(measured[probe]?.parent);
  await expect(page.locator('[data-probe="native-size"]')).toHaveAttribute(
    'size',
    '20',
  );
  expect(measured['fixed-control']?.width).toBe(160);
  expect(measured.checkbox?.width).toBeLessThan(50);
  expect(measured.radio?.width).toBeLessThan(50);
  const notes = page.getByRole('textbox', { name: 'Notes' });
  await expect(notes).toHaveAccessibleDescription(
    /Shown to the team\. Notes are required\./,
  );
  await expect(notes).toHaveAttribute('aria-invalid', 'true');
  expect(await horizontalOverflow(page)).toEqual([]);
  await page.addStyleTag({
    content: '.ui-field__control { min-inline-size: 30rem !important; }',
  });
  expect(await horizontalOverflow(page)).not.toEqual([]);
});
