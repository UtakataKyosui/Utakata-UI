'use client';

import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { useFormResetKey } from './formReset.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Checkbox}.Root: Base UI Checkbox root props plus Lism props.
 *
 * @remarks
 * Use `checked` with `onCheckedChange` for controlled state, or `defaultChecked`
 * for uncontrolled state. `indeterminate` shows the mixed state (`aria-checked="mixed"`).
 * Give it an accessible name with Field.Label in Field.Root, a wrapping label
 * element, `aria-label` or `aria-labelledby`; development builds warn when no name
 * source is found. `name` and `value` are submitted through Base UI's own hidden
 * input, so do not add another input. Form reset restores `defaultChecked` unless
 * the reset event is canceled. The reset remounts that hidden input, so `inputRef`
 * is released for the old input and then attached to the new one; a callback
 * `inputRef` that returns a cleanup has the cleanup run once instead of being
 * called with `null`.
 *
 * @defaultValue `defaultChecked` is `false`, `indeterminate` is `false`, `disabled` is `false`.
 */
export type CheckboxRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseCheckbox.Root>, 'className'> & {
    className?: string;
  }
>;

/**
 * Props for {@link Checkbox}.Indicator: the mark shown while checked or indeterminate.
 *
 * @remarks
 * Without children it draws a check mark, or a dash when indeterminate. Custom
 * children replace both marks, so avoid a single check glyph if `indeterminate`
 * is used.
 */
export type CheckboxIndicatorProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseCheckbox.Indicator>, 'className'> & {
    className?: string;
  }
>;

const checkboxTarget = {
  name: 'Checkbox.Root',
  fix: 'Place it in Field.Root with a Field.Label, wrap it in a label element, or provide aria-label or aria-labelledby.',
};

/** Clickable box that toggles checked, unchecked or indeterminate; hosts the Indicator. */
const Root = withLism(
  forwardRef<HTMLElement, CheckboxRootProps>(function CheckboxRoot(
    { className, inputRef, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(checkboxTarget, ref);
    const [resetKey, resetRef] = useFormResetKey(inputRef);
    return (
      <BaseCheckbox.Root
        {...props}
        key={resetKey}
        inputRef={resetRef}
        ref={accessibilityRef}
        className={withClassName('ui-checkbox', className)}
      />
    );
  }),
);

/**
 * Shown while checked or indeterminate. Without children it draws a check
 * mark or a dash, so the mixed state is not conveyed by color alone.
 */
const Indicator = withLism(
  forwardRef<HTMLSpanElement, CheckboxIndicatorProps>(
    function CheckboxIndicator({ className, ...props }, ref) {
      return (
        <BaseCheckbox.Indicator
          {...props}
          ref={ref}
          className={withClassName('ui-checkbox__indicator', className)}
        />
      );
    },
  ),
);

/**
 * A checkbox with checked, unchecked and indeterminate states, built on Base UI Checkbox.
 *
 * @remarks
 * Compose `Root > Indicator`. Base UI exposes `role="checkbox"` and `aria-checked`
 * (including `mixed`) and toggles on Space or by clicking the label. State is shown
 * by mark shape, not color alone. The consumer provides the visible label, any group
 * context and a label text that does not change with the state. Use Switch for
 * settings that apply immediately.
 *
 * @example
 * ```tsx
 * <Field.Root name="terms">
 *   <Checkbox.Root value="accepted">
 *     <Checkbox.Indicator />
 *   </Checkbox.Root>
 *   <Field.Label>Accept the terms</Field.Label>
 * </Field.Root>
 * ```
 */
export const Checkbox = { Root, Indicator };
