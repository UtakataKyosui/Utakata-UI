import {
  Chart,
  type ChartSeries,
  getChartSeries,
  Table,
} from '@utakata-ui/react';

// 描画、説明、データ表は同じ配列から作ります。
const rows = [
  { month: '4月', web: 180, app: 130 },
  { month: '5月', web: 210, app: 125 },
  { month: '6月', web: 240, app: 170 },
];
const lines = [
  { key: 'web', series: '1' },
  { key: 'app', series: '2' },
] as const;

// 値を描画範囲へ写します。
const x = (index: number) => 20 + index * 140;
const y = (value: number) => 150 - (value / 250) * 140;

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

export default function ChartExample() {
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (!first || !last) return null;
  // 凡例と同じ形のマーカーでデータ点を示します。
  const dataPoints = lines.map(({ key, series }) =>
    rows.map((row, index) => (
      <Chart.Marker
        key={`${key}-${row.month}`}
        series={series}
        x={x(index) - 6}
        y={y(row[key]) - 6}
      />
    )),
  );
  return (
    <Chart.Root>
      <Chart.Caption>月別の訪問数</Chart.Caption>
      <Chart.Description>
        Webは{first.month}の{first.web}件から{last.month}の{last.web}
        件へ、アプリは
        {first.app}件から{last.app}件へ変わりました。
      </Chart.Description>
      <Chart.Plot aria-label="Webとアプリの月別訪問数の折れ線グラフ">
        <svg viewBox="0 0 320 160" aria-hidden="true">
          {lines.map(({ key, series }) => {
            const { color, dash } = getChartSeries(series);
            return (
              <polyline
                key={key}
                points={rows
                  .map((row, index) => `${x(index)},${y(row[key])}`)
                  .join(' ')}
                fill="none"
                stroke={color}
                strokeDasharray={dash}
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          {dataPoints}
        </svg>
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
