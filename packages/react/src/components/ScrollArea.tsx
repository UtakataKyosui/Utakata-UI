import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type ScrollAreaNativeProps = Omit<
  ComponentPropsWithoutRef<'section'>,
  'role' | 'tabIndex' | 'aria-label' | 'aria-labelledby'
> & {
  /**
   * Hide the native scrollbar while keeping the area scrollable.
   *
   * @defaultValue 'auto'
   */
  scrollbar?: 'auto' | 'hidden';
  role?: never;
  tabIndex?: never;
} & (
    | { 'aria-label': string; 'aria-labelledby'?: never }
    | { 'aria-label'?: never; 'aria-labelledby': string }
  );

/**
 * Props for {@link ScrollArea}: native `section` props plus `scrollbar`.
 *
 * @remarks
 * An accessible name is required, as `aria-label` or `aria-labelledby`. `role`
 * and `tabIndex` are fixed by the component. Constrain the block size (for
 * example `maxBlockSize`) so vertical overflow scrolls.
 */
export type ScrollAreaProps = WithLismProps<ScrollAreaNativeProps>;

/**
 * A named, keyboard-focusable region that uses native browser scrolling.
 *
 * @remarks
 * Always in the Tab order so keyboard users can scroll it. With
 * `scrollbar="auto"` (default) the browser controls scrollbar visibility;
 * `scrollbar="hidden"` hides the bar but keeps native scrolling. Do not wrap a
 * data table (use Table.Container) or nest scroll regions. Prefer a visible
 * heading as the name.
 *
 * @example
 * ```tsx
 * <ScrollArea aria-label="Release notes" style={{ maxBlockSize: '12rem' }}>
 *   Long content
 * </ScrollArea>
 * ```
 */
export const ScrollArea = withLism(
  forwardRef<HTMLElement, ScrollAreaNativeProps>(function ScrollArea(
    { className, scrollbar = 'auto', ...props },
    ref,
  ) {
    return (
      <section
        {...props}
        ref={ref}
        data-scrollbar={scrollbar}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be keyboard focusable to scroll it.
        tabIndex={0}
        className={withClassName('ui-scroll-area', className)}
      />
    );
  }),
);
