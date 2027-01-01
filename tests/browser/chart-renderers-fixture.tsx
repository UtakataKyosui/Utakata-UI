import { useState } from 'react';
import ChartExample from '../../packages/docs/examples/en/chart.js';
import ChartCanvasExample from '../../packages/docs/examples/en/chart-canvas.js';
import {
  Button,
  Chart,
  getChartSeries,
  readChartTheme,
} from '../../packages/react/src/index.js';
import { componentManifest } from '../../packages/react/src/metadata/manifest.js';

/** Renders the published examples, so the checks cover what readers copy. */
export function ChartRenderersFixture() {
  const [mounted, setMounted] = useState(true);
  const [values, setValues] = useState('');
  return (
    <main className="layout-contract">
      <section aria-label="SVG renderer">
        <ChartExample />
      </section>
      <Button onClick={() => setMounted(!mounted)}>Toggle canvas</Button>
      <section aria-label="Canvas renderer">
        {mounted ? <ChartCanvasExample /> : null}
      </section>
      <section aria-label="All series">
        <Chart.Root>
          <Chart.Caption>All series</Chart.Caption>
          <Chart.Legend>
            {componentManifest.components.Chart.series.map((series) => (
              <Chart.LegendItem key={series} series={series}>
                <svg width="32" height="8" aria-hidden="true">
                  <line
                    x2="32"
                    y1="4"
                    y2="4"
                    stroke={getChartSeries(series).color}
                    strokeDasharray={getChartSeries(series).dash}
                  />
                </svg>
                Series {series}
              </Chart.LegendItem>
            ))}
          </Chart.Legend>
          <Button
            onClick={(event) => {
              const figure = event.currentTarget.closest('figure');
              if (figure) setValues(JSON.stringify(readChartTheme(figure)));
            }}
          >
            Read chart theme
          </Button>
          <output>{values}</output>
        </Chart.Root>
      </section>
    </main>
  );
}
