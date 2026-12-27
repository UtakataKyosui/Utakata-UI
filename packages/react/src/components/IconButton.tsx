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
 * An icon-only action. `label` is the accessible name and `icon` is purely
 * visual, so the name cannot be left out and cannot come from the icon.
 */
export type IconButtonProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<typeof BaseButton>,
    'className' | 'children' | 'aria-label' | 'aria-labelledby'
  > & {
    className?: string;
    size?: ButtonSize;
    variant?: ButtonVariant;
    /** Decorative graphic. It is hidden from assistive technology. */
    icon: ReactNode;
    /** Accessible name of the action, for example "Save draft". */
    label: string;
    // Optional `never` members also reject these when props arrive through a spread.
    children?: never;
    'aria-label'?: never;
    'aria-labelledby'?: never;
  }
>;

const iconButtonTarget = {
  name: 'IconButton',
  fix: 'Pass a non-empty `label` that describes the action.',
};

/**
 * A square, icon-only Button that requires its accessible name as `label`.
 * Use Button with visible text when the action can show a word, and use
 * Button `isIconOnly` when the name must come from an existing element.
 *
 * @remarks
 * The button uses `label` as its accessible name and hides the decorative
 * `icon` from assistive technology. The public Props disallow `children`,
 * `aria-label` and `aria-labelledby`. Supply a non-empty label for the action.
 *
 * @example
 * ```tsx
 * <IconButton icon="×" label="Close" />
 * ```
 */
export const IconButton = withLism(
  forwardRef<HTMLElement, IconButtonProps>(function IconButton(
    { className, size = 'md', variant = 'solid', icon, label, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(iconButtonTarget, ref);
    return (
      <BaseButton
        {...props}
        ref={accessibilityRef}
        aria-label={label}
        className={withClassName(
          `ui-button ui-button--${variant} ui-button--${size} ui-button--square ui-icon-button ui-icon-button--${variant} ui-icon-button--${size}`,
          className,
        )}
      >
        <span className="ui-icon-button__icon" aria-hidden="true">
          {icon}
        </span>
      </BaseButton>
    );
  }),
);
