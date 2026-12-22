import { expect, type Locator, type Page, test } from '@playwright/test';

// Chromium only. The indicator is judged from rendered pixels: on each side of
// the control, at least one 1px line (within 5 CSS px outside and 8 px inside)
// must change by 3:1 or more, between unfocused and focused, along 95% of the
// side. Each component is rendered alone by `focus-contrast-fixture.tsx`.
// `forcedColors` is Chromium's emulation, not Windows high contrast mode.
test.use({ viewport: { width: 900, height: 900 } });

type Side = 'top' | 'right' | 'bottom' | 'left';
type Find = (page: Page) => Locator;
type Case = {
  name: string;
  page: string;
  target: Find;
  /** Box that carries the indicator when it is not the focused element. */
  surface?: Find;
  /** Element reached by Tab before `keys` move focus to the target. */
  from?: Find;
  keys?: string[];
  /** The target is not a Tab stop: focus it by script after `from`. */
  script?: boolean;
  /**
   * Sides where the indicator lies on an existing primary-colored area, so that
   * side does not change. The other three still must.
   */
  unchanged?: Side[];
  /** The same, for sides that only coincide in forced colors. */
  unchangedForced?: Side[];
};

const role =
  (role: Parameters<Page['getByRole']>[0], name: string): Find =>
  (page) =>
    page.getByRole(role, { name, exact: true });
const css =
  (selector: string): Find =>
  (page) =>
    page.locator(selector).first();

const rangeStart = css('.ui-calendar__day[data-range-start]');
const focusedDay = css('.ui-calendar__day:focus');

