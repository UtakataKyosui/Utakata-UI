import {
  Button,
  Chart,
  type ChartSeries,
  getChartSeries,
  readChartTheme,
  Table,
} from '@utakata-ui/react';
import { useEffect, useRef, useState } from 'react';

// The plot, description and data table use the same array.
const allRows = [
  { month: 'January', web: 120, app: 60 },
  { month: 'February', web: 150, app: 80 },
  { month: 'March', web: 140, app: 110 },
  { month: 'April', web: 180, app: 130 },
  { month: 'May', web: 210, app: 125 },
  { month: 'June', web: 240, app: 170 },
];
type Row = (typeof allRows)[number];
const lines = [
  { key: 'web', series: '1' },
  { key: 'app', series: '2' },
] as const;

// Shapes for the two series in this example. For more series, add a shape for each marker name.
function markerPath(marker: string, x: number, y: number) {
  const path = new Path2D();
  if (marker === 'square') path.rect(x - 5, y - 5, 10, 10);
  else path.arc(x, y, 5, 0, Math.PI * 2);
  return path;
}

function VisitsCanvas({ rows }: { rows: readonly Row[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const controller = new AbortController();
    const { signal } = controller;
    let theme = readChartTheme(canvas);
    let progress = 0;

    const paint = () => {
      // Match the pixels of the screen; coordinates stay in CSS pixels.
      const ratio = window.devicePixelRatio;
      const { clientWidth: width, clientHeight: height } = canvas;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const step = (width - 64) / Math.max(rows.length - 1, 1);
      const x = (index: number) => 32 + index * step;
      const y = (value: number) => height - 40 - (value / 250) * (height - 56);

      // Follow the text size of the surrounding elements.
      context.font = getComputedStyle(canvas).font;
      context.fillStyle = theme.textColor;
      context.textAlign = 'center';
      rows.forEach((row, index) => {
        context.fillText(row.month, x(index), height - 8, step);
      });

      context.beginPath();
      context.rect(0, 0, width * progress, height);
      context.clip();
      context.lineWidth = 2;
      for (const { key, series } of lines) {
        const { color, dash, marker } = theme.series[series];
        context.strokeStyle = color;
        context.fillStyle = color;
        context.setLineDash(dash);
        context.beginPath();
        rows.forEach((row, index) => {
          context.lineTo(x(index), y(row[key]));
        });
        context.stroke();
        rows.forEach((row, index) => {
          context.fill(markerPath(marker, x(index), y(row[key])));
        });
      }
    };
    const refresh = () => {
      theme = readChartTheme(canvas);
      paint();
    };

    // With reduced motion the duration is 0, so the first frame completes the plot.
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = Math.max(now - start, 0);
      progress = theme.duration > 0 ? Math.min(elapsed / theme.duration, 1) : 1;
      paint();
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    let frame = requestAnimationFrame(animate);

    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    for (const query of [
      '(prefers-color-scheme: dark)',
      '(forced-colors: active)',
      '(prefers-reduced-motion: reduce)',
    ])
      window.matchMedia(query).addEventListener('change', refresh, { signal });
    // Redraw when zooming or moving to another screen changes the resolution.
    const watchRatio = () => {
      window
        .matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
        .addEventListener(
          'change',
          () => {
            paint();
            watchRatio();
          },
          { once: true, signal },
        );
    };
    watchRatio();

    // Stop every observer, listener and scheduled frame.
    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [rows]);

  return (
    <canvas
      ref={canvasRef}
      style={{ display: 'block', inlineSize: '100%', blockSize: '14rem' }}
    />
  );
}

/** Shows the same dash pattern as the plot before the legend text. */
function LineSample({ series }: { series: ChartSeries }) {
  const { color, dash } = getChartSeries(series);
  return (
    <svg width="32" height="8" aria-hidden="true">
      <line
        x2="32"
        y1="4"
        y2="4"
        stroke={color}
        strokeDasharray={dash}
        strokeWidth="2"
      />
    </svg>
  );
}

export default function ChartCanvasExample() {
  const [rows, setRows] = useState<readonly Row[]>(allRows);
  const isAll = rows === allRows;
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (!first || !last) return null;
  return (
    <Chart.Root>
      <Chart.Caption>Monthly visits</Chart.Caption>
      <Chart.Description>
        Web visits went from {first.web} in {first.month} to {last.web} in{' '}
        {last.month}. App visits went from {first.app} to {last.app}.
      </Chart.Description>
      {/* Controls go outside the plot, which is exposed as one image. */}
      <Button
        variant="outline"
        onClick={() => setRows(isAll ? allRows.slice(-3) : allRows)}
      >
        {isAll ? 'Show the last three months' : 'Show all six months'}
      </Button>
      <Chart.Plot aria-label="Line chart of monthly web and app visits">
        <VisitsCanvas rows={rows} />
      </Chart.Plot>
      <Chart.Legend>
        <Chart.LegendItem series="1">
          <LineSample series="1" /> Web (solid line)
        </Chart.LegendItem>
        <Chart.LegendItem series="2">
          <LineSample series="2" /> App (dashed line)
        </Chart.LegendItem>
      </Chart.Legend>
      <Chart.Data summary="Show data table">
        <Table.Container aria-label="Monthly visits data">
          <Table.Root>
            <Table.Caption>Monthly web and app visits</Table.Caption>
            <Table.Header>
              <Table.Row>
                <Table.Head scope="col">Month</Table.Head>
                <Table.Head scope="col" data-align="end">
                  Web
                </Table.Head>
                <Table.Head scope="col" data-align="end">
                  App
                </Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map((row) => (
                <Table.Row key={row.month}>
                  <Table.Head scope="row">{row.month}</Table.Head>
                  <Table.Cell data-align="end">{row.web}</Table.Cell>
                  <Table.Cell data-align="end">{row.app}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.Container>
      </Chart.Data>
    </Chart.Root>
  );
}
