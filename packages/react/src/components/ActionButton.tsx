'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
} from 'react';
import type { ButtonSize, ButtonVariant } from '../metadata/manifest.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link ActionButton}: the Base UI button props, a required visible
 * `label`, optional decorative `startIcon` and `endIcon`, Button's `size` and
 * `variant`, and Lism styling Props.
 *
 * @remarks
 * `label` is the visible text and the accessible name, so it cannot be left
 * out and an icon cannot become the name. `children`, `aria-label`,
 * `aria-labelledby`, `isIconOnly` and `isSquare` are rejected by type, also when
 * they arrive through a spread or a wrapper that takes `ActionButtonProps`.
 * `aria-describedby` stays available, for example for the reason a button is
 * disabled.
 */
export type ActionButtonProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<typeof BaseButton>,
    'className' | 'children' | 'aria-label' | 'aria-labelledby'
  > & {
    /** Extra class names appended after the component's own classes. */
    className?: string;
    /** Visible text of the action and its accessible name, for example "Save draft". */
    label: string;
    /** Decorative graphic before the label. It is hidden from assistive technology. */
    startIcon?: ReactNode;
    /** Decorative graphic after the label. It is hidden from assistive technology. */
    endIcon?: ReactNode;
    /**
     * Button size: `sm`, `md` or `lg`, the same heights as Button.
     * @defaultValue 'md'
     */
    size?: ButtonSize;
    /**
     * Visual style, the same values as Button: `solid`, `secondary`,
     * `outline`, `ghost`, `destructive` or `link`.
     * @defaultValue 'solid'
     */
    variant?: ButtonVariant;
    // Optional `never` members also reject these when props arrive through a spread.
    children?: never;
    'aria-label'?: never;
    'aria-labelledby'?: never;
    isIconOnly?: never;
    isSquare?: never;
    iconOnly?: never;
    square?: never;
  }
>;

const actionButtonTarget = {
  name: 'ActionButton',
  fix: 'Pass a non-empty `label` that describes the action.',
  nameFromContent: true,
};

/**
 * A Button whose visible text is a required `label`, with optional decorative
 * icons before and after it.
 *
 * @remarks
 * The label is rendered as text, so it is both what people see and the
 * accessible name. `startIcon` and `endIcon` are wrapped in `aria-hidden`
 * elements and never become the name. The public Props reject `children`,
 * `aria-label`, `aria-labelledby`, `isIconOnly` and `isSquare`. It renders the same
 * Base UI button, classes and focus ring as Button. Use IconButton when there
 * is no room for text, and LinkButton when activating it goes to another page.
 * Types cannot check wording, translation or blank runtime strings; a blank
 * `label` triggers a development warning.
 *
 * @example
 * ```tsx
 * <ActionButton label="Add item" startIcon="+" onClick={() => {}} />
 * <ActionButton label="Next" endIcon="→" variant="outline" />
 * ```
 */
export const ActionButton = withLism(
  forwardRef<HTMLElement, ActionButtonProps>(function ActionButton(
    {
      className,
      size = 'md',
      variant = 'solid',
      label,
      startIcon,
      endIcon,
      ...props
    },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(actionButtonTarget, ref);
    return (
      <BaseButton
        {...props}
        ref={accessibilityRef}
        className={withClassName(
          `ui-button ui-button--${variant} ui-button--${size} ui-action-button ui-action-button--${variant} ui-action-button--${size}`,
          className,
        )}
      >
        {startIcon != null && startIcon !== false && (
          <span className="ui-action-button__icon" aria-hidden="true">
            {startIcon}
          </span>
        )}
        <span className="ui-action-button__label">{label}</span>
        {endIcon != null && endIcon !== false && (
          <span className="ui-action-button__icon" aria-hidden="true">
            {endIcon}
          </span>
        )}
      </BaseButton>
    );
  }),
);
