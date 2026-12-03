import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { componentManifest } from '../../packages/react/src/metadata/manifest.js';

async function audit(page: Page, name: string, selector?: string) {
  const builder = new AxeBuilder({ page });
  if (selector) builder.include(selector);
  const results = await builder.analyze();
  await test.info().attach(name, {
    body: JSON.stringify(results, null, 2),
    contentType: 'application/json',
  });
  expect(results.violations).toEqual([]);
  expect(
    results.incomplete,
    'Axe checks requiring review remain unverified',
  ).toEqual([]);
}

test.beforeEach(async ({ page, browser }) => {
  await test.info().attach('environment', {
    body: JSON.stringify({
      browser: browser.version(),
      platform: process.platform,
      node: process.version,
      project: test.info().project.name,
    }),
    contentType: 'application/json',
  });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Accessibility fixtures' }),
  ).toBeVisible();
});

test('[baseline.rendered-axe] [theme.rendered-contrast] all button variants/sizes and field pass rendered axe checks', async ({
  page,
}) => {
  for (const variant of componentManifest.components.Button.variants) {
    for (const size of componentManifest.components.Button.sizes) {
      await expect(
        page.getByRole('button', { name: `${variant} ${size}`, exact: true }),
      ).toBeVisible();
    }
  }
  // IconButton names come from the required `label`, in every variant and size.
  for (const variant of componentManifest.components.IconButton.variants) {
    for (const size of componentManifest.components.IconButton.sizes) {
      await expect(
        page.getByRole('button', {
          name: `icon ${variant} ${size}`,
          exact: true,
        }),
      ).toBeVisible();
    }
  }
  await expect(
    page.getByRole('textbox', { name: 'Email' }),
  ).toHaveAccessibleDescription('Enter your contact email.');
  await audit(page, 'default-axe');
});

test('static display components expose names and orientation', async ({
  page,
}) => {
  const section = page.getByRole('region', { name: 'Static display' });
  await expect(
    section.getByRole('group', { name: 'Control and K' }),
  ).toBeVisible();
  const separator = section.getByRole('separator');
  await expect(separator).toHaveCount(1);
  await expect(separator).toHaveAttribute('aria-orientation', 'vertical');
  const box = await separator.boundingBox();
  expect(box?.height).toBeGreaterThan(0);
  expect(box?.width).toBeGreaterThan(0);
  await audit(
    page,
    'static-display-axe',
    'section[aria-label="Static display"]',
  );
});

test('[baseline.keyboard-focus] [dialog.browser-keyboard] keyboard activates buttons and dialog traps and restores focus', async ({
  page,
}) => {
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'solid sm', exact: true }),
  ).toBeFocused();
  const trigger = page.getByRole('button', { name: 'Open settings' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription('Update your preferences.');
  for (const key of ['Tab', 'Shift+Tab', 'Tab']) {
    await page.keyboard.press(key);
    await expect
      .poll(() =>
        dialog.evaluate((node) => node.contains(document.activeElement)),
      )
      .toBe(true);
  }
  // Audit the visible popup; background inertness is checked by keyboard above.
  await audit(page, 'dialog-axe', '[role="dialog"]');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Space');
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'Close settings' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('audit harness detects missing names and low contrast', async ({
  page,
}) => {
  // Deliberately invalid DOM is isolated from valid component fixtures and source lint.
  await page.evaluate(() => {
    const button = document.createElement('button');
    document.querySelector('main')?.append(button);
    const text = document.createElement('p');
    text.textContent = 'Unreadable example';
    text.style.cssText = 'color:#eee;background:#fff';
    document.querySelector('main')?.append(text);
  });
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map(({ id }) => id)).toEqual(
    expect.arrayContaining(['button-name', 'color-contrast']),
  );
});

async function forcedOutline(locator: ReturnType<Page['locator']>) {
  await expect(locator).toBeFocused();
  return locator.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
      shadow: style.boxShadow,
    };
  });
}

async function verifyForcedFocusOutlines(page: Page, forced = true) {
  await page.emulateMedia({ forcedColors: forced ? 'active' : 'none' });
  // Forced colors suppress box shadows, so each focus target needs an outline.
  const button = page.getByRole('button', { name: 'solid sm', exact: true });
  await button.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const buttonOutline = await forcedOutline(button);
  const field = page.getByRole('textbox', { name: 'Email', exact: true });
  await field.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const fieldOutline = await forcedOutline(field);
  await page.getByRole('button', { name: 'Open settings' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(dialog).toBeVisible();
  const inside = dialog.getByRole('button', { name: 'Close settings' });
  await inside.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const dialogOutline = await forcedOutline(inside);
  for (const outline of [buttonOutline, fieldOutline, dialogOutline]) {
    if (forced) {
      expect(outline.style, 'forced focus outline').toBe('solid');
      expect(
        outline.width,
        'forced focus outline width',
      ).toBeGreaterThanOrEqual(2);
    } else {
      expect(outline.shadow, 'standard focus ring').not.toBe('none');
    }
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await test.info().attach(`${forced ? 'forced' : 'standard'}-focus-evidence`, {
    body: JSON.stringify({ buttonOutline, fieldOutline, dialogOutline }),
    contentType: 'application/json',
  });
}

test('[baseline.forced-colors] [theme.focus-visibility] Button, Field control and Dialog descendants keep a focus outline in forced colors', async ({
  page,
}) => {
  await verifyForcedFocusOutlines(page, false);
  await verifyForcedFocusOutlines(page);
});

test('forced-colors focus detector rejects a removed Button outline', async ({
  page,
}) => {
  await page.addStyleTag({
    content:
      '.ui-button:focus-visible { outline: none !important; box-shadow: none !important; }',
  });
  await expect(verifyForcedFocusOutlines(page)).rejects.toThrow();
});
