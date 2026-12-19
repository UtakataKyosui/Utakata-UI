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
  // IconButton and ActionButton are named by their required `label`, and
  // LinkButtons are links named by their visible text, in every variant and size.
  for (const [component, role, prefix] of [
    ['IconButton', 'button', 'icon'],
    ['ActionButton', 'button', 'action'],
    ['LinkButton', 'link', 'link'],
  ] as const) {
    const { variants, sizes } = componentManifest.components[component];
    for (const name of variants.flatMap((variant) =>
      sizes.map((size) => `${prefix} ${variant} ${size}`),
    ))
      await expect(page.getByRole(role, { name, exact: true })).toBeVisible();
  }
  await expect(
    page.getByRole('textbox', { name: 'Email' }),
  ).toHaveAccessibleDescription('Enter your contact email.');
  // TextField generates the label, description and error relationships.
  for (const size of componentManifest.components.TextField.sizes) {
    await expect(
      page.getByRole('textbox', { name: `Text field ${size}`, exact: true }),
    ).toHaveAccessibleDescription('Used only for receipts.');
    const invalid = page.getByRole('textbox', {
      name: `Invalid text field ${size}`,
      exact: true,
    });
    await expect(invalid).toHaveAttribute('aria-invalid', 'true');
    await expect(invalid).toHaveAccessibleDescription(
      'Enter an address such as name@example.com.',
    );
    await expect(
      page.getByRole('textbox', {
        name: `Disabled text field ${size}`,
        exact: true,
      }),
    ).toBeDisabled();
  }
  // TextareaField generates the same relationships for a textarea.
  for (const size of componentManifest.components.TextareaField.sizes) {
    await expect(
      page.getByRole('textbox', {
        name: `Textarea field ${size}`,
        exact: true,
      }),
    ).toHaveAccessibleDescription('Up to 500 characters.');
    const invalid = page.getByRole('textbox', {
      name: `Invalid textarea field ${size}`,
      exact: true,
    });
    await expect(invalid).toHaveAttribute('aria-invalid', 'true');
    await expect(invalid).toHaveAccessibleDescription(
      'Write at least 10 characters.',
    );
    await expect(
      page.getByRole('textbox', {
        name: `Disabled textarea field ${size}`,
        exact: true,
      }),
    ).toBeDisabled();
  }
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

test('[action-button.browser-keyboard] ActionButton is a Tab stop that Enter and Space activate', async ({
  page,
}) => {
  await page
    .getByRole('button', { name: 'action link lg', exact: true })
    .focus();
  // The disabled ActionButton between them is skipped.
  await page.keyboard.press('Tab');
  const button = page.getByRole('button', { name: 'Add to cart', exact: true });
  await expect(button).toBeFocused();
  const presses = page.getByLabel('Action presses');
  await page.keyboard.press('Enter');
  await expect(presses).toHaveText('1');
  await page.keyboard.press('Space');
  await expect(presses).toHaveText('2');
});

test('[titled-dialog.browser-keyboard] TitledDialog traps focus and returns it on Escape and close', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Edit profile' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Edit profile' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription(
    'Changes are visible to your team.',
  );
  await expect
    .poll(() =>
      dialog.evaluate((node) => node.contains(document.activeElement)),
    )
    .toBe(true);
  for (const key of [
    'Tab',
    'Tab',
    'Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Shift+Tab',
  ]) {
    await page.keyboard.press(key);
    await expect
      .poll(() =>
        dialog.evaluate((node) => node.contains(document.activeElement)),
      )
      .toBe(true);
  }
  await audit(page, 'titled-dialog-axe', '[role="dialog"]');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Space');
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'Cancel editing' }).focus();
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
      color: style.outlineColor,
      visibleOutline:
        style.outlineStyle !== 'none' &&
        Number.parseFloat(style.outlineWidth) > 0 &&
        !isTransparent(style.outlineColor),
      visibleShadow: style.boxShadow.split(/,(?![^(]*\))/).some((layer) => {
        const lengths = (layer.match(/-?[\d.]+px/g) ?? []).map(
          Number.parseFloat,
        );
        const color = layer
          .replace(/-?[\d.]+px/g, '')
          .replace('inset', '')
          .trim();
        return (
          color !== '' &&
          !isTransparent(color) &&
          lengths.slice(2).some((length) => length > 0)
        );
      }),
    };
    function isTransparent(color: string) {
      const alpha =
        color.match(/rgba\([^)]*,\s*([\d.]+)\)/)?.[1] ??
        color.match(/\/\s*([\d.]+%?)\s*\)/)?.[1];
      return (
        color === 'transparent' ||
        (alpha !== undefined && Number.parseFloat(alpha) === 0)
      );
    }
  });
}