const cases: Case[] = [
  {
    name: 'Field.Control',
    page: 'field-control',
    target: role('textbox', 'Name'),
  },
  {
    name: 'Dialog button',
    page: 'dialog',
    from: role('button', 'Open dialog'),
    keys: ['Enter'],
    target: role('button', 'Plain button'),
  },
  {
    name: 'Dialog link',
    page: 'dialog',
    from: role('button', 'Open dialog'),
    keys: ['Enter', 'Tab'],
    target: role('link', 'Help link'),
  },
  { name: 'Command input', page: 'command', target: css('.ui-command__input') },
  {
    name: 'Item link',
    page: 'item',
    target: role('link', 'Quarterly report'),
    surface: css('.ui-item:has(a)'),
  },
  {
    name: 'Item button',
    page: 'item',
    target: role('button', 'Open details'),
    surface: css('.ui-item:has(button)'),
  },
  {
    name: 'Table container',
    page: 'table',
    target: css('.ui-table-container'),
  },
  { name: 'Breadcrumb link', page: 'breadcrumb', target: role('link', 'Home') },
  { name: 'Pagination link', page: 'pagination', target: role('link', '2') },
  { name: 'Pagination current', page: 'pagination', target: role('link', '1') },
  {
    name: 'Chart data summary',
    page: 'chart',
    target: css('.ui-chart__data-summary'),
  },
  { name: 'Radio item', page: 'radio', target: css('.ui-radio-group__item') },
  {
    name: 'Select trigger',
    page: 'select',
    target: css('.ui-select__trigger'),
  },
  {
    name: 'Select trigger invalid',
    page: 'select-invalid',
    target: css('.ui-select__trigger'),
  },
  {
    name: 'Combobox input group',
    page: 'combobox',
    target: css('.ui-combobox__input'),
    surface: css('.ui-combobox__input-group'),
  },
  {
    name: 'Combobox clear',
    page: 'combobox',
    target: css('.ui-combobox__clear'),
    from: css('.ui-combobox__input'),
    script: true,
  },
  {
    name: 'Combobox trigger',
    page: 'combobox',
    target: css('.ui-combobox__trigger'),
    from: css('.ui-combobox__input'),
    script: true,
  },
  // The left of the thumb sits on the primary-colored part of the track; in
  // forced colors the rest of the track on the right is system-colored too.
  {
    name: 'Slider thumb',
    page: 'slider',
    target: css('.ui-slider__thumb input'),
    surface: css('.ui-slider__thumb'),
    unchanged: ['left'],
    unchangedForced: ['right'],
  },
  {
    name: 'Collapsible trigger',
    page: 'collapsible',
    target: role('button', 'Advanced settings'),
  },
  {
    name: 'Accordion trigger',
    page: 'accordion',
    target: role('button', 'Billing'),
  },
  { name: 'Tabs selected tab', page: 'tabs', target: role('tab', 'Profile') },
  {
    name: 'Tabs other tab',
    page: 'tabs',
    from: role('tab', 'Profile'),
    keys: ['ArrowRight'],
    target: role('tab', 'Billing'),
  },
  {
    name: 'Tabs vertical tab',
    page: 'tabs-vertical',
    target: role('tab', 'One'),
  },
  {
    name: 'Tabs panel',
    page: 'tabs',
    target: css('.ui-tabs__panel:not([hidden])'),
  },
  { name: 'Toggle', page: 'toggle', target: role('button', 'Plain') },
  { name: 'Toggle pressed', page: 'toggle', target: role('button', 'Pressed') },
  { name: 'Toggle outline', page: 'toggle', target: role('button', 'Outline') },
  {
    name: 'ToggleGroup between pressed',
    page: 'toggle-group',
    from: role('button', 'Left'),
    keys: ['ArrowRight'],
    target: role('button', 'Center'),
  },
  { name: 'Calendar nav', page: 'calendar', target: css('.ui-calendar__nav') },
  { name: 'Calendar range start', page: 'calendar', target: rangeStart },
  {
    name: 'Calendar day in range',
    page: 'calendar',
    from: rangeStart,
    keys: ['ArrowRight'],
    target: focusedDay,
  },
  {
    name: 'Calendar plain day',
    page: 'calendar',
    from: rangeStart,
    keys: ['ArrowDown'],
    target: focusedDay,
  },
  {
    name: 'Calendar selected day',
    page: 'calendar-single',
    target: css('.ui-calendar__day[data-selected]'),
  },
  {
    name: 'InputGroup input',
    page: 'input-group',
    target: role('textbox', 'Search'),
    surface: css('.ui-input-group'),
  },
  {
    name: 'Tooltip trigger',
    page: 'tooltip-trigger',
    target: role('button', 'Help'),
  },
  {
    name: 'HoverCard trigger',
    page: 'hover-card-trigger',
    target: role('link', 'Profile'),
  },
  {
    name: 'Popover trigger',
    page: 'popover',
    target: role('button', 'Options'),
  },
  {
    name: 'Popover input',
    page: 'popover',
    from: role('button', 'Options'),
    keys: ['Enter'],
    target: role('textbox', 'Name'),
  },
  {
    name: 'Popover popup',
    page: 'popover-empty',
    from: role('button', 'Details'),
    keys: ['Enter'],
    target: css('.ui-popover__popup'),
  },
  {
    name: 'DropdownMenu trigger',
    page: 'dropdown',
    target: role('button', 'Actions'),
  },
  {
    name: 'Menubar trigger',
    page: 'menubar',
    from: role('menuitem', 'File'),
    keys: ['ArrowRight'],
    target: role('menuitem', 'Edit'),
  },
  {
    name: 'NavigationMenu link',
    page: 'navigation-menu',
    target: role('link', 'Home'),
  },
  {
    name: 'NavigationMenu trigger',
    page: 'navigation-menu',
    target: role('button', 'Products'),
  },
  {
    name: 'NavigationMenu content link',
    page: 'navigation-menu',
    from: role('button', 'Products'),
    keys: ['Enter', 'Tab', 'Tab'],
    target: role('link', 'Icons'),
  },
  { name: 'Sidebar button', page: 'sidebar', target: role('link', 'Settings') },
  {
    name: 'Sidebar current button',
    page: 'sidebar',
    target: role('link', 'Overview'),
  },
  {
    name: 'Toast viewport',
    page: 'toast',
    keys: ['F6'],
    target: css('.ui-toast__viewport'),
  },
  {
    name: 'Toast',
    page: 'toast',
    keys: ['F6', 'Tab'],
    target: css('.ui-toast'),
  },
  {
    name: 'Toast action',
    page: 'toast',
    keys: ['F6', 'Tab', 'Tab'],
    target: css('.ui-toast__action'),
  },
  {
    name: 'Toast close',
    page: 'toast',
    keys: ['F6', 'Tab', 'Tab', 'Tab'],
    target: css('.ui-toast__close'),
  },
];

