'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { ButtonSize, ButtonVariant } from '../metadata/manifest.js';
import { useAccessibilityRef } from './accessibility.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Accessibility-related Button props, enforced by the type system.
 *
 * @remarks
 * `isIconOnly` requires a name source (`aria-label` or `aria-labelledby`) because
 * there is no visible text. `isSquare` is available only together with `isIconOnly`.
 * The types check only that a name prop is present; whether the text is
 * meaningful, and whether a `aria-labelledby` id exists, are not verified
 * (development diagnostics warn about missing name sources and dangling references).
 */
export type ButtonAccessibilityProps =
  | {
      isIconOnly?: false;
      /** Square targets are available only with `isIconOnly` (which requires a name). */
      isSquare?: never;
    }
  | ({
      isIconOnly: true;
      /** Render an equal-width square target sized by `size` (sm 32px, md 40px, lg 48px). */
      isSquare?: boolean;
    } & ({ 'aria-label': string } | { 'aria-labelledby': string }));

/**
 * Props for {@link Button}: the Base UI button props plus Utakata-UI's `size`,
 * `variant`, the accessibility props in {@link ButtonAccessibilityProps}, and
 * Lism styling props.
 */
export type ButtonProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseButton>, 'className'> & {
    /** Extra class names appended after the component's own `ui-button*` classes. */
    className?: string;
    /**
     * Button size: `sm`, `md` or `lg` (there is no `xs`).
     * @defaultValue 'md'
     */
    size?: ButtonSize;
    /**
     * Visual style: `solid`, `secondary`, `outline`, `ghost`, `destructive` or `link`.
     * `destructive` should state the consequence in visible text; `link` is styled
     * as text but remains a `<button>`, so use a real anchor for navigation.
     * @defaultValue 'solid'
     */
    variant?: ButtonVariant;
  } & ButtonAccessibilityProps
>;

/**
 * An action control built on the native button behavior of Base UI.
 *
 * @remarks
 * Put visible text inside the button; visible text is a valid accessible name
 * and needs no extra ARIA. Icon-only buttons must set `isIconOnly` and provide
 * `aria-label` or `aria-labelledby`. Confirming irreversible actions (for
 * example with `AlertDialog`) is the consumer's responsibility. Use
 * `LinkButton` or an anchor with `href`, not a Button, for navigation.
 *
 * @example
 * ```tsx
 * <Button variant="secondary">Save draft</Button>
 * <Button isIconOnly isSquare aria-label="Close">×</Button>
 * ```
 */
export const Button = withLism(
  forwardRef<HTMLElement, ButtonProps>(function Button(
    {
      className,
      size = 'md',
      variant = 'solid',
      isIconOnly: _iconOnly,
      isSquare,
      ...props
    },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef('Button', ref);
    return (
      <BaseButton
        {...props}
        ref={accessibilityRef}
        className={[
          'ui-button',
          `ui-button--${variant}`,
          `ui-button--${size}`,
          isSquare && 'ui-button--square',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    );
  }),
);
