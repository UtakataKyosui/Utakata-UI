import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  type SVGProps,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react';
import {
  type ChartSeries,
  chartManifest,
} from '../metadata/components/Chart.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type ChartPartProps<Tag extends 'figcaption' | 'p' | 'ul'> = WithLismProps<
  Omit<ComponentPropsWithoutRef<Tag>, 'className'> & { className?: string }
>;

/**
 * Props for {@link Chart}.Root: native `figure` props plus Lism props.
 *
 * @remarks
 * Root names itself from {@link Chart}.Caption and describes itself from
 * {@link Chart}.Description when they are rendered inside it. `role` is not
 * accepted, including through a spread. Explicit `aria-labelledby` or
 * `aria-describedby` passed here override the generated references.
 */
export type ChartRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'figure'>, 'className' | 'role'> & {
    className?: string;
    // Optional `never` members also reject the name when props arrive through a spread.
    role?: never;
  }
>;
/**
 * Props for {@link Chart}.Caption: native `figcaption` props plus Lism props.
 *
 * @remarks
 * The caption is the visible chart title and the figure's accessible name. An
 * `id` is generated unless you pass one.
 */
export type ChartCaptionProps = ChartPartProps<'figcaption'>;
/**
 * Props for {@link Chart}.Description: native `p` props plus Lism props.
 *
 * @remarks
 * State the main finding as text. Root references this paragraph as the
 * figure's description. An `id` is generated unless you pass one.
 */
export type ChartDescriptionProps = ChartPartProps<'p'>;
/**
 * Props for {@link Chart}.Legend: native `ul` props plus Lism props.
 *
 * @remarks
 * Put one {@link Chart}.LegendItem per series inside.
 */
export type ChartLegendProps = ChartPartProps<'ul'>;

/**
 * Props for {@link Chart}.Plot: native `div` props plus Lism props.
 *
 * @remarks
 * Exactly one of `aria-label` or `aria-labelledby` is required, as the plot is
 * exposed as a single named image. `role` and `tabIndex` are rejected by the
 * types, and Plot is not focusable.
 */
export type ChartPlotProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<'div'>,
    'className' | 'role' | 'tabIndex' | 'aria-label' | 'aria-labelledby'
  > & {
    className?: string;
    role?: never;
    tabIndex?: never;
  } & (
      | { 'aria-label': string; 'aria-labelledby'?: never }
      | { 'aria-label'?: never; 'aria-labelledby': string }
    )
>;

/**
 * Props for {@link Chart}.Marker: SVG props plus the required `series`.
 *
 * @remarks
 * The marker is decorative: `role`, `aria-*` naming, `aria-hidden`, `viewBox`,
 * `children` and focus props are not accepted, so the series name must be
 * visible text next to it. It is not wrapped with Lism props.
 */
export type ChartMarkerProps = Omit<
  SVGProps<SVGSVGElement>,
  | 'className'
  | 'children'
  | 'viewBox'
  | 'role'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-hidden'
  | 'focusable'
  | 'tabIndex'
> & {
  /** Series number. It selects both the color token and a distinct shape. */
  series: ChartSeries;
  className?: string;
};

/**
 * Props for {@link Chart}.LegendItem: native `li` props plus Lism props.
 *
 * @remarks
 * `series` and `children` (the visible series name) are required. The marker is
 * hidden from assistive technology, so the name is announced once.
 */
export type ChartLegendItemProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'li'>, 'className' | 'children'> & {
    className?: string;
    /** Series number shared with the plot; the marker shape identifies it without color. */
    series: ChartSeries;
    /** Visible series name. It is the item's only text alternative. */
    children: ReactNode;
  }
>;

/**
 * Props for {@link Chart}.Data: native `details` props plus Lism props.
 *
 * @remarks
 * `summary` is the visible text of the disclosure and `children` hold the data
 * table, typically a `Table.Container`. Every plotted value belongs in the table.
 */
export type ChartDataProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'details'>, 'className' | 'children'> & {
    className?: string;
    /** Visible text of the disclosure that reveals the data table. */
    summary: ReactNode;
    children: ReactNode;
  }