const hasFocus = (locator: Locator) =>
  locator.evaluate(
    (element) => element.contains(document.activeElement),
    undefined,
    { timeout: 500 },
  );

/** Moves focus with real keys. */
async function focus(page: Page, item: Case) {
  await page.getByRole('button', { name: 'Before case' }).focus();
  const first = item.from ?? (item.keys ? undefined : item.target);
  if (first) {
    // Composite widgets need one Tab; the rest sit a few stops further on.
    for (let tab = 0; tab < 8; tab++) {
      await page.keyboard.press('Tab');
      if (await hasFocus(first(page)).catch(() => false)) break;
    }
    await expect.poll(() => hasFocus(first(page))).toBe(true);
  }
  for (const key of item.keys ?? []) {
    await page.keyboard.press(key);
    // Popups move focus after they open.
    if (key === 'Enter')
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              !!document.activeElement?.closest(
                '[role="dialog"], .ui-navigation-menu__trigger',
              ),
          ),
        )
        .toBe(true);
  }
  if (item.script) await item.target(page).focus();
  await expect.poll(() => hasFocus(item.target(page))).toBe(true);
  await expect(page.locator(':focus-visible')).toHaveCount(1);
}

/** Lines per side that change by at least 3:1 along at least 95% of the side. */
function contrastingLines(
  page: Page,
  sources: [string, string],
  box: { x: number; y: number; width: number; height: number },
) {
  return page.evaluate(
    async ({ sources, box }) => {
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
      const changed = (x: number, y: number) => {
        const index = (y * first.width + x) * 4;
        const [low, high] = [
          luminance(first.data, index),
          luminance(second.data, index),
        ].sort((a, b) => a - b) as [number, number];
        return (high + 0.05) / (low + 0.05) >= 3;
      };
      // Skip rounded corners; they are not part of a straight side.
      const corner = Math.min(10, box.width / 4, box.height / 4);
      const sides = {
        top: { edge: box.y, out: -1, horizontal: true },
        right: { edge: box.x + box.width, out: 1, horizontal: false },
        bottom: { edge: box.y + box.height, out: 1, horizontal: true },
        left: { edge: box.x, out: -1, horizontal: false },
      };
      return Object.fromEntries(
        Object.entries(sides).map(([side, { edge, out, horizontal }]) => {
          const origin = horizontal ? box.x : box.y;
          const size = horizontal ? box.width : box.height;
          const start = Math.ceil(origin + corner);
          const end = Math.floor(origin + size - corner);
          let lines = 0;
          // Negative depth is inside the box, positive is outside it.
          for (let depth = -8; depth < 5; depth++) {
            const across = Math.round(edge) + (out === 1 ? depth : -depth - 1);
            if (
              across < 0 ||
              across >= (horizontal ? first.height : first.width)
            )
              continue;
            let count = 0;
            for (let along = start; along < end; along++)
              if (
                changed(
                  horizontal ? along : across,
                  horizontal ? across : along,
                )
              )
                count++;
            if (count / (end - start) >= 0.95) lines++;
          }
          return [side, lines];
        }),
      ) as Record<'top' | 'right' | 'bottom' | 'left', number>;
    },
    { sources, box },
  );
}