function iconButtons(page: Page) {
  const region = page.getByRole('region', { name: 'IconButton states' });
  const { variants, sizes } = componentManifest.components.IconButton;
  return variants.flatMap((variant) =>
    sizes.map((size) => {
      const name = `icon ${variant} ${size}`;
      return {
        name,
        button: region.getByRole('button', { name, exact: true }),
      };
    }),
  );
}

async function verifyIconButtonTargets(page: Page) {
  return verifyTargets(iconButtons(page));
}

async function verifyTargets(
  controls: { name: string; button: ReturnType<Page['locator']> }[],
) {
  const measurements = [];
  for (const { name, button } of controls) {
    await button.scrollIntoViewIfNeeded();
    const target = await button.evaluate((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      // Sample the center and the four edges of the minimum target.
      const points = [
        [0, 0],
        [-11.5, 0],
        [11.5, 0],
        [0, -11.5],
        [0, 11.5],
      ];
      const hits = points.map(([dx = 0, dy = 0]) =>
        node.contains(
          document.elementFromPoint(x + width / 2 + dx, y + height / 2 + dy),
        ),
      );
      return { width, height, hits };
    });
    expect(target.width, `${name} target width`).toBeGreaterThanOrEqual(24);
    expect(target.height, `${name} target height`).toBeGreaterThanOrEqual(24);
    expect(target.hits, `${name} target hit test`).toEqual(Array(5).fill(true));
    measurements.push({ name, ...target });
  }
  return measurements;
}

async function verifyIconButtonFocus(page: Page, forcedColors: boolean) {
  await page.emulateMedia({ forcedColors: forcedColors ? 'active' : 'none' });
  await page.getByRole('button', { name: 'Close notification' }).focus();
  const measurements = [];
  for (const { name, button } of iconButtons(page)) {
    await page.keyboard.press('Tab');
    const outline = await forcedOutline(button);
    if (forcedColors) {
      expect(outline.style, `${name} forced-colors outline`).toBe('solid');
      expect(
        outline.width,
        `${name} forced-colors outline width`,
      ).toBeGreaterThanOrEqual(2);
    } else {
      expect(outline.shadow, `${name} standard focus ring`).not.toBe('none');
    }
    measurements.push({ name, ...outline });
  }
  return measurements;
}

const iconButtonChecks = [
  {
    id: 'icon-button.target-size',
    check: verifyIconButtonTargets,
    invalid:
      '.ui-icon-button { width: 16px !important; min-width: 16px !important; }',
    failure: /icon solid sm target width/,
  },
  {
    id: 'icon-button.focus-visible',
    check: (page: Page) => verifyIconButtonFocus(page, false),
    invalid: '.ui-icon-button:focus-visible { box-shadow: none !important; }',
    failure: /icon solid sm standard focus ring/,
  },
  {
    id: 'icon-button.forced-colors-focus',
    check: (page: Page) => verifyIconButtonFocus(page, true),
    invalid:
      '@media (forced-colors: active) { .ui-icon-button:focus-visible { outline: none !important; } }',
    failure: /icon solid sm forced-colors outline/,
  },
];

function linkButtons(page: Page) {
  const region = page.getByRole('region', { name: 'LinkButton states' });
  const { variants, sizes } = componentManifest.components.LinkButton;
  return variants.flatMap((variant) =>
    sizes.map((size) => {
      const name = `link ${variant} ${size}`;
      return {
        name,
        button: region.getByRole('link', { name, exact: true }),
      };
    }),
  );
}

