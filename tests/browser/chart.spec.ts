import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import type { ChartTheme } from '../../packages/react/src/index.js';
import { componentManifest } from '../../packages/react/src/metadata/manifest.js';
import {
  evaluateQuality,
  formatQualityReport,
} from '../../packages/react/src/metadata/quality.js';
import { measureRenderedColors } from './rendered-colors.js';

const section = 'section[aria-label="Chart states"]';
const markers = `${section} .ui-chart__legend .ui-chart__marker`;
let timeout = 5000;

test.beforeEach(() => {
  timeout = 5000;
});

function chart(page: Page) {
  const root = page.locator(section);
  return {
    root,
    before: root.getByRole('button', { name: 'Before chart' }),
    summary: root.getByText('Show data table'),
    details: root.locator('details.ui-chart__data'),
    table: root.getByRole('table', { name: 'Monthly visits by channel' }),
  };
}

/** Real Tab, Enter and Space: the data table is reachable and operable. */
async function verifyKeyboard(page: Page) {
  const { before, summary, details, table } = chart(page);
  await before.focus();
  await page.keyboard.press('Tab');
  await expect(summary, 'Tab reaches the summary').toBeFocused({ timeout });
  await expect(details).not.toHaveAttribute('open', '', { timeout });
  await expect(table).toBeHidden({ timeout });
  await page.keyboard.press('Enter');
  await expect(details, 'Enter opens').toHaveAttribute('open', '', {
    timeout,
  });
  await expect(table).toBeVisible({ timeout });
  await page.keyboard.press('Space');
  await expect(details, 'Space closes').not.toHaveAttribute('open', '', {
    timeout,
  });
  await expect(table).toBeHidden({ timeout });
  await page.keyboard.press('Space');
  await expect(table).toBeVisible({ timeout });
  // Leave the chart open state as found.
  await page.keyboard.press('Enter');
  await expect(table).toBeHidden({ timeout });
}

async function verifyFocusIndicator(page: Page, forcedColors: boolean) {
  const { before, summary } = chart(page);
  await before.focus();
  await page.keyboard.press('Tab');
  await expect(summary).toBeFocused({ timeout });
  const style = await summary.evaluate((node) => {
    const computed = getComputedStyle(node);
    return {
      boxShadow: computed.boxShadow,
      outlineStyle: computed.outlineStyle,
      outlineWidth: Number.parseFloat(computed.outlineWidth),
    };
  });
  if (forcedColors) {
    expect(style.outlineStyle, 'forced-colors outline').toBe('solid');
    expect(style.outlineWidth).toBeGreaterThanOrEqual(2);
  } else {
    expect(
      style.boxShadow !== 'none' ||
        (style.outlineStyle !== 'none' && style.outlineWidth > 0),
      'focus indicator',
    ).toBe(true);
  }
}

/** Series are told apart by shape, and the shapes are visible in the theme. */
async function verifyMarkers(page: Page, forcedColors: boolean) {
  const shapes = await page
    .locator(markers)
    .evaluateAll((nodes) => nodes.map((node) => node.innerHTML));
  expect(shapes).toHaveLength(componentManifest.components.Chart.series.length);
  expect(new Set(shapes).size, 'distinct marker shapes').toBe(shapes.length);
  const colors = await measureRenderedColors(page, markers);
  expect(colors).toHaveLength(shapes.length);
  for (const marker of colors) {
    expect(marker.width).toBeGreaterThan(0);
    expect(
      marker.text,
      'series color against the chart background',
    ).toBeGreaterThanOrEqual(3);
  }
  // Solid shapes must paint with the series color; the ring paints a stroke.
  const paint = await page.locator(markers).evaluateAll((nodes) =>
    nodes.map((node) => {
      const shape = node.firstElementChild as SVGElement;
      const style = getComputedStyle(shape);
      return {
        fill: style.fill,
        stroke: style.stroke,
        strokeWidth: Number.parseFloat(style.strokeWidth),
        color: getComputedStyle(node).color,
      };
    }),
  );
  for (const [index, item] of paint.entries()) {
    const ring = index === paint.length - 1;
    if (ring) {
      expect(item.fill, 'ring is hollow').toBe('none');
      expect(item.stroke, 'ring stroke').toBe(item.color);
      expect(item.strokeWidth).toBeGreaterThan(0);
    } else {
      expect(item.fill, 'solid shape paint').toBe(item.color);
    }
  }
  if (forcedColors)
    expect(
      new Set(paint.map((item) => item.color)).size,
      'forced colors use one system color',
    ).toBe(1);
}

