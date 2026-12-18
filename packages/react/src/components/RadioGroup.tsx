'use client';

import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { RadioGroupOrientation } from '../metadata/components/RadioGroup.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { useFormResetKey } from './formReset.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link RadioGroup}.Root: Base UI RadioGroup props plus Lism props and `orientation`.
 *
 * @remarks
 * The value belongs to Root: use `value` with `onValueChange` (controlled) or
 * `defaultValue` (uncontrolled), never per-item checked state. Set `name` to
 * submit the selected value with a form; uncontrolled groups return to
 * `defaultValue` on form reset, while a controlled value must be reset in the
 * form's `onReset` handler. The reset remounts the hidden input, so `inputRef`
 * is released for the old input and then attached to the new one; a callback
 * `inputRef` that returns a cleanup has the cleanup run once instead of being
 * called with `null`. The group needs an accessible name from `aria-label`
 * or an `aria-labelledby` that references visible text; development builds warn
 * when it is missing. Do not wrap the group in Field.Root with Field.Label.
 *
 * @defaultValue `orientation` is `'vertical'`, `disabled` is `false`, `required` is `false`.
 */
export type RadioGroupRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseRadioGroup>, 'className'> & {
    className?: string;
    /**
     * Layout only; Base UI arrow keys work in both directions.
     *
     * @defaultValue 'vertical'
     */
    orientation?: RadioGroupOrientation;
  }
>;

/**
 * Props for {@link RadioGroup}.Item: one radio option, identified by `value`.
 *
 * @remarks
 * Each item needs its own accessible name: visible text content is enough,
 * otherwise use `aria-label` or a valid `aria-labelledby`. Development builds
 * warn when it is missing. `disabled` items are skipped by arrow keys and are
 * never submitted.
 */
export type RadioGroupItemProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseRadio.Root>, 'className'> & {
    className?: string;
  }
>;

/**
 * Props for {@link RadioGroup}.Indicator: the visual mark inside an Item.
 *
 * @remarks
 * Kept mounted by default so the circle is always drawn, with a filled dot when
 * checked. Place it before the item's visible text; do not rely on its color
 * alone to convey selection.
 *
 * @defaultValue `keepMounted` is `true`.
 */
export type RadioGroupIndicatorProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseRadio.Indicator>, 'className'> & {
    className?: string;
  }
>;

const groupTarget = {
  name: 'RadioGroup.Root',
  fix: 'Provide aria-label or an aria-labelledby that references visible text.',
};

const itemTarget = {
  name: 'RadioGroup.Item',
  fix: 'Provide visible text content, aria-label or a valid aria-labelledby.',
  nameFromContent: true,
};

/** Group container (`role="radiogroup"`); owns the selected value and form submission. */
const Root = withLism(
  forwardRef<HTMLDivElement, RadioGroupRootProps>(function RadioGroupRoot(
    { className, orientation = 'vertical', inputRef, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(groupTarget, ref);
    // Form reset restores defaultValue; see useFormResetKey.
    const [resetKey, resetRef] = useFormResetKey(inputRef);
    return (
      <BaseRadioGroup
        {...props}
        key={resetKey}
        inputRef={resetRef}
        ref={accessibilityRef}
        data-orientation={orientation}
        className={withClassName(
          `ui-radio-group ui-radio-group--${orientation}`,
          className,
        )}
      />
    );
  }),
);

/** One radio option (`role="radio"`) that holds an Indicator and its visible label text. */
const Item = withLism(
  forwardRef<HTMLElement, RadioGroupItemProps>(function RadioGroupItem(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(itemTarget, ref);
    return (
      <BaseRadio.Root
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-radio-group__item', className)}
      />
    );
  }),
);

/** Circle that shows the item's state; draws a filled dot when the item is checked. */
const Indicator = withLism(
  forwardRef<HTMLSpanElement, RadioGroupIndicatorProps>(
    function RadioGroupIndicator(
      { className, keepMounted = true, ...props },
      ref,
    ) {
      return (
        <BaseRadio.Indicator
          {...props}
          keepMounted={keepMounted}
          ref={ref}
          className={withClassName('ui-radio-group__indicator', className)}
        />
      );
    },
  ),
);

/**
 * A single-selection group of radio items, built on Base UI RadioGroup and Radio.
 *
 * @remarks
 * Compose `Root > Item > Indicator` followed by the item text. Base UI exposes
 * `role="radiogroup"` and `role="radio"`, roving focus (Tab enters and leaves
 * the group once) and arrow-key selection in both directions regardless of
 * `orientation`. The consumer names the group and each item. Use Checkbox for
 * multiple selection.
 *
 * @example
 * ```tsx
 * <>
 *   <Text id="plan-label">Plan</Text>
 *   <RadioGroup.Root name="plan" defaultValue="free" aria-labelledby="plan-label">
 *     <RadioGroup.Item value="free">
 *       <RadioGroup.Indicator />
 *       Free
 *     </RadioGroup.Item>
 *     <RadioGroup.Item value="pro">
 *       <RadioGroup.Indicator />
 *       Pro
 *     </RadioGroup.Item>
 *   </RadioGroup.Root>
 * </>
 * ```
 */
export const RadioGroup = { Root, Item, Indicator };