async function measure(page: Page, item: Case, style?: string) {
  await page.goto(`/?focus-contrast=${item.page}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.addStyleTag({
    content: `*, *::before, *::after { transition: none !important; animation: none !important; }${style ?? ''}`,
  });
  await focus(page, item);
  const surface = (item.surface ?? item.target)(page);
  // Keep the same element after blur, when a `:focus` locator stops matching.
  await surface.evaluate((element) =>
    element.setAttribute('data-measured', ''),
  );
  const measured = page.locator('[data-measured]');
  const snapshot = async () => {
    const box = await measured.boundingBox();
    if (!box) throw new Error(`No box: ${item.name}`);
    const x = Math.max(0, Math.floor(box.x) - 10);
    const y = Math.max(0, Math.floor(box.y) - 10);
    const png = await page.screenshot({
      clip: {
        x,
        y,
        width: Math.ceil(box.x + box.width) + 10 - x,
        height: Math.ceil(box.y + box.height) + 10 - y,
      },
      animations: 'disabled',
      caret: 'hide',
    });
    return { box, x, y, png: png.toString('base64') };
  };
  const focused = await snapshot();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  const resting = await snapshot();
  // The indicator takes no layout space.
  expect(resting.box, item.name).toEqual(focused.box);
  const lines = await contrastingLines(page, [resting.png, focused.png], {
    ...focused.box,
    x: focused.box.x - focused.x,
    y: focused.box.y - focused.y,
  });
  return { lines, screenshot: focused.png };
}

async function weakSides(
  page: Page,
  items: Case[],
  { forced = false, style }: { forced?: boolean; style?: string } = {},
) {
  const weak: string[] = [];
  for (const item of items) {
    const { lines, screenshot } = await measure(page, item, style);
    const unchanged = [
      ...(item.unchanged ?? []),
      ...(forced ? (item.unchangedForced ?? []) : []),
    ];
    await test.info().attach(`${item.name} ${JSON.stringify(lines)}`, {
      body: Buffer.from(screenshot, 'base64'),
      contentType: 'image/png',
    });
    for (const [side, count] of Object.entries(lines))
      if (count < 1 && !unchanged.includes(side as Side))
        weak.push(`${item.name} ${side}`);
  }
  return weak;
}

const groups = 5;
const size = Math.ceil(cases.length / groups);
for (const forced of [false, true]) {
  const mode = forced ? 'forced colors' : 'standard colors';
  for (let group = 0; group < groups; group++) {
    test(`focus indicators reach 3:1 (${mode}, ${group + 1}/${groups})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.emulateMedia({ forcedColors: forced ? 'active' : 'none' });
      const items = cases.slice(group * size, (group + 1) * size);
      expect(await weakSides(page, items, { forced })).toEqual([]);
    });
  }
}

const named = (...names: string[]) =>
  cases.filter((item) => names.includes(item.name));

// Known-invalid control: the translucent ring alone, as shipped before.
test('the focus contrast check rejects the translucent ring alone', async ({
  page,
}) => {
  const items = named('Toggle', 'Tabs selected tab', 'Select trigger');
  const weak = await weakSides(page, items, {
    style:
      ':focus-visible { outline: none !important; box-shadow: var(--ui-focus-ring) !important; }',
  });
  expect(weak).toHaveLength(items.length * 4);
});

// Known-invalid control: an outer outline is clipped by the scrolling sidebar.
test('the focus contrast check rejects a clipped outline', async ({ page }) => {
  const weak = await weakSides(page, named('Sidebar button'), {
    style:
      '.ui-sidebar__menu-button:focus-visible { outline-offset: 2px !important; }',
  });
  expect(weak).toContain('Sidebar button left');
  expect(weak).toContain('Sidebar button right');
});

test('a consumer --ui-focus-ring still colors the focus shadow', async ({
  page,
}) => {
  await page.goto('/?focus-contrast=toggle');
  await page.addStyleTag({
    content: ':root { --ui-focus-ring: 0 0 0 3px rgb(255, 0, 0); }',
  });
  await focus(page, named('Toggle')[0] as Case);
  await expect(page.getByRole('button', { name: 'Plain' })).toHaveCSS(
    'box-shadow',
    'rgb(255, 0, 0) 0px 0px 0px 3px',
  );
});