>;

type Register = (id: string | undefined) => void;
const RegistryContext = createContext<{
  caption: Register;
  description: Register;
}>({ caption: () => {}, description: () => {} });

/** Links a part's id to the figure for the life of the part. */
function useRegisteredId(kind: 'caption' | 'description', id?: string) {
  const generated = useId();
  const resolved = id ?? generated;
  const register = useContext(RegistryContext)[kind];
  useEffect(() => {
    register(resolved);
    return () => register(undefined);
  }, [register, resolved]);
  return resolved;
}

/** The `figure` that groups caption, description, plot, legend and data table. */
const Root = withLism(
  forwardRef<HTMLElement, ChartRootProps>(function ChartRoot(
    { className, ...props },
    ref,
  ) {
    const [captionId, setCaptionId] = useState<string | undefined>();
    const [descriptionId, setDescriptionId] = useState<string | undefined>();
    const registry = useMemo(
      () => ({ caption: setCaptionId, description: setDescriptionId }),
      [],
    );
    return (
      <RegistryContext.Provider value={registry}>
        <figure
          aria-labelledby={captionId}
          aria-describedby={descriptionId}
          {...props}
          ref={ref}
          className={withClassName('ui-chart', className)}
        />
      </RegistryContext.Provider>
    );
  }),
);

/** The visible chart title; Root references it as the figure's name. */
const Caption = withLism(
  forwardRef<HTMLElement, ChartCaptionProps>(function ChartCaption(
    { className, id, ...props },
    ref,
  ) {
    const captionId = useRegisteredId('caption', id);
    return (
      <figcaption
        {...props}
        id={captionId}
        ref={ref}
        className={withClassName('ui-chart__caption', className)}
      />
    );
  }),
);

/** A text summary of what the chart shows; Root references it as its description. */
const Description = withLism(
  forwardRef<HTMLParagraphElement, ChartDescriptionProps>(
    function ChartDescription({ className, id, ...props }, ref) {
      const descriptionId = useRegisteredId('description', id);
      return (
        <p
          {...props}
          id={descriptionId}
          ref={ref}
          className={withClassName('ui-chart__description', className)}
        />
      );
    },
  ),
);

/**
 * Holds any renderer. It is exposed as one named image, so everything inside
 * is presentational: keep interactive controls and essential values outside.
 */
const Plot = withLism(
  forwardRef<HTMLDivElement, ChartPlotProps>(function ChartPlot(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        role="img"
        className={withClassName('ui-chart__plot', className)}
      />
    );
  }),
);

const shapes: Record<ChartSeries, ReactNode> = {
  '1': <circle cx="6" cy="6" r="5" />,
  '2': <rect x="1" y="1" width="10" height="10" />,
  '3': <polygon points="6,0.5 11.5,11 0.5,11" />,
  '4': <polygon points="6,0.5 11.5,6 6,11.5 0.5,6" />,
  '5': <path d="M4 0.5h4v3.5h3.5v4H8v3.5H4V8H0.5V4H4z" />,
  '6': <circle cx="6" cy="6" r="4" fill="none" strokeWidth="2" />,
};

/** A decorative series marker; the series name is always visible text. */
const Marker = forwardRef<SVGSVGElement, ChartMarkerProps>(function ChartMarker(
  { className, series, ...props },
  ref,
) {
  return (
    <svg
      width="12"
      height="12"
      {...props}
      ref={ref}
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={withClassName(
        `ui-chart__marker ui-chart__marker--${series}`,
        className,
      )}
    >
      {shapes[series]}
    </svg>
  );
});

/** The `ul` listing the series shown in the plot. */
const Legend = withLism(
  forwardRef<HTMLUListElement, ChartLegendProps>(function ChartLegend(
    { className, children, ...props },
    ref,
  ) {
    return (
      <ul
        {...props}
        ref={ref}
        className={withClassName('ui-chart__legend', className)}
      >
        {children}
      </ul>
    );
  }),
);

