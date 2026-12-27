'use client';

import { Slider as BaseSlider } from '@base-ui/react/slider';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type SliderPartProps<T extends ElementType> = WithLismProps<
  ComponentPropsWithoutRef<T> & {
    className?: string;
  }
>;

// The accessible name and value text live on Base UI's hidden range input.
const thumbTarget = {
  name: 'Slider.Thumb',
  fix: 'Provide a Slider.Label, a Field.Label, aria-label, getAriaLabel or a valid aria-labelledby.',
};

/** Container that owns the value, range and orientation. */
const Root = withLism(
  forwardRef<HTMLDivElement, SliderPartProps<typeof BaseSlider.Root>>(
    function SliderRoot({ className, ...props }, ref) {
      return (
        <BaseSlider.Root
          {...props}
          ref={ref}
          className={withClassName('ui-slider', className)}
        />
      );
    },
  ),
);

/** Visible label that names the range input. */
const Label = withLism(
  forwardRef<HTMLDivElement, SliderPartProps<typeof BaseSlider.Label>>(
    function SliderLabel({ className, ...props }, ref) {
      return (
        <BaseSlider.Label
          {...props}
          ref={ref}
          className={withClassName('ui-slider__label', className)}
        />
      );
    },
  ),
);

/** Output element showing the current value; not a live region by default. */
const Value = withLism(
  forwardRef<HTMLOutputElement, SliderPartProps<typeof BaseSlider.Value>>(
    function SliderValue({ className, ...props }, ref) {
      return (
        <BaseSlider.Value
          {...props}
          ref={ref}
          className={withClassName('ui-slider__value', className)}
        />
      );
    },
  ),
);

/** Interactive area that receives pointer input. */
const Control = withLism(
  forwardRef<HTMLDivElement, SliderPartProps<typeof BaseSlider.Control>>(
    function SliderControl({ className, ...props }, ref) {
      return (
        <BaseSlider.Control
          {...props}
          ref={ref}
          className={withClassName('ui-slider__control', className)}
        />
      );
    },
  ),
);

/** Full-length rail the Thumb moves along. */
const Track = withLism(
  forwardRef<HTMLDivElement, SliderPartProps<typeof BaseSlider.Track>>(
    function SliderTrack({ className, ...props }, ref) {
      return (
        <BaseSlider.Track
          {...props}
          ref={ref}
          className={withClassName('ui-slider__track', className)}
        />
      );
    },
  ),
);

/** Filled part of the Track up to the Thumb. */
const Indicator = withLism(
  forwardRef<HTMLDivElement, SliderPartProps<typeof BaseSlider.Indicator>>(
    function SliderIndicator({ className, ...props }, ref) {
      return (
        <BaseSlider.Indicator
          {...props}
          ref={ref}
          className={withClassName('ui-slider__indicator', className)}
        />
      );
    },
  ),
);

/** Draggable handle holding the hidden `input type="range"`; render exactly one. */
const Thumb = withLism(
  forwardRef<HTMLDivElement, SliderPartProps<typeof BaseSlider.Thumb>>(
    function SliderThumb({ className, inputRef = null, ...props }, ref) {
      const accessibilityInputRef = useAccessibilityRef(thumbTarget, inputRef);
      return (
        <BaseSlider.Thumb
          {...props}
          ref={ref}
          inputRef={accessibilityInputRef}
          className={withClassName('ui-slider__thumb', className)}
        />
      );
    },
  ),
);

/**
 * A single-thumb slider for choosing a number in a range, built on Base UI
 * Slider.
 *
 * @remarks
 * Compose `Root > Label + Value + Control > Track > Indicator + Thumb` with one
 * Thumb; ranges are out of scope. Pass a number to `value`/`defaultValue`. Base
 * UI renders a hidden range input in the Thumb carrying `aria-valuenow`,
 * `aria-valuetext`, min and max, and handles keyboard operation. Use
 * `onValueCommitted` to act on the final value. The consumer provides the name
 * (Slider.Label, Field.Label, `aria-label`, `getAriaLabel` or a valid
 * `aria-labelledby`) and should show Slider.Value or provide value text rather
 * than convey the value by indicator position alone. When the bare number is not
 * understandable, set `format` on Root or `getAriaValueText` on Thumb.
 *
 * @defaultValue `min` 0, `max` 100, `step` 1, `largeStep` 10, `orientation` `horizontal`, `disabled` false.
 *
 * @example
 * ```tsx
 * <Slider.Root defaultValue={40}>
 *   <Slider.Label>Volume</Slider.Label>
 *   <Slider.Value />
 *   <Slider.Control>
 *     <Slider.Track>
 *       <Slider.Indicator />
 *       <Slider.Thumb />
 *     </Slider.Track>
 *   </Slider.Control>
 * </Slider.Root>
 * ```
 */
export const Slider = {
  Root,
  Label,
  Value,
  Control,
  Track,
  Indicator,
  Thumb,
};
