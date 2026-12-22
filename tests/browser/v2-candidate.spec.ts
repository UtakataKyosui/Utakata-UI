import { expect, test } from '@playwright/test';
import type { ComponentProps } from 'react';
import type { candidateControls } from './v2-candidate-controls.js';
import { horizontalOverflow } from './v2-overflow.js';

test('the CSS candidate uses the available width and preserves control targets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/?v2-reference=candidate');
  const search = page.getByRole('region', { name: 'メンバーの検索と編集' });
  const row = search.getByRole('listitem').first();
  const icon = row.getByRole('button');
  const name = row.getByText('Akari');
  const settings = page.getByRole('region', { name: 'ワークスペースの設定' });
  const action = settings.getByRole('button', { name: '設定を保存' });
  const input = settings.getByRole('textbox', { name: '表示名' });

  const iconBox = await icon.boundingBox();
  const nameBox = await name.boundingBox();
  expect(iconBox?.width).toBeGreaterThanOrEqual(44);
  expect(iconBox?.height).toBeGreaterThanOrEqual(44);
  expect(iconBox?.y).toBeGreaterThan(
    (nameBox?.y ?? 0) + (nameBox?.height ?? 0),
  );
  expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect((await input.boundingBox())?.height).toBeGreaterThanOrEqual(44);

  await page.setViewportSize({ width: 768, height: 800 });
  await expect
    .poll(async () => (await icon.boundingBox())?.x ?? 0)
    .toBeGreaterThan((await name.boundingBox())?.x ?? 0);

  await row.evaluate((element) => {
    const list = element.parentElement;
    if (list) list.style.container = 'results-list / inline-size';
  });
  await expect
    .poll(async () => (await icon.boundingBox())?.x ?? 0)
    .toBeGreaterThan((await name.boundingBox())?.x ?? 0);

  await search.evaluate((element) => (element.style.inlineSize = '12rem'));
  await expect
    .poll(async () => (await icon.boundingBox())?.x)
    .toEqual((await name.boundingBox())?.x);
  await search.evaluate((element) => {
    element.style.removeProperty('inline-size');
    element.style.containerType = 'normal';
  });
  await expect
    .poll(async () => (await icon.boundingBox())?.x)
    .toEqual((await name.boundingBox())?.x);
});

test('the candidate survives text enlargement, Portal and forced colors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/?v2-reference=candidate');
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  const trigger = page.getByRole('button', { name: 'Akari を編集' });
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'メンバー名を編集' });
  const input = dialog.getByRole('textbox', { name: 'メンバー名' });
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('min-block-size', '88px');
  expect(
    await dialog.evaluate((element) => element.scrollWidth),
  ).toBeLessThanOrEqual(
    await dialog.evaluate((element) => element.clientWidth),
  );
  await input.press('Escape');
  await expect(trigger).toBeFocused();
});

test('long names wrap in a right-to-left result row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/?v2-reference=candidate');
  await page
    .locator('main')
    .evaluate((element) => element.setAttribute('dir', 'rtl'));
  await page.getByRole('button', { name: 'Akari を編集' }).press('Enter');
  const input = page.getByRole('textbox', { name: 'メンバー名', exact: true });
  const longName = 'LongDisplayName'.repeat(14);
  await input.fill(longName);
  await input.press('Enter');
  await expect(
    page.getByRole('button', { name: `${longName} を編集` }),
  ).toBeFocused();
  expect(await horizontalOverflow(page)).toEqual([]);
});

type ButtonProps = ComponentProps<typeof candidateControls.Button>;
type IconProps = ComponentProps<typeof candidateControls.IconButton>;
type ControlProps = ComponentProps<typeof candidateControls.Control>;

const button: ButtonProps = { size: 'sm', width: 'fill' };
const icon: IconProps = { label: 'Edit member', icon: '✎', size: 'md' };
const control: ControlProps = { controlSize: 'lg', defaultValue: 'Akari' };
void [button, icon, control];

// @ts-expect-error A numeric width is outside the candidate Button contract.
const numericWidth: ButtonProps = { width: 320 };
const legacyWidth = { w: '20rem' };
// @ts-expect-error A spread cannot reintroduce an arbitrary Lism width.
const conflictingWidth: ButtonProps = { ...legacyWidth, width: 'fill' };
// @ts-expect-error An icon-only action requires an accessible label.
const unnamedIcon: IconProps = { icon: '✎' };
// @ts-expect-error The candidate exposes controlSize for semantic sizing.
const fieldHtmlSize: ControlProps = { size: 30 };
void [numericWidth, conflictingWidth, unnamedIcon, fieldHtmlSize];