/** One legend entry: a decorative series marker followed by the visible series name. */
const LegendItem = withLism(
  forwardRef<HTMLLIElement, ChartLegendItemProps>(function ChartLegendItem(
    { className, series, children, ...props },
    ref,
  ) {
    return (
      <li
        {...props}
        ref={ref}
        className={withClassName('ui-chart__legend-item', className)}
      >
        <Marker series={series} />
        <span>{children}</span>
      </li>
    );
  }),
);

/**
 * A native disclosure for the data table alternative. The summary is a
 * keyboard-operable control; put a `Table.Container` inside.
 */
const Data = withLism(
  forwardRef<HTMLDetailsElement, ChartDataProps>(function ChartData(
    { className, summary, children, ...props },
    ref,
  ) {
    return (
      <details
        {...props}
        ref={ref}
        className={withClassName('ui-chart__data', className)}
      >
        <summary className="ui-chart__data-summary">{summary}</summary>
        <div className="ui-chart__data-content">{children}</div>
      </details>
    );
  }),
);

type ChartSeriesMarker = (typeof chartManifest.seriesMarkers)[ChartSeries];

/**
 * The look of one series as CSS values, returned by {@link getChartSeries}.
 *
 * @remarks
 * `color` and `dash` are `var()` references, so CSS updates them when the theme
 * changes. They work in SVG attributes and CSS but not in a canvas context; use
 * {@link readChartTheme} there.
 */
export type ChartSeriesStyle = {
  /** `var(--ui-chart-series-N)`, for `stroke` and `fill`. */
  color: string;
  /** `var(--ui-chart-dash-N)`, for `strokeDasharray`. */
  dash: string;
  /** Name of the shape that {@link Chart}.Marker and the legend draw. */
  marker: ChartSeriesMarker;
};

/**
 * Resolved chart colors, dash patterns and duration, returned by
 * {@link readChartTheme}.
 *
 * @remarks
 * This is a snapshot. It does not change when the theme or a user preference
 * changes; read it again and redraw.
 */
export type ChartTheme = {
  /** Text color at the element, for axis labels and grid lines. */
  textColor: string;
  /** `--ui-chart-duration` in milliseconds; `0` under reduced motion. */
  duration: number;
  /** The look of every series. An empty `dash` array is a solid line. */
  series: Record<
    ChartSeries,
    { color: string; dash: number[]; marker: ChartSeriesMarker }
  >;
};

/**
 * Returns the color, dash pattern and marker shape of a series for an SVG
 * renderer, matching {@link Chart}.LegendItem with the same number.
 *
 * @remarks
 * It reads no DOM, so it can run during render and on the server. Use the
 * result inside {@link Chart}.Root, where forced colors replace the color
 * tokens. In SVG, draw data points with {@link Chart}.Marker or the shape named
 * by `marker`.
 *
 * @example
 * ```tsx
 * const visits = getChartSeries('1');
 * const line = (
 *   <polyline
 *     points="0,30 50,20 100,5"
 *     fill="none"
 *     stroke={visits.color}
 *     strokeDasharray={visits.dash}
 *   />
 * );
 * ```
 */
export function getChartSeries(series: ChartSeries): ChartSeriesStyle {
  return {
    color: `var(--ui-chart-series-${series})`,
    dash: `var(--ui-chart-dash-${series})`,
    marker: chartManifest.seriesMarkers[series],
  };
}

/** Parses a computed `<time>`; anything else means no animation. */
function milliseconds(value: string) {
  const match = /^([\d.]+)(ms|s)$/i.exec(value.trim());
  const time =
    Number(match?.[1]) * (match?.[2]?.toLowerCase() === 's' ? 1000 : 1);
  return Number.isFinite(time) ? time : 0;
}

/** Parses a computed dash list; `none` and invalid lists mean a solid line. */
function dashLengths(value: string) {
  const lengths = value
    .trim()
    .split(/[\s,]+/)
    .map((length) => Number(length.replace(/px$/i, '')));
  return lengths.every((length) => Number.isFinite(length) && length >= 0) &&
    lengths.some((length) => length > 0)
    ? lengths
    : [];
}

