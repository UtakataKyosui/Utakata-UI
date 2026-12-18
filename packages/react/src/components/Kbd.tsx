import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { KbdSize } from '../metadata/manifest.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type DisplayOnlyProps = {
  tabIndex?: never;
  contentEditable?: never;
  onKeyDown?: never;
  onKeyDownCapture?: never;
  onKeyUp?: never;
  onKeyUpCapture?: never;
  onKeyPress?: never;
  onKeyPressCapture?: never;
};

/**
 * Props for {@link Kbd}: native kbd props plus `size`.
 *
 * @remarks
 * Display only: `tabIndex`, `contentEditable` and keyboard event handlers are
 * rejected by the type. Register shortcuts in application code.
 *
 * @defaultValue `size` is `'md'`.
 */
export type KbdProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'kbd'>, 'className'> &
    DisplayOnlyProps & {
      className?: string;
      size?: KbdSize;
    }
>;

/**
 * Props for {@link KbdGroup}: native span props; `role` is fixed to `group`.
 *
 * @remarks
 * Display only: `tabIndex`, `contentEditable` and keyboard event handlers are
 * rejected by the type. Add `aria-label` when the key symbols read poorly.
 */
export type KbdGroupProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'span'>, 'className' | 'role'> &
    DisplayOnlyProps & {
      className?: string;
    }
>;

/**
 * Displays one key with the native `kbd` element.
 *
 * @remarks
 * Consumers supply the platform-specific key label; no OS detection or
 * shortcut registration is performed. Not focusable and handles no key events.
 *
 * @see {@link KbdGroup}
 */
export const Kbd = withLism(
  forwardRef<HTMLElement, KbdProps>(function Kbd(
    { className, size = 'md', ...props },
    ref,
  ) {
    return (
      <kbd
        {...props}
        ref={ref}
        className={withClassName(`ui-kbd ui-kbd--${size}`, className)}
      />
    );
  }),
);

/**
 * Groups keys pressed together; renders a span with `role="group"`.
 *
 * @remarks
 * When symbols read poorly, give the group an `aria-label` and hide the visual
 * key list with `aria-hidden`.
 *
 * @example
 * ```tsx
 * <KbdGroup aria-label="Control and K">
 *   <span aria-hidden="true">
 *     <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
 *   </span>
 * </KbdGroup>
 * ```
 */
export const KbdGroup = withLism(
  forwardRef<HTMLSpanElement, KbdGroupProps>(function KbdGroup(
    { className, ...props },
    ref,
  ) {
    return (
      // biome-ignore lint/a11y/useSemanticElements: fieldset is for form controls and is not phrasing content.
      <span
        {...props}
        ref={ref}
        role="group"
        className={withClassName('ui-kbd-group', className)}
      />
    );
  }),
);