/** The shared fixture grid widens at 200% text, so the viewport is checked only at normal size. */
async function verifyReflow(page: Page, insideViewport = true) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const geometry = await page.evaluate((selector) => {
    const root = document.querySelector<HTMLElement>(`${selector} .ui-chart`);
    const box = root?.getBoundingClientRect();
    const nodes = [
      ...(root?.querySelectorAll<HTMLElement>(
        '.ui-chart__caption, .ui-chart__description, .ui-chart__plot, .ui-chart__legend, .ui-chart__legend-item, .ui-chart__data-summary',
      ) ?? []),
    ];
    return {
      viewport: document.documentElement.clientWidth,
      right: box?.right ?? 0,
      outside: nodes.some(
        (node) => node.getBoundingClientRect().right > (box?.right ?? 0) + 1,
      ),
      clipped: nodes.some((node) => node.scrollWidth > node.clientWidth + 1),
    };
  }, section);
  if (insideViewport)
    expect(
      geometry.right,
      'chart stays inside the viewport',
    ).toBeLessThanOrEqual(geometry.viewport + 1);
  expect(geometry.outside, 'content outside chart').toBe(false);
  expect(geometry.clipped, 'clipped chart content').toBe(false);
}

async function verifyMotion(page: Page) {
  const read = () =>
    page
      .locator(`${section} .ui-chart`)
      .evaluate((node) =>
        getComputedStyle(node).getPropertyValue('--ui-chart-duration').trim(),
      );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await read(), 'default duration').not.toBe('0s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await read(), 'reduced-motion duration').toBe('0s');
}

test('[chart.keyboard-theme-motion] keyboard, series markers, theme, reflow and motion', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  const rules = componentManifest.components.Chart.qualityRules.filter(
    (rule) => rule.id === 'chart.keyboard-theme-motion',
  );
  const report = await evaluateQuality(rules, {
    'chart.keyboard-theme-motion': async () => {
      await page.locator(section).scrollIntoViewIfNeeded();
      const closed = await new AxeBuilder({ page }).include(section).analyze();
      await test.info().attach('chart-axe-closed', {
        body: JSON.stringify(closed),
        contentType: 'application/json',
      });
      expect(closed.violations).toEqual([]);
      expect(closed.incomplete).toEqual([]);
      await verifyMarkers(page, false);
      await verifyKeyboard(page);
      await verifyFocusIndicator(page, false);
      // Open state: the table is exposed and still passes rendered axe.
      await chart(page).summary.click();
      await expect(chart(page).table).toBeVisible({ timeout });
      const open = await new AxeBuilder({ page }).include(section).analyze();
      await test.info().attach('chart-axe-open', {
        body: JSON.stringify(open),
        contentType: 'application/json',
      });
      expect(open.violations).toEqual([]);
      expect(open.incomplete).toEqual([]);
      await chart(page).summary.click();
      await page.setViewportSize({ width: 320, height: 720 });
      await verifyReflow(page);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      await verifyReflow(page, false);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '';
      });
      await verifyMotion(page);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.emulateMedia({ forcedColors: 'active' });
      await verifyMarkers(page, true);
      await verifyFocusIndicator(page, true);
    },
  });
  await test.info().attach('chart-evidence', {
    body: JSON.stringify({
      browser: browser.version(),
      platform: process.platform,
      project: test.info().project.name,
      report,
    }),
    contentType: 'application/json',
  });
  expect(report.automatedPassed, formatQualityReport(report.results)).toBe(
    true,
  );
});

test('Chart detector rejects identical marker shapes', async ({ page }) => {
  await page.goto('/');
  await page.locator(markers).evaluateAll((nodes) => {
    for (const node of nodes) node.innerHTML = '<circle cx="6" cy="6" r="5" />';
  });
  await expect(verifyMarkers(page, false)).rejects.toThrow();
});

test('Chart detector rejects a low-contrast series color', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({
    content: `.ui-chart__marker--1 { --ui-chart-marker-color: color-mix(in srgb, var(--ui-color-surface) 90%, var(--ui-color-text)); }`,
  });
  await expect(verifyMarkers(page, false)).rejects.toThrow();
});

test('Chart detector rejects a vanished forced-colors focus ring', async ({
  page,
}) => {
  timeout = 1000;
  await page.goto('/');
  await page.addStyleTag({
    content: `${section} .ui-chart__data-summary:focus-visible { outline: none !important; box-shadow: none !important; }`,
  });
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(verifyFocusIndicator(page, true)).rejects.toThrow();
});

