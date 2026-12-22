import { expect, type Page, test } from '@playwright/test';
import { measureRenderedColors } from './rendered-colors.js';

const rule = '[theme.unstyled-control-contrast]';

/** The stylesheet from the dark mode guide, without its --controls-bgc line. */
const guideCss = `
  :root {
    color-scheme: light dark;
    --ui-color-primary: light-dark(#2357c6, #9bb9ff);
    --ui-color-on-primary: light-dark(#fff, #101a30);
    --ui-color-surface: light-dark(#fff, #1c2432);
    --ui-color-text: light-dark(#1c2432, #f0f3f9);
    --ui-color-border: light-dark(#8993a5, #748099);
  }
  :root[data-theme="light"] { color-scheme: light; }
  :root[data-theme="dark"] { color-scheme: dark; }
`;

/** The page colors an application ends up with, by how it sets up its theme. */
const setups: { name: string; css?: string; theme?: 'light' | 'dark' }[] = [
  // The fixture's own body rule: page colors from the Utakata-UI tokens.
  { name: 'token page colors' },
  // styles.css only: Lism's light page, dark Utakata-UI surfaces in dark.
  {
    name: 'library stylesheet only',
    css: 'body { background: var(--base); color: var(--text); }',
  },
  { name: 'guide, system theme', css: guideCss },
  { name: 'guide, data-theme light', css: guideCss, theme: 'light' },
  { name: 'guide, data-theme dark', css: guideCss, theme: 'dark' },
];

const popups = ['dialog', 'alert', 'sheet', 'drawer', 'popover'];

async function open(page: Page, setup: (typeof setups)[number]) {
  await page.goto('/?unstyled-control');
  if (setup.css) await page.addStyleTag({ content: setup.css });
  if (setup.theme)
    await page.evaluate((theme) => {
      document.documentElement.dataset.theme = theme;
    }, setup.theme);
}

/** Text contrast and fill of every visible element matching `selector`. */
async function measure(page: Page, selector: string) {
  const colors = await measureRenderedColors(page, selector);
  const details = await page.locator(selector).evaluateAll((nodes) =>
    nodes.map((node) => ({
      name: node.getAttribute('data-control') ?? '',
      where: node.closest('section')?.ariaLabel ?? 'popup',
      fill: getComputedStyle(node).backgroundColor,
      scheme: document.documentElement.dataset.theme ?? '',
    })),
  );
  return details.map((detail, index) => ({
    ...detail,
    text: colors[index]?.text ?? 0,
  }));
}

test(`${rule} the guide's --controls-bgc covers application controls`, async ({
  page,
}, testInfo) => {
  await open(page, { name: 'variable', css: guideCss, theme: 'dark' });
  await page.addStyleTag({
    content: ':root { --controls-bgc: light-dark(#f2f2f3, #2b3445); }',
  });
  const results = await measure(page, '[data-control]');
  await testInfo.attach('controls-bgc-colors', {
    body: JSON.stringify(results, null, 2),
    contentType: 'application/json',
  });
  expect(results.filter((result) => result.text < 4.5)).toEqual([]);
});

for (const setup of setups) {
  test(`${rule} buttons without their own look stay readable: ${setup.name}`, async ({
    page,
    colorScheme,
  }, testInfo) => {
    await open(page, setup);
    const dark = (setup.theme ?? colorScheme) === 'dark';
    // The application's own button directly on the page is not Utakata-UI's.
    const library =
      'section:not([aria-label="On the page"]) [data-control], [data-control]:not([data-control="native button"])';
    const results = await measure(page, library);
    expect(results).toHaveLength(15);

    for (const popup of popups) {
      await page
        .getByRole('button', { name: `Open ${popup}`, exact: true })
        .click();
      const native = page.locator(`[data-control="native button in ${popup}"]`);
      await expect(native).toBeVisible();
      await page.mouse.move(0, 0);
      const selector = `[role$="dialog"] [data-control]`;
      await expect(page.locator(selector)).toHaveCount(2);
      results.push(...(await measure(page, selector)));
      await page.keyboard.press('Escape');
      await expect(native).toHaveCount(0);
    }

    await testInfo.attach('unstyled-control-colors', {
      body: JSON.stringify(results, null, 2),
      contentType: 'application/json',
    });
    expect(results.filter((result) => result.text < 4.5)).toEqual([]);
    // A light color scheme keeps Lism's fill unchanged.
    if (!dark)
      expect(new Set(results.map((result) => result.fill))).toEqual(
        new Set(['rgb(242, 242, 243)']),
      );
  });
}

test(`${rule} the measurement catches Lism's fixed fill under light text`, async ({
  page,
}, testInfo) => {
  await open(page, { name: 'invalid', css: guideCss, theme: 'dark' });
  await page.addStyleTag({
    content: '[data-control] { background-color: var(--base-2); }',
  });
  const results = await measure(page, '[data-control]');
  await testInfo.attach('known-invalid-colors', {
    body: JSON.stringify(results, null, 2),
    contentType: 'application/json',
  });
  expect(results.length).toBeGreaterThan(0);
  expect(results.every((result) => result.text < 4.5)).toBe(true);
});

test(`${rule} application styles still choose the fill`, async ({
  page,
}, testInfo) => {
  await page.goto('/?unstyled-control');
  const fill = (name: string) =>
    page
      .locator(`[data-own="${name}"]`)
      .evaluate((node) => getComputedStyle(node).backgroundColor);
  const fills = {
    button: await fill('render Button'),
    className: await fill('consumer class'),
    dialogClassName: await fill('consumer Dialog'),
    lismProps: await fill('Lism props'),
    lismVariable: await fill('Lism variable'),
  };
  await testInfo.attach('application-fills', {
    body: JSON.stringify(fills, null, 2),
    contentType: 'application/json',
  });
  // Button's solid variant keeps the primary token.
  const primary = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('div'));
    probe.style.background = 'var(--ui-color-primary)';
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  });
  expect(fills).toEqual({
    button: primary,
    className: 'rgb(0, 68, 0)',
    dialogClassName: 'rgb(0, 68, 0)',
    lismProps: 'rgb(255, 221, 0)',
    lismVariable: 'rgb(34, 0, 68)',
  });
  // An application's own button on its own page is left to the application.
  await expect(
    page.locator(
      'section[aria-label="On the page"] [data-control="native button"]',
    ),
  ).toHaveCSS('background-color', 'rgb(242, 242, 243)');
});
