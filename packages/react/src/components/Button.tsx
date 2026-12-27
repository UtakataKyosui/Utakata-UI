'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type {
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
} from '../metadata/manifest.js';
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
      /**
       * Render a square target sized by `size` from `--ui-control-min-*`
       * (standard CSS: sm 32px, md 44px, lg 48px; never below 24px).
       */
      isSquare?: boolean;
    } & ({ 'aria-label': string } | { 'aria-labelledby': string }));

/**
 * The width intent of a {@link Button}, and the Lism sizing keys it excludes.
 *
 * @remarks
 * When `width` is given, Lism `w`, `min-w`, `max-w`, `sz`, `min-sz` and
 * `max-sz` are type errors, also through variables and spreads. Without
 * `width` they stay available. `isSquare` buttons take no `width`. `any`,
 * `className` and `style` are not detected by types.
 */
export type ButtonWidthProps =
  | {
      /** Omit (or pass `undefined`) to keep the content width and Lism sizing. */
      width?: undefined;
    }
  | {
      /**
       * `hug` follows the content and the parent layout (a stretching flex or
       * grid parent still widens it). `fill` takes the width of its container
       * and wraps long text.
       * @defaultValue 'hug'
       */
      width?: ButtonWidth | undefined;
      isSquare?: false;
      // Optional `never` members also reject these when props arrive through a spread.
      w?: never;
      'min-w'?: never;
      'max-w'?: never;
      sz?: never;
      'min-sz'?: never;
      'max-sz'?: never;
    };

/**
 * Props for {@link Button}: the Base UI button props plus Utakata-UI's `size`,
 * `variant`, `width` ({@link ButtonWidthProps}), the accessibility props in
 * {@link ButtonAccessibilityProps}, and Lism styling props.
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
  } & ButtonAccessibilityProps &
    ButtonWidthProps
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
 * <Button width="fill">Save</Button>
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
      width,
      ...props
    },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef('Button', ref);
    const classes = [
      'ui-button',
      `ui-button--${variant}`,
      `ui-button--${size}`,
      isSquare && 'ui-button--square',
      width === 'fill' && 'ui-button--fill',
      className,
    ]
      .filter(Boolean)
      .join(' ');
    return <BaseButton {...props} ref={accessibilityRef} className={classes} />;
  }),
);