test('Chart detector rejects motion that ignores reduced motion', async ({
  page,
}) => {
  await page.goto('/');
  await page.addStyleTag({
    content: '.ui-chart { --ui-chart-duration: 200ms !important; }',
  });
  await expect(verifyMotion(page)).rejects.toThrow();
});

test('Chart detector rejects a summary that does not open the table', async ({
  page,
}) => {
  timeout = 1000;
  await page.goto('/');
  await page.locator(`${section} summary`).evaluate((node) => {
    node.addEventListener('click', (event) => event.preventDefault());
    node.addEventListener('keydown', (event) => event.preventDefault());
  });
  await expect(verifyKeyboard(page)).rejects.toThrow();
});

test('Chart detector rejects content that overflows at 320px', async ({
  page,
}) => {
  await page.goto('/');
  await page.addStyleTag({
    content: `${section} .ui-chart { inline-size: 600px !important; max-inline-size: none !important; }`,
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(verifyReflow(page)).rejects.toThrow();
});

const svgPlot = 'section[aria-label="SVG renderer"]';
const canvasPlot = 'section[aria-label="Canvas renderer"]';
const canvasSelector = `${canvasPlot} canvas`;

/** Counts canvas repaints and records how much of the plot each one reveals. */
async function openRenderers(page: Page) {
  await page.addInitScript(() => {
    const paints: number[] = [];
    Object.assign(window, { paints });
    const { rect } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.rect = function (x, y, width, height) {
      if (this.canvas.isConnected && this.canvas.clientWidth)
        paints.push(width / this.canvas.clientWidth);
      else paints.push(-1);
      rect.call(this, x, y, width, height);
    };
  });
  await page.goto('/?chart-renderers');
  await expect
    .poll(() => paints(page).then((all) => all.at(-1)), { timeout })
    .toBe(1);
}

function paints(page: Page) {
  return page.evaluate(
    () => (window as unknown as { paints: number[] }).paints,
  );
}

/** The SVG example draws each series like its legend item. */
async function verifySvg(page: Page) {
  const drawn = await page.locator(svgPlot).evaluate((root) => {
    const paint = (selector: string) =>
      [...root.querySelectorAll(selector)].map((node) => {
        const { stroke, strokeDasharray } = getComputedStyle(node);
        return { stroke, strokeDasharray };
      });
    const marker = (node: Element) => ({
      shape: node.innerHTML,
      color: getComputedStyle(node).color,
    });
    const legend = [
      ...root.querySelectorAll('.ui-chart__legend .ui-chart__marker'),
    ].map(marker);
    const points = [
      ...root.querySelectorAll('.ui-chart__plot .ui-chart__marker'),
    ].map(marker);
    return {
      lines: paint('.ui-chart__plot polyline'),
      samples: paint('.ui-chart__legend line'),
      legend,
      points,
    };
  });
  expect(drawn.lines).toHaveLength(2);
  expect(drawn.lines, 'line matches the legend sample').toEqual(drawn.samples);
  expect(drawn.lines.map((line) => line.stroke)).toEqual(
    drawn.legend.map((item) => item.color),
  );
  expect(new Set(drawn.lines.map((line) => line.strokeDasharray)).size).toBe(2);
  const perSeries = drawn.points.length / 2;
  expect(perSeries).toBeGreaterThan(1);
  drawn.points.forEach((point, index) => {
    expect(point, 'data point matches the legend marker').toEqual(
      drawn.legend[Math.floor(index / perSeries)],
    );
  });
}

/** Reads the canvas pixels: series color, dash gaps and marker shape. */
async function readCanvas(page: Page) {
  return page.locator(canvasPlot).evaluate((root) => {
    const canvas = root.querySelector('canvas');
    const context = canvas?.getContext('2d');
    if (!canvas || !context) throw new Error('Unverified: no canvas');
    const { clientWidth: width, clientHeight: height } = canvas;
    const ratio = canvas.width / width;
    // The first two rows of the example; the plot geometry is the example's.
    const rows = [...root.querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td')].map((cell) => Number(cell.textContent)),
    );
    const step = (width - 64) / (rows.length - 1);
    const at = (series: number, row: number) => ({
      x: 32 + row * step,
      y: height - 40 - ((rows[row]?.[series] ?? 0) / 250) * (height - 56),
    });
    const pixel = (x: number, y: number) => [
      ...context.getImageData(
        Math.floor(x * ratio),
        Math.floor(y * ratio),
        1,
        1,
      ).data,
    ];
    const legend = [
      ...root.querySelectorAll('.ui-chart__legend .ui-chart__marker'),
    ].map((node) => getComputedStyle(node).color);
    return legend.map((expected, series) => {
      const from = at(series, 0);
      const to = at(series, 1);
      let gaps = 0;
      // Between the two markers, transparent samples are dash gaps.
      for (let x = from.x + 7; x < to.x - 7; x += 0.5) {
        const y = from.y + ((to.y - from.y) * (x - from.x)) / step;
        if ((pixel(x, y)[3] ?? 0) < 64) gaps += 1;
      }
      const [red, green, blue, alpha] = pixel(from.x, from.y);
      return {
        expected,
        point: alpha === 255 ? `rgb(${red}, ${green}, ${blue})` : 'none',
        gaps,
        // A square fills its corner; a circle of the same size does not.
        corner: (pixel(from.x - 4.5, from.y - 4.2)[3] ?? 0) > 128,
      };
    });
  });
}

async function verifyCanvas(page: Page) {
  // A redraw follows the media change event, so allow it to arrive.
  await expect(async () => {
    const [first, second] = await readCanvas(page);
    expect(first?.point, 'series 1 color').toBe(first?.expected);
    expect(second?.point, 'series 2 color').toBe(second?.expected);
    expect(first?.gaps, 'series 1 is solid').toBe(0);
    expect(second?.gaps, 'series 2 is dashed').toBeGreaterThan(5);
    expect(first?.corner, 'series 1 is a circle').toBe(false);
    expect(second?.corner, 'series 2 is a square').toBe(true);
  }).toPass({ timeout });
}

/** readChartTheme equals what the browser paints for all six series. */
async function verifyTheme(page: Page) {
  const root = page.locator('section[aria-label="All series"]');
  await root.getByRole('button', { name: 'Read chart theme' }).click();
  const theme: ChartTheme = JSON.parse(
    (await root.locator('output').textContent()) ?? '',
  );
  const painted = await root.evaluate((node) => ({
    textColor: getComputedStyle(node.querySelector('figure') as Element).color,
    colors: [...node.querySelectorAll('.ui-chart__marker')].map(
      (marker) => getComputedStyle(marker).color,
    ),
    dashes: [...node.querySelectorAll('line')].map(
      (line) => getComputedStyle(line).strokeDasharray,
    ),
  }));
  const series = Object.values(theme.series);
  expect(theme.textColor).toBe(painted.textColor);
  expect(series.map((item) => item.color)).toEqual(painted.colors);
  expect(
    series.map((item) => item.dash.map((length) => `${length}px`).join(', ')),
  ).toEqual(painted.dashes.map((dash) => (dash === 'none' ? '' : dash)));
  expect(series.map((item) => item.marker)).toEqual(
    Object.values(componentManifest.components.Chart.seriesMarkers),
  );
  expect(await root.locator('figure > span').count(), 'leftover probe').toBe(0);
  return theme;
}

/** The backing store has one pixel per device pixel. */
async function verifyResolution(page: Page, ratio: number) {
  await expect(async () => {
    const size = await page.locator(canvasSelector).evaluate((node) => {
      const canvas = node as HTMLCanvasElement;
      return {
        backing: [canvas.width, canvas.height],
        css: [canvas.clientWidth, canvas.clientHeight],
      };
    });
    expect(size.css[0]).toBeGreaterThan(0);
    expect(size.backing).toEqual(
      size.css.map((length) => Math.round(length * ratio)),
    );
  }).toPass({ timeout });
}

/** After unmounting, no preference, size or resolution change repaints. */
async function verifyCleanup(page: Page, colorScheme: 'light' | 'dark') {
  await page.getByRole('button', { name: 'Toggle canvas' }).click();
  await expect(page.locator(canvasSelector)).toHaveCount(0);
  const settle = () =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(() => requestAnimationFrame(() => resolve()), 200);
        }),
    );
  const before = (await paints(page)).length;
  await page.emulateMedia({
    colorScheme: colorScheme === 'light' ? 'dark' : 'light',
    forcedColors: 'active',
    reducedMotion: 'reduce',
  });
  await page.setViewportSize({ width: 500, height: 600 });
  await settle();
  const all = await paints(page);
  expect(
    all.filter((paint) => paint < 0),
    'paints on a removed canvas',
  ).toHaveLength(0);
  expect(all.length, 'paints after unmount').toBe(before);
}

