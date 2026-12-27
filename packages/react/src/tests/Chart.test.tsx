import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import JaChart from '../../../docs/examples/chart.js';
import JaChartCanvas from '../../../docs/examples/chart-canvas.js';
import EnChart from '../../../docs/examples/en/chart.js';
import EnChartCanvas from '../../../docs/examples/en/chart-canvas.js';
import {
  Chart,
  type ChartDataProps,
  type ChartLegendItemProps,
  type ChartMarkerProps,
  type ChartPlotProps,
  type ChartSeriesStyle,
  type ChartTheme,
  getChartSeries,
  readChartTheme,
} from '../components/Chart.js';
import {
  chartManifest,
  chartQualityRules,
} from '../metadata/components/Chart.js';
import { audit } from './audit.js';
import { chartChecks, VisitsChart } from './quality/Chart.checks.js';
import { expectAutomatedQuality } from './quality-helpers.js';

// Checked by pnpm typecheck: the plot needs a name and a series needs an identity.
const labelled: ChartPlotProps = { 'aria-label': 'Sales chart' };
const referenced: ChartPlotProps = { 'aria-labelledby': 'caption' };
// @ts-expect-error Chart.Plot requires aria-label or aria-labelledby.
const unnamed: ChartPlotProps = {};
// @ts-expect-error The image role is fixed.
const roleOverride: ChartPlotProps = { 'aria-label': 'x', role: 'none' };
// @ts-expect-error The plot is not a tab stop; put controls outside it.
const focusable: ChartPlotProps = { 'aria-label': 'x', tabIndex: 0 };
const spreadRoleProps = { 'aria-label': 'x', role: 'none' };
// @ts-expect-error Spreads cannot override the image role.
const spreadRole = <Chart.Plot {...spreadRoleProps} />;
const item: ChartLegendItemProps = { series: '2', children: 'Signups' };
// @ts-expect-error A legend item needs a series so a marker shape identifies it.
const itemNoSeries: ChartLegendItemProps = { children: 'Signups' };
// @ts-expect-error A legend item needs visible text.
const itemNoText: ChartLegendItemProps = { series: '1' };
// @ts-expect-error Only series 1 to 6 have a color token and a shape.
const itemBadSeries: ChartLegendItemProps = { series: '7', children: 'x' };
const marker: ChartMarkerProps = { series: '3', x: 4, y: 5 };
// @ts-expect-error A marker needs a series.
const markerNoSeries: ChartMarkerProps = {};
// @ts-expect-error The marker is decorative and cannot be named or exposed.
const markerLabel: ChartMarkerProps = { series: '1', 'aria-label': 'x' };
const data: ChartDataProps = { summary: 'Show data', children: 'table' };
// @ts-expect-error The data disclosure needs visible summary text.
const dataNoSummary: ChartDataProps = { children: 'table' };
// @ts-expect-error Chart.Root is a figure; its role is fixed.
const rootRole = <Chart.Root role="img" />;
// @ts-expect-error Only series 1 to 6 have a color, dash pattern and shape.
const lookBadSeries = () => getChartSeries('7');
// @ts-expect-error Series numbers are strings, as in Chart.LegendItem.
const lookNumber = () => getChartSeries(1);
// @ts-expect-error Canvas values need an element to resolve against.
const themeNoElement = () => readChartTheme();
const canvasDash = (theme: ChartTheme): number[] => theme.series['2'].dash;
// @ts-expect-error CSS dash references are not canvas dash lengths.
const cssDash = (style: ChartSeriesStyle): number[] => style.dash;
void [
  lookBadSeries,
  lookNumber,
  themeNoElement,
  canvasDash,
  cssDash,
  labelled,
  referenced,
  unnamed,
  roleOverride,
  focusable,
  spreadRole,
  item,
  itemNoSeries,
  itemNoText,
  itemBadSeries,
  marker,
  markerNoSeries,
  markerLabel,
  data,
  dataNoSummary,
  rootRole,
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Chart', () => {
  it('forwards refs and merges classNames on every part', () => {
    const refs = {
      root: createRef<HTMLElement>(),
      caption: createRef<HTMLElement>(),
      description: createRef<HTMLParagraphElement>(),
      plot: createRef<HTMLDivElement>(),
      legend: createRef<HTMLUListElement>(),
      item: createRef<HTMLLIElement>(),
      marker: createRef<SVGSVGElement>(),
      data: createRef<HTMLDetailsElement>(),
    };
    render(
      <Chart.Root ref={refs.root} className="c">
        <Chart.Caption ref={refs.caption} className="c">
          Title
        </Chart.Caption>
        <Chart.Description ref={refs.description} className="c">
          Summary
        </Chart.Description>
        <Chart.Plot ref={refs.plot} aria-label="Plot" className="c">
          <Chart.Marker ref={refs.marker} series="4" className="c" />
        </Chart.Plot>
        <Chart.Legend ref={refs.legend} className="c">
          <Chart.LegendItem ref={refs.item} series="3" className="c">
            Series
          </Chart.LegendItem>
        </Chart.Legend>
        <Chart.Data ref={refs.data} summary="Data" className="c">
          Table
        </Chart.Data>
      </Chart.Root>,
    );
    const expected = {
      root: ['FIGURE', 'ui-chart'],
      caption: ['FIGCAPTION', 'ui-chart__caption'],
      description: ['P', 'ui-chart__description'],
      plot: ['DIV', 'ui-chart__plot'],
      legend: ['UL', 'ui-chart__legend'],
      item: ['LI', 'ui-chart__legend-item'],
      data: ['DETAILS', 'ui-chart__data'],
    } as const;
    for (const [key, [tag, className]] of Object.entries(expected)) {
      const element = refs[key as keyof typeof expected].current;
      expect(element?.tagName).toBe(tag);
      expect(element).toHaveClass(className, 'c');
    }
    expect(refs.marker.current).toHaveClass(
      'ui-chart__marker',
      'ui-chart__marker--4',
      'c',
    );
  });

  it('references a description only while one is rendered', () => {
    const { rerender } = render(
      <Chart.Root>
        <Chart.Caption>Title</Chart.Caption>
      </Chart.Root>,
    );
    expect(screen.getByRole('figure')).not.toHaveAttribute('aria-describedby');
    rerender(
      <Chart.Root>
        <Chart.Caption>Title</Chart.Caption>
        <Chart.Description id="summary">Summary</Chart.Description>
      </Chart.Root>,
    );
    expect(screen.getByRole('figure')).toHaveAttribute(
      'aria-describedby',
      'summary',
    );
    rerender(
      <Chart.Root>
        <Chart.Caption>Title</Chart.Caption>
      </Chart.Root>,
    );
    expect(screen.getByRole('figure')).not.toHaveAttribute('aria-describedby');
  });

  it('renders one distinct shape per documented series', () => {
    const { container } = render(
      chartManifest.series.map((series) => (
        <Chart.Marker key={series} series={series} />
      )),
    );
    const shapes = [...container.querySelectorAll('svg')].map(
      (node) => node.innerHTML,
    );
    expect(shapes).toHaveLength(
      Object.keys(chartManifest.seriesMarkers).length,
    );
    expect(new Set(shapes).size).toBe(chartManifest.series.length);
  });

  it('returns the tokens and marker shape of every series without the DOM', () => {
    for (const series of chartManifest.series)
      expect(getChartSeries(series)).toEqual({
        color: `var(--ui-chart-series-${series})`,
        dash: `var(--ui-chart-dash-${series})`,
        marker: chartManifest.seriesMarkers[series],
      });
    const { color, dash } = getChartSeries('2');
    expect(
      renderToStaticMarkup(<path stroke={color} strokeDasharray={dash} />),
    ).toBe(
      '<path stroke="var(--ui-chart-series-2)" stroke-dasharray="var(--ui-chart-dash-2)"></path>',
    );
  });

  it('resolves chart tokens to canvas values and leaves the element unchanged', () => {
    const { container } = render(<canvas />);
    container.style.cssText = `color: rgb(1, 2, 3); --ui-chart-duration: .2s;
      --ui-chart-dash-1: none;
      --ui-chart-dash-2: 8 4; --ui-chart-dash-3: 2px, 3px;
      --ui-chart-dash-4: wide; --ui-chart-dash-5: 0 0;`;
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    const theme = readChartTheme(canvas);
    expect(theme.textColor).toBe('rgb(1, 2, 3)');
    expect(theme.duration).toBe(200);
    // jsdom does not resolve var() in color; chart.renderer-values checks it.
    expect(theme.series['1'].marker).toBe('circle');
    expect(
      chartManifest.series.map((series) => theme.series[series].dash),
    ).toEqual([[], [8, 4], [2, 3], [], [], []]);
    expect(canvas.childNodes).toHaveLength(0);
    // The result is a snapshot; a second call sees the new values.
    container.style.setProperty('--ui-chart-duration', '0s');
    expect(theme.duration).toBe(200);
    expect(readChartTheme(canvas).duration).toBe(0);
    container.style.setProperty('--ui-chart-duration', '150ms');
    expect(readChartTheme(canvas).duration).toBe(150);
    container.style.setProperty('--ui-chart-duration', 'soon');
    expect(readChartTheme(canvas).duration).toBe(0);
  });

  it.each([
    ['ja SVG', JaChart],
    ['en SVG', EnChart],
    ['ja canvas', JaChartCanvas],
    ['en canvas', EnChartCanvas],
  ])('gives every value of the %s example as text', async (_, Example) => {
    // jsdom has no canvas; browser tests cover the drawing.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const { container } = render(<Example />);
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(
      screen
        .getByRole('img')
        .querySelector('a, button, input, [tabindex], [role="application"]'),
    ).toBeNull();
    const verify = () => {
      const rows = within(screen.getByRole('table', { hidden: true }))
        .getAllByRole('row', { hidden: true })
        .slice(1);
      const description = container.querySelector('.ui-chart__description');
      for (const row of [rows[0], rows.at(-1)])
        for (const cell of row?.children ?? [])
          expect(description).toHaveTextContent(cell.textContent);
      return rows.length;
    };
    const count = verify();
    const period = screen.queryByRole('button');
    if (period) {
      fireEvent.click(period);
      expect(verify()).toBeLessThan(count);
    }
    expect((await audit(container)).violations).toEqual([]);
  });

  it('keeps the data table closed until the disclosure opens', () => {
    const { container } = render(<VisitsChart />);
    expect(container.querySelector('details')).not.toHaveAttribute('open');
  });

  it('passes all automated quality rules', async () => {
    const report = await expectAutomatedQuality(chartQualityRules, chartChecks);
    expect(report.complete).toBe(false);
  });
});