/**
 * Reads the chart tokens at `element` as concrete colors and numbers for a
 * canvas renderer.
 *
 * @remarks
 * Call it in an effect or event handler with an element rendered inside
 * {@link Chart}.Root, such as the canvas; it needs a connected element and
 * does not run on the server. Call it again and redraw when
 * `prefers-color-scheme`, `forced-colors` or `prefers-reduced-motion` changes,
 * and when the application switches its own theme. The library does not
 * observe these changes, size the canvas or destroy the renderer.
 *
 * @example
 * ```tsx
 * function drawVisits(canvas: HTMLCanvasElement) {
 *   const { series } = readChartTheme(canvas);
 *   const context = canvas.getContext('2d');
 *   if (!context) return;
 *   context.strokeStyle = series['1'].color;
 *   context.setLineDash(series['1'].dash);
 * }
 * ```
 */
export function readChartTheme(element: Element): ChartTheme {
  const computed = getComputedStyle(element);
  // Custom properties keep `light-dark()`, `color-mix()` and system colors as
  // written, so a hidden element resolves them through its `color`.
  const probe = element.ownerDocument.createElement('span');
  probe.style.cssText =
    'display: none; forced-color-adjust: none; transition: none';
  element.append(probe);
  const probeStyle = getComputedStyle(probe);
  const read = (series: ChartSeries) => {
    probe.style.color = `var(--ui-chart-series-${series})`;
    return {
      color: probeStyle.color,
      dash: dashLengths(computed.getPropertyValue(`--ui-chart-dash-${series}`)),
      marker: chartManifest.seriesMarkers[series],
    };
  };
  try {
    return {
      textColor: computed.color,
      duration: milliseconds(computed.getPropertyValue('--ui-chart-duration')),
      series: {
        '1': read('1'),
        '2': read('2'),
        '3': read('3'),
        '4': read('4'),
        '5': read('5'),
        '6': read('6'),
      },
    };
  } finally {
    probe.remove();
  }
}

/**
 * A dependency-free accessible shell for charts. It supplies the figure,
 * caption, description, series legend and data-table alternative; the
 * renderer inside `Chart.Plot` is the consumer's choice.
 *
 * @remarks
 * Compose `Root > Caption, Description, Plot, Legend > LegendItem, Data`. No
 * charting library is bundled. Series are told apart by marker shape and visible
 * text, never by color alone; draw data points with the same shape as the
 * series marker. Colors come from `--ui-chart-series-1` to `-6`, dash patterns
 * from `--ui-chart-dash-N`, and animation should read `--ui-chart-duration`,
 * which is `0s` under reduced motion. {@link getChartSeries} returns the colors
 * and dash patterns for SVG and {@link readChartTheme} resolves them for a
 * canvas. Turn off focusable elements and keyboard layers of the renderer.
 * Keep interactive controls outside Plot,
 * and do not leave a value available only in a hover tooltip.
 * Description quality and equality of the data table with the plotted values
 * stay the consumer's responsibility.
 *
 * @example
 * ```tsx
 * <Chart.Root>
 *   <Chart.Caption>Monthly visits</Chart.Caption>
 *   <Chart.Description>Visits rose from April to June.</Chart.Description>
 *   <Chart.Plot aria-label="Line chart of monthly visits">
 *     <svg viewBox="0 0 100 40">
 *       <polyline
 *         points="0,30 50,20 100,5"
 *         fill="none"
 *         stroke="var(--ui-chart-series-1)"
 *       />
 *     </svg>
 *   </Chart.Plot>
 *   <Chart.Legend>
 *     <Chart.LegendItem series="1">Visits</Chart.LegendItem>
 *   </Chart.Legend>
 *   <Chart.Data summary="Show data table">
 *     <p>Table.Container with the values goes here.</p>
 *   </Chart.Data>
 * </Chart.Root>
 * ```
 */
export const Chart = {
  Root,
  Caption,
  Description,
  Plot,
  Legend,
  LegendItem,
  Marker,
  Data,
};