test('[chart.renderer-values] SVG and canvas follow the legend, theme and preferences', async ({
  page,
}, info) => {
  await openRenderers(page);
  const evidence: Record<string, unknown> = {};
  const verify = async (state: string) => {
    await verifySvg(page);
    await verifyCanvas(page);
    evidence[state] = await verifyTheme(page);
    return evidence[state] as ChartTheme;
  };
  const colors = (theme: ChartTheme) =>
    Object.values(theme.series).map((item) => item.color);
  const initial = await verify('initial');
  expect(initial.duration).toBe(200);
  const other = info.project.name.endsWith('dark') ? 'light' : 'dark';
  await page.emulateMedia({ colorScheme: other });
  const switched = await verify(`switched to ${other}`);
  expect(colors(switched)).not.toEqual(colors(initial));
  await page.emulateMedia({ forcedColors: 'active' });
  const forced = await verify('forced colors');
  expect(new Set(colors(forced)).size, 'one system color').toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await verify('reduced motion')).duration).toBe(0);
  await info.attach('chart-renderers-evidence', {
    body: JSON.stringify(evidence),
    contentType: 'application/json',
  });
});

test('Chart renderers keep focus, names and text outside the plot', async ({
  page,
}) => {
  await openRenderers(page);
  const root = page.locator(canvasPlot);
  const period = root.getByRole('button', {
    name: 'Show the last three months',
  });
  await period.focus();
  await page.keyboard.press('Tab');
  await expect(root.getByText('Show data table')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(root.getByRole('row')).toHaveCount(7);
  await period.focus();
  const before = (await paints(page)).length;
  await page.keyboard.press('Enter');
  await expect(root.getByRole('row')).toHaveCount(4);
  await expect(root.getByText(/in April to 240/)).toBeVisible();
  await expect
    .poll(async () => (await paints(page)).length)
    .toBeGreaterThan(before);
  await verifyCanvas(page);
  const axe = await new AxeBuilder({ page })
    .include(svgPlot)
    .include(canvasPlot)
    .analyze();
  expect(axe.violations).toEqual([]);
  expect(axe.incomplete).toEqual([]);
});

test('Chart canvas follows its size and the device pixel ratio', async ({
  page,
}) => {
  await openRenderers(page);
  await verifyResolution(page, 1);
  await page.setViewportSize({ width: 320, height: 720 });
  await verifyResolution(page, 1);
  await verifyCanvas(page);
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow, 'page overflow at 320px').toBeLessThanOrEqual(0);
  // Emulates a move to a dense screen; it is not a physical device check.
  // Chromium reports an emulated ratio only with a viewport change, so change
  // the height, which leaves the canvas size alone.
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setDeviceMetricsOverride', {
    width: 320,
    height: 700,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await verifyResolution(page, 2);
  await verifyCanvas(page);
});

