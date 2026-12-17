'use client';

import { Progress as BaseProgress } from '@base-ui/react/progress';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
  type ReactElement,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type ProgressPartProps<T extends ElementType> = Omit<
  ComponentPropsWithoutRef<T>,
  'className'
> & {
  className?: string;
};

/**
 * A progress bar must have a name. Use `label` for the visible label rendered
 * through Progress.Label, or name it with aria-label / aria-labelledby.
 */
export type ProgressAccessibilityProps =
  | {
      label: string | ReactElement;
      'aria-label'?: never;
      'aria-labelledby'?: never;
    }
  | { label?: never; 'aria-label': string; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

/**
 * `value: null` is indeterminate. Base UI also treats NaN and other non-finite
 * numbers as indeterminate and clamps finite values to `min`..`max`.
 */
export type ProgressRootProps = WithLismProps<
  Omit<
    ProgressPartProps<typeof BaseProgress.Root>,
    'aria-label' | 'aria-labelledby'
  > &
    ProgressAccessibilityProps
>;

/**
 * Props for {@link Progress}.Track: the bar that holds the Indicator.
 *
 * @remarks
 * Keep the Indicator inside the Track; the fill width is derived from the
 * Root's `value`, `min` and `max`.
 */
export type ProgressTrackProps = WithLismProps<
  ProgressPartProps<typeof BaseProgress.Track>
>;
/**
 * Props for {@link Progress}.Indicator: the fill that shows the current value.
 *
 * @remarks
 * Its width follows the clamped value; `value={null}` (indeterminate) is marked
 * with `data-indeterminate` and animated, or shown as a static pattern under
 * `prefers-reduced-motion`.
 */
export type ProgressIndicatorProps = WithLismProps<
  ProgressPartProps<typeof BaseProgress.Indicator>
>;
/**
 * Props for {@link Progress}.Label: visible text that names the progress bar.
 *
 * @remarks
 * Root's `label` prop renders this part for you. When placing it yourself, give
 * it an `id` and pass the same id as `aria-labelledby` on Root.
 */
export type ProgressLabelProps = WithLismProps<
  ProgressPartProps<typeof BaseProgress.Label>
>;
/**
 * Props for {@link Progress}.Value: visual value text.
 *
 * @remarks
 * The text is `aria-hidden`, so the value is not announced twice; the
 * progressbar itself exposes it. Announce completion separately if needed.
 */
export type ProgressValueProps = WithLismProps<
  ProgressPartProps<typeof BaseProgress.Value>
>;

const progressTarget = {
  name: 'Progress.Root',
  fix: 'Provide label, aria-label, or a valid aria-labelledby.',
};

/** Visible label that names the progress bar. */
const Label = withLism(
  forwardRef<HTMLSpanElement, ProgressLabelProps>(function ProgressLabel(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseProgress.Label
        {...props}
        ref={ref}
        className={withClassName('ui-progress__label', className)}
      />
    );
  }),
);

/** Progressbar container; requires `label`, `aria-label` or `aria-labelledby`. */
const Root = withLism(
  forwardRef<HTMLDivElement, ProgressRootProps>(function ProgressRoot(
    { className, label, children, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(progressTarget, ref);
    return (
      <BaseProgress.Root
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-progress', className)}
      >
        {label === undefined ? null : <Label>{label}</Label>}
        {children}
      </BaseProgress.Root>
    );
  }),
);

/** Bar that contains the Indicator. */
const Track = withLism(
  forwardRef<HTMLDivElement, ProgressTrackProps>(function ProgressTrack(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseProgress.Track
        {...props}
        ref={ref}
        className={withClassName('ui-progress__track', className)}
      />
    );
  }),
);

/** Fill whose width reflects the current value. */
const Indicator = withLism(
  forwardRef<HTMLDivElement, ProgressIndicatorProps>(function ProgressIndicator(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseProgress.Indicator
        {...props}
        ref={ref}
        className={withClassName('ui-progress__indicator', className)}
      />
    );
  }),
);

/** Visual value text. It is aria-hidden; the progressbar exposes the value. */
const Value = withLism(
  forwardRef<HTMLSpanElement, ProgressValueProps>(function ProgressValue(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseProgress.Value
        {...props}
        ref={ref}
        className={withClassName('ui-progress__value', className)}
      />
    );
  }),
);

/**
 * Shows determinate or indeterminate task progress, built on Base UI Progress.
 *
 * @remarks
 * Compose `Root > (Value) + Track > Indicator`. Root renders `role="progressbar"`
 * and needs a name via `label`, `aria-label` or `aria-labelledby` (a type error
 * otherwise). `value` is required: finite numbers are clamped to `min`..`max`
 * (defaults 0 and 100); `null` means unknown progress, not 0. No live region is
 * added; announce completion or errors with visible text yourself. Use Spinner
 * for short tasks without a measurable amount.
 *
 * @example
 * ```tsx
 * <Progress.Root value={45} label="Upload">
 *   <Progress.Value />
 *   <Progress.Track>
 *     <Progress.Indicator />
 *   </Progress.Track>
 * </Progress.Root>
 * ```
 */
export const Progress = { Root, Track, Indicator, Label, Value };
