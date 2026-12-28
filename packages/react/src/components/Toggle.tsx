'use client';

import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import { forwardRef } from 'react';
import type {
  ToggleSize,
  ToggleVariant,
} from '../metadata/components/Toggle.js';
import { useAccessibilityRef } from './accessibility.js';
import type { ButtonAccessibilityProps } from './Button.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Toggle}: Base UI Toggle props plus Lism props, `size`,
 * `variant` and the button name requirement.
 *
 * @remarks
 * Pressed state is uncontrolled via `defaultPressed` or controlled with
 * `pressed` and `onPressedChange`. `isIconOnly` requires `aria-label` or
 * `aria-labelledby`; visible text is a valid name. Keep the label constant
 * when pressed. There is no square variant, so `isSquare` is a type error and
 * the deprecated `square` has no effect.
 * Inside a ToggleGroup use `ToggleGroup.Item`, where the group
 * owns the pressed state.
 *
 * @defaultValue `size` is `'md'`, `variant` is `'ghost'`, `defaultPressed` is `false`.
 */
export type ToggleProps = WithLismProps<
  Omit<BaseToggle.Props, 'className' | 'ref'> & {
    className?: string;
    size?: ToggleSize;
    variant?: ToggleVariant;
  } & ButtonAccessibilityProps & {
      // An optional `never` also rejects it when props arrive through a spread.
      isSquare?: never;
      /** @deprecated It has no effect on a Toggle. It will be removed in v2. */
      square?: boolean;
    }
>;

const toggleTarget = {
  name: 'Toggle',
  fix: 'Provide visible text, or isIconOnly with aria-label or a valid aria-labelledby.',
  nameFromContent: true,
};

/**
 * A pressed/unpressed button. Keep the label constant; aria-pressed conveys state.
 *
 * @remarks
 * Use Button for an action and Switch for a setting that applies immediately.
 */
export const Toggle = withLism(
  forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
    {
      className,
      size = 'md',
      variant = 'ghost',
      isIconOnly: _isIconOnly,
      iconOnly: _iconOnly,
      ...props
    },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(toggleTarget, ref);
    return (
      <BaseToggle
        {...props}
        ref={accessibilityRef}
        className={withClassName(
          `ui-toggle ui-toggle--${variant} ui-toggle--${size}`,
          className,
        )}
      />
    );
  }),
);
