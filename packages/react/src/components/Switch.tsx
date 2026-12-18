'use client';

import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { useFormResetKey } from './formReset.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Switch}.Root: Base UI Switch root props plus Lism props.
 *
 * @remarks
 * Use `checked` with `onCheckedChange` for controlled state, or `defaultChecked`
 * for uncontrolled state. A `readOnly` or `disabled` switch does not change. Give
 * it a stable accessible name with Field.Label in Field.Root, a wrapping label
 * element, `aria-label` or `aria-labelledby`; development builds warn when no name
 * source is found. `name` and `value` are submitted through Base UI's own hidden
 * input while the switch is on. Form reset restores `defaultChecked`.
 *
 * @defaultValue `defaultChecked` is `false`, `disabled` is `false`, `readOnly` is `false`.
 */
export type SwitchRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseSwitch.Root>, 'className'> & {
    className?: string;
  }
>;

/**
 * Props for {@link Switch}.Thumb: the moving knob inside the Root.
 *
 * @remarks
 * Its position, not only color, communicates on or off.
 */
export type SwitchThumbProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseSwitch.Thumb>, 'className'> & {
    className?: string;
  }
>;

const switchTarget = {
  name: 'Switch.Root',
  fix: 'Place it in Field.Root with a Field.Label, wrap it in a label element, or provide aria-label or aria-labelledby.',
};

/** Track that toggles the on/off state; hosts the Thumb. */
const Root = withLism(
  forwardRef<HTMLElement, SwitchRootProps>(function SwitchRoot(
    { className, inputRef, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(switchTarget, ref);
    // Form reset restores defaultChecked; see useFormResetKey.
    const [resetKey, resetRef] = useFormResetKey(inputRef);
    return (
      <BaseSwitch.Root
        {...props}
        key={resetKey}
        inputRef={resetRef}
        ref={accessibilityRef}
        className={withClassName('ui-switch', className)}
      />
    );
  }),
);

/** Knob whose position shows whether the switch is on or off. */
const Thumb = withLism(
  forwardRef<HTMLSpanElement, SwitchThumbProps>(function SwitchThumb(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseSwitch.Thumb
        {...props}
        ref={ref}
        className={withClassName('ui-switch__thumb', className)}
      />
    );
  }),
);

/**
 * An on/off switch for settings that take effect immediately, built on Base UI Switch.
 *
 * @remarks
 * Compose `Root > Thumb`. Base UI exposes `role="switch"` and `aria-checked` and
 * toggles on Space or click. The consumer provides a visible label that stays the
 * same in both states (do not write "On"/"Off"). Do not use it for mixed or
 * three-state values; use Checkbox for choices confirmed by a submit button.
 *
 * @example
 * ```tsx
 * <Field.Root name="notifications">
 *   <Switch.Root>
 *     <Switch.Thumb />
 *   </Switch.Root>
 *   <Field.Label>Enable notifications</Field.Label>
 * </Field.Root>
 * ```
 */
export const Switch = { Root, Thumb };
