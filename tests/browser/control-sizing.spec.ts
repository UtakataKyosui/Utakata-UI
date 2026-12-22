import { expect, type Page, test } from '@playwright/test';
import { horizontalOverflow } from './v2-overflow.js';

test.use({ viewport: { width: 640, height: 900 } });

const sizes = ['sm', 'md', 'lg'] as const;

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
            padding: style.padding,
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
  for (const [size, minimum, side, height] of [
    ['sm', 32, 32, 38],
    ['md', 44, 44, 46],
    ['lg', 48, 48, 54],
  ] as const) {
    expect(standard[`text-${size}`]?.minHeight).toBe(`${minimum}px`);
    expect(standard[`text-${size}`]?.height).toBe(height);
    expect(standard[`square-${size}`]?.width).toBe(side);
    expect(standard[`square-${size}`]?.height).toBe(side);
  }
  // A token far below the floor cannot shrink a target under 24 by 24.
  await page.addStyleTag({
    content:
      ':root { --ui-control-min-sm: 10px; --ui-control-min-md: 10px; --ui-control-min-lg: 10px; } .ui-button { line-height: 1 !important; font-size: 8px !important; }',
  });
  const floor = await boxes(page);
  await attach('token-floor', floor);
  for (const size of sizes) {
    expect(floor[`square-${size}`]?.width).toBe(24);
    expect(floor[`square-${size}`]?.height).toBe(24);
    expect(floor[`text-${size}`]?.minHeight).toBe('24px');
    expect(floor[`text-${size}`]?.height).toBeGreaterThanOrEqual(24);
    expect(floor[`text-${size}`]?.width).toBeGreaterThanOrEqual(24);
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
  expect(fill?.height).toBeGreaterThan(46);
  expect(measured['row-fill']?.height).toBeGreaterThan(46);
  expect(measured['group-fill']?.width).toBeGreaterThan(200);
  expect(measured.hug?.width).toBeLessThan(100);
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
  for (const [size, height, fontSize, padding] of [
    ['sm', 38, '14px', '4px 8px'],
    ['md', 46, '16px', '8px 12px'],
    ['lg', 50, '18px', '10px 14px'],
  ] as const) {
    const control = measured[`control-${size}`];
    expect(control?.fontSize).toBe(fontSize);
    expect(control?.padding).toBe(padding);
    expect(Math.abs((control?.height ?? 0) - height)).toBeLessThanOrEqual(1);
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
