import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { SeparatorOrientation } from '../metadata/manifest.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/** Static separator props. The component owns the content and role. */
export type SeparatorProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<'div'>,
    | 'className'
    | 'role'
    | 'aria-orientation'
    | 'children'
    | 'dangerouslySetInnerHTML'
  > & {
    role?: never;
    children?: never;
    dangerouslySetInnerHTML?: never;
    tabIndex?: never;
    contentEditable?: never;
    className?: string;
    orientation?: SeparatorOrientation;
    /** Decorative separators are hidden from assistive technology. */
    isDecorative?: boolean;
    /**
     * @deprecated Use `isDecorative`, which wins when both are passed. It will
     * be removed in v2.
     */
    decorative?: boolean;
  }
>;

/**
 * A static separator. Base UI Separator always exposes role="separator", so
 * this renders HTML directly to support decorative separators.
 */
export const Separator = withLism(
  forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
    {
      className,
      orientation = 'horizontal',
      decorative = true,
      isDecorative = decorative,
      role: _role,
      children: _children,
      dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
      tabIndex: _tabIndex,
      contentEditable: _contentEditable,
      ...props
    },
    ref,
  ) {
    const semantics = isDecorative
      ? { 'aria-hidden': true as const }
      : {
          role: 'separator',
          // A separator is horizontal by default; only expose the override.
          'aria-orientation':
            orientation === 'vertical' ? ('vertical' as const) : undefined,
        };
    return (
      <div
        {...props}
        {...semantics}
        ref={ref}
        data-orientation={orientation}
        className={withClassName(
          `ui-separator ui-separator--${orientation}`,
          className,
        )}
      />
    );
  }),
);
