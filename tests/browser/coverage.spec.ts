import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { coverage } from './coverage.js';

test('[coverage.public-configurations] every registered public axis is rendered, including variant × size', async ({
  page,
}) => {
  await page.goto('/');
  const measurements: unknown[] = [];
  for (const [component, entry] of Object.entries(coverage)) {
    // Edge placements exist only while a sheet is open, so this closed-state
    // visibility check cannot render them. sheet.placement-scroll opens every
    // side registered in the manifest and verifies it instead.
    const openOnlyAxes = new Set(['sides']);
    const axes = Object.entries(entry.axes).filter(
      ([axis]) => !openOnlyAxes.has(axis),
    );
    // Full Cartesian product for visual axes. State transitions are separate
    // rule tests; this does not claim every state × axis combination was run.
    let selectors: string[] = [entry.selector];
    for (const [axis, values] of axes) {
      selectors = selectors.flatMap((selector) =>
        (values as readonly (string | number)[]).map((value) =>
          axis === 'headingLevels'
            ? `${selector} h${value}`
            : axis === 'orientations'
              ? `${selector}[data-orientation="${value}"]`
              : `${selector}${entry.selector}--${value}`,
        ),
      );
    }
    for (const selector of axes.length ? selectors : []) {
      const locator = page.locator(selector).first();
      await expect(locator, `${component}: ${selector}`).toBeVisible();
      measurements.push({
        component,
        selector,
        rectangle: await locator.boundingBox(),
      });
    }
  }
  await expect(
    page.getByRole('button', { name: 'Unavailable', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Action unavailable', exact: true }),
  ).toBeDisabled();
  await expect(page.locator('.ui-separator[aria-hidden="true"]')).toHaveCount(
    1,
  );
  // Resizable handles are separators too; this counts only static Separators.
  await expect(page.locator('.ui-separator[role="separator"]')).toHaveCount(1);
  await test.info().attach('public-configurations-evidence', {
    body: JSON.stringify({ registry: coverage, measurements }),
    contentType: 'application/json',
  });
});

test('public configuration detector rejects a removed fixture', async ({
  page,
}) => {
  await page.goto('/');
  const selector = '.ui-button.ui-button--solid.ui-button--lg';
  await expect(page.locator(selector).first()).toBeVisible();
  await page.locator(selector).evaluateAll((nodes) => {
    for (const node of nodes) node.remove();
  });
  async function verifyFixture() {
    await expect(page.locator(selector)).toBeVisible({ timeout: 500 });
  }
  await expect(verifyFixture()).rejects.toThrow(/toBeVisible/);
});

type PublicValue = { prop: string; value: string };

/** Every value registered under `props` as rendered by this rule. */
const publicValues: PublicValue[] = Object.entries(coverage).flatMap(
  ([component, entry]) =>
    Object.entries('props' in entry ? entry.props : {}).flatMap(
      ([key, values]) =>
        Object.entries(values)
          .filter(([, check]) => check === 'coverage.public-props')
          .map(([value]) => ({ prop: `${component}.${key}`, value })),
    ),
);

const caseOf = (page: Page, { prop, value }: PublicValue) =>
  page.locator(`[data-prop="${prop}"][data-value="${value}"]`);

async function auditAxe(page: Page, name: string, selector: string) {
  const axe = await new AxeBuilder({ page }).include(selector).analyze();
  await test.info().attach(`${name}-axe`, {
    body: JSON.stringify(axe),
    contentType: 'application/json',
  });
  expect(axe.violations).toEqual([]);
  expect(axe.incomplete).toEqual([]);
}

/** The confirming button exists only while the dialog is open. */
async function verifyConfirmVariant(page: Page, root: Locator, value: string) {
  await root.getByRole('button').click();
  const dialog = page.getByRole('alertdialog', {
    name: `Apply the ${value} action?`,
  });
  await expect(
    dialog.getByRole('button', { name: 'Apply', exact: true }),
  ).toHaveClass(new RegExp(`ui-button--${value}( |$)`));
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await auditAxe(page, `confirm-dialog-${value}`, '[role="alertdialog"]');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
}

async function verifyScrollbar(page: Page, root: Locator, value: string) {
  const region = root.getByRole('region');
  await expect(region).toHaveCSS(
    'scrollbar-width',
    value === 'hidden' ? 'none' : 'auto',
    { timeout: 1000 },
  );
  // Hiding the bar must not remove keyboard scrolling.
  await region.focus();
  await page.keyboard.press('ArrowDown');
  await expect
    .poll(() => region.evaluate((node) => node.scrollTop))
    .toBeGreaterThan(0);
}

// How each prop shows its value: a class prefix or an attribute selector.
const rendered: Record<string, (value: string) => string> = {
  'Alert.Root.role': (value) => `.ui-alert[role="${value}"]`,
  'Alert.Feedback.role': (value) => `[role="${value}"] > .ui-alert`,
  'Alert.Feedback.variant': (value) => `.ui-alert--${value}`,
  'InputGroup.Button.variant': (value) => `.ui-button--${value}`,
  'InputGroup.Button.size': (value) => `.ui-button--${value}`,
  'Sidebar.Trigger.variant': (value) => `.ui-button--${value}`,
  'Sidebar.Trigger.size': (value) => `.ui-button--${value}`,
  'ScrollArea.scrollbar': (value) => `[data-scrollbar="${value}"]`,
  'TextField.type': (value) => `input[type="${value}"]`,
  'ToggleGroup.Item.variant': (value) => `.ui-toggle--${value}`,
  'ToggleGroup.Item.size': (value) => `.ui-toggle--${value}`,
  'ConfirmDialog.variant': () => 'button[aria-haspopup="dialog"]',
};

/** Returns the box of the element that shows the value. */
async function verifyPublicValue(page: Page, item: PublicValue) {
  const { prop, value } = item;
  const selector = rendered[prop];
  if (!selector) throw new Error(`No rendered check for ${prop}`);
  const root = caseOf(page, item);
  const element = root.locator(selector(value));
  await expect(element, `${prop}=${value}`).toBeVisible({ timeout: 1000 });
  if (prop === 'ConfirmDialog.variant')
    await verifyConfirmVariant(page, root, value);
  if (prop === 'ScrollArea.scrollbar') await verifyScrollbar(page, root, value);
  return element.boundingBox();
}

test('[coverage.public-props] every registered public prop value outside the axes is rendered and passes axe', async ({
  page,
}) => {
  await page.goto('/?public-props');
  await expect(
    page.getByRole('heading', { name: 'Public prop values' }),
  ).toBeVisible();
  expect(publicValues.length).toBeGreaterThan(0);
  await auditAxe(page, 'public-props', 'main');
  const measurements: unknown[] = [];
  for (const item of publicValues)
    measurements.push({
      ...item,
      rectangle: await verifyPublicValue(page, item),
    });
  await test.info().attach('public-props-evidence', {
    body: JSON.stringify(measurements),
    contentType: 'application/json',
  });
});

test('public prop detector rejects an ignored value, a missing fixture and a scrollbar that stays visible', async ({
  page,
}) => {
  await page.goto('/?public-props');
  const variant = { prop: 'InputGroup.Button.variant', value: 'destructive' };
  await verifyPublicValue(page, variant);
  await caseOf(page, variant)
    .locator('.ui-button')
    .evaluate((node) =>
      node.classList.replace('ui-button--destructive', 'ui-button--ghost'),
    );
  await expect(verifyPublicValue(page, variant)).rejects.toThrow(/toBeVisible/);
  await caseOf(page, variant).evaluate((node) => node.remove());
  await expect(verifyPublicValue(page, variant)).rejects.toThrow(/toBeVisible/);
  await expect(
    verifyPublicValue(page, { prop: 'Unknown.prop', value: 'new' }),
  ).rejects.toThrow(/No rendered check/);
  const scrollbar = { prop: 'ScrollArea.scrollbar', value: 'hidden' };
  await page.addStyleTag({
    content: '.ui-scroll-area { scrollbar-width: auto !important; }',
  });
  await expect(verifyPublicValue(page, scrollbar)).rejects.toThrow(/toHaveCSS/);
});