async function verifyLinkButtonFocus(page: Page, forcedColors: boolean) {
  await page.emulateMedia({ forcedColors: forcedColors ? 'active' : 'none' });
  const measurements = [];
  for (const { name, button } of linkButtons(page)) {
    // Reach each link with real Tab presses so :focus-visible applies.
    await button.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const outline = await forcedOutline(button);
    if (forcedColors) {
      expect(outline.style, `${name} forced-colors outline`).toBe('solid');
      expect(
        outline.width,
        `${name} forced-colors outline width`,
      ).toBeGreaterThanOrEqual(2);
    } else {
      expect(outline.shadow, `${name} standard focus ring`).not.toBe('none');
    }
    measurements.push({ name, ...outline });
  }
  return measurements;
}

const linkButtonChecks = [
  {
    id: 'link-button.target-size',
    check: (page: Page) => verifyTargets(linkButtons(page)),
    invalid:
      '.ui-link-button { height: 16px !important; min-height: 16px !important; padding-block: 0 !important; }',
    failure: /link solid sm target height/,
  },
  {
    id: 'link-button.focus-visible',
    check: (page: Page) => verifyLinkButtonFocus(page, false),
    invalid: '.ui-link-button:focus-visible { box-shadow: none !important; }',
    failure: /link solid sm standard focus ring/,
  },
  {
    id: 'link-button.forced-colors-focus',
    check: (page: Page) => verifyLinkButtonFocus(page, true),
    invalid:
      '@media (forced-colors: active) { .ui-link-button:focus-visible { outline: none !important; } }',
    failure: /link solid sm forced-colors outline/,
  },
];

for (const { id, check, invalid, failure } of linkButtonChecks) {
  test(`[${id}] verifies every variant and size`, async ({ page }) => {
    const measurements = await check(page);
    await test.info().attach(id, {
      body: JSON.stringify(measurements),
      contentType: 'application/json',
    });
  });

  test(`LinkButton rejects a broken ${id} fixture`, async ({ page }) => {
    await page.addStyleTag({ content: invalid });
    await expect(check(page)).rejects.toThrow(failure);
  });
}

for (const { id, check, invalid, failure } of iconButtonChecks) {
  test(`[${id}] verifies every enabled variant and size`, async ({ page }) => {
    const measurements = await check(page);
    await test.info().attach(id, {
      body: JSON.stringify(measurements),
      contentType: 'application/json',
    });
  });

  test(`IconButton rejects a broken ${id} fixture`, async ({ page }) => {
    await page.addStyleTag({ content: invalid });
    await expect(check(page)).rejects.toThrow(failure);
  });
}

async function verifyFocusOutlines(page: Page, forced: boolean) {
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
      expect(outline.visibleOutline, 'forced focus outline is painted').toBe(
        true,
      );
    } else {
      expect(outline.shadow, 'standard focus ring').not.toBe('none');
      expect(
        outline.visibleShadow || outline.visibleOutline,
        'standard focus ring is painted',
      ).toBe(true);
    }
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await test.info().attach(`${forced ? 'forced' : 'standard'}-focus-evidence`, {
    body: JSON.stringify({ buttonOutline, fieldOutline, dialogOutline }),
    contentType: 'application/json',
  });
}

test('[theme.focus-visibility] standard themes keep a keyboard focus ring', async ({
  page,
}) => {
  await verifyFocusOutlines(page, false);
});

test('[baseline.forced-colors] [theme.forced-colors-focus] forced colors keep a keyboard focus outline', async ({
  page,
}) => {
  await verifyFocusOutlines(page, true);
});

for (const forced of [false, true]) {
  test(`focus detector rejects a removed Button outline (forced colors: ${forced})`, async ({
    page,
  }) => {
    await page.addStyleTag({
      content:
        '.ui-button:focus-visible { outline: none !important; box-shadow: none !important; }',
    });
    await expect(verifyFocusOutlines(page, forced)).rejects.toThrow();
  });
}

const invisibleFocusFixtures = [
  {
    forced: false,
    content:
      '.ui-button:focus-visible { outline: none !important; box-shadow: 0 0 0 3px transparent !important; }',
  },
  {
    forced: true,
    content:
      '.ui-button:focus-visible { forced-color-adjust: none !important; outline-color: transparent !important; }',
  },
];

for (const { forced, content } of invisibleFocusFixtures) {
  test(`focus detector rejects an invisible Button indicator that keeps its CSS properties (forced colors: ${forced})`, async ({
    page,
  }) => {
    await page.addStyleTag({ content });
    await expect(verifyFocusOutlines(page, forced)).rejects.toThrow(
      /is painted/,
    );
  });
}
