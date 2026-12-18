import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
} from 'react';
import type { BadgeVariant } from '../metadata/components/Badge.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Badge}: native span props plus `variant`.
 *
 * @remarks
 * `children` is required visible text that states the status or category;
 * do not rely on the variant color alone. Decorative icons need
 * `aria-hidden="true"`. ARIA attributes are forwarded unchanged.
 *
 * @defaultValue `variant` is `'subtle'`.
 */
export type BadgeProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'span'>, 'className' | 'children'> & {
    className?: string;
    variant?: BadgeVariant;
    /** Visible text that states the status or category without relying on color. */
    children: ReactNode;
  }
>;

/**
 * A static status or category label. It adds no role, focus or action.
 *
 * @remarks
 * Renders a plain `span` whose text is read in document order. Write the status
 * in text; do not convey it by variant color alone. Use Button or a link when
 * an action is needed.
 *
 * @example
 * ```tsx
 * <Badge variant="outline">Draft</Badge>
 * ```
 */
export const Badge = withLism(
  forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
    { className, variant = 'subtle', ...props },
    ref,
  ) {
    return (
      <span
        {...props}
        ref={ref}
        className={withClassName(`ui-badge ui-badge--${variant}`, className)}
      />
    );
  }),
);
