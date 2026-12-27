import {
  Button,
  Chart,
  type ChartSeries,
  getChartSeries,
  readChartTheme,
  Table,
} from '@utakata-ui/react';
import { useEffect, useRef, useState } from 'react';

// 描画、説明、データ表は同じ配列から作ります。
const allRows = [
  { month: '1月', web: 120, app: 60 },
  { month: '2月', web: 150, app: 80 },
  { month: '3月', web: 140, app: 110 },
  { month: '4月', web: 180, app: 130 },
  { month: '5月', web: 210, app: 125 },
  { month: '6月', web: 240, app: 170 },
];
type Row = (typeof allRows)[number];
const lines = [
  { key: 'web', series: '1' },
  { key: 'app', series: '2' },
] as const;

// この例で使う2系列の形です。系列を増やすときは、markerの名前に合わせて形を加えます。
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
      // 画面の解像度に合わせた画素数で描き、座標はCSSピクセルで指定します。
      const ratio = window.devicePixelRatio;
      const { clientWidth: width, clientHeight: height } = canvas;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const step = (width - 64) / Math.max(rows.length - 1, 1);
      const x = (index: number) => 32 + index * step;
      const y = (value: number) => height - 40 - (value / 250) * (height - 56);

      // 文字の大きさは親要素の設定に合わせます。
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

    // 動きを減らす設定ではdurationが0になり、最初のフレームで描き終えます。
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
    // ズームや画面の移動で解像度が変わったら描き直します。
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

    // 監視と描画の予約をすべて止めます。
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

/** 凡例の文字の前に、描画と同じ破線を示します。 */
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
      <Chart.Caption>月別の訪問数</Chart.Caption>
      <Chart.Description>
        Webは{first.month}の{first.web}件から{last.month}の{last.web}
        件へ、アプリは
        {first.app}件から{last.app}件へ変わりました。
      </Chart.Description>
      {/* 操作はひとつの画像として伝わるPlotの外に置きます。 */}
      <Button
        variant="outline"
        onClick={() => setRows(isAll ? allRows.slice(-3) : allRows)}
      >
        {isAll ? '直近3か月を表示' : '6か月すべてを表示'}
      </Button>
      <Chart.Plot aria-label="Webとアプリの月別訪問数の折れ線グラフ">
        <VisitsCanvas rows={rows} />
      </Chart.Plot>
      <Chart.Legend>
        <Chart.LegendItem series="1">
          <LineSample series="1" /> Web（実線）
        </Chart.LegendItem>
        <Chart.LegendItem series="2">
          <LineSample series="2" /> アプリ（破線）
        </Chart.LegendItem>
      </Chart.Legend>
      <Chart.Data summary="データ表を表示">
        <Table.Container aria-label="月別の訪問数のデータ">
          <Table.Root>
            <Table.Caption>Webとアプリの月別訪問数</Table.Caption>
            <Table.Header>
              <Table.Row>
                <Table.Head scope="col">月</Table.Head>
                <Table.Head scope="col" data-align="end">
                  Web
                </Table.Head>
                <Table.Head scope="col" data-align="end">
                  アプリ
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