test('Chart canvas animates by default and not under reduced motion', async ({
  page,
}) => {
  await openRenderers(page);
  expect(Math.min(...(await paints(page))), 'partial frames').toBeLessThan(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect.poll(async () => (await paints(page)).length).toBeGreaterThan(0);
  await verifyCanvas(page);
  expect(
    (await paints(page)).filter((paint) => paint > 0 && paint < 1),
    'no partial frames',
  ).toEqual([]);
});

test('Chart canvas stops drawing after it unmounts', async ({ page }, info) => {
  await openRenderers(page);
  await verifyCleanup(
    page,
    info.project.name.endsWith('dark') ? 'dark' : 'light',
  );
  await page.getByRole('button', { name: 'Toggle canvas' }).click();
  await verifyCanvas(page);
});

test('Chart renderer detector rejects a canvas that ignores theme changes', async ({
  page,
}, info) => {
  timeout = 1000;
  await page.addInitScript(() => {
    MediaQueryList.prototype.addEventListener = () => {};
  });
  await openRenderers(page);
  await verifyCanvas(page);
  await page.emulateMedia({
    colorScheme: info.project.name.endsWith('dark') ? 'light' : 'dark',
  });
  await expect(verifyCanvas(page)).rejects.toThrow('series 1 color');
});

test('Chart renderer detector rejects a line that differs from its legend', async ({
  page,
}) => {
  await openRenderers(page);
  await page.addStyleTag({
    content: `${svgPlot} polyline { stroke-dasharray: none; }`,
  });
  await expect(verifySvg(page)).rejects.toThrow('legend sample');
});

test('Chart renderer detector rejects a blurry canvas', async ({ page }) => {
  timeout = 1000;
  await page.addInitScript(() => {
    Object.defineProperty(window, 'devicePixelRatio', { value: 0.5 });
  });
  await openRenderers(page);
  await expect(verifyResolution(page, 1)).rejects.toThrow();
});

test('Chart renderer detector rejects listeners left after unmount', async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    AbortController.prototype.abort = () => {};
  });
  await openRenderers(page);
  await expect(
    verifyCleanup(page, info.project.name.endsWith('dark') ? 'dark' : 'light'),
  ).rejects.toThrow('paints on a removed canvas');
});
