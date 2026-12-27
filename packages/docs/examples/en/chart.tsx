import {
  Chart,
  type ChartSeries,
  getChartSeries,
  Table,
} from '@utakata-ui/react';

// The plot, description and data table use the same array.
const rows = [
  { month: 'April', web: 180, app: 130 },
  { month: 'May', web: 210, app: 125 },
  { month: 'June', web: 240, app: 170 },
];
const lines = [
  { key: 'web', series: '1' },
  { key: 'app', series: '2' },
] as const;

// Maps a value to the plot area.
const x = (index: number) => 20 + index * 140;
const y = (value: number) => 150 - (value / 250) * 140;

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

export default function ChartExample() {
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (!first || !last) return null;
  // Data points use the same shapes as the legend.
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
      <Chart.Caption>Monthly visits</Chart.Caption>
      <Chart.Description>
        Web visits went from {first.web} in {first.month} to {last.web} in{' '}
        {last.month}. App visits went from {first.app} to {last.app}.
      </Chart.Description>
      <Chart.Plot aria-label="Line chart of monthly web and app visits">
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
