import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { SkeletonShape } from '../metadata/components/Skeleton.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/** Props for a decorative, non-editable placeholder. */
export type SkeletonProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<'div'>,
    | 'className'
    | 'children'
    | 'role'
    | 'aria-hidden'
    | 'tabIndex'
    | 'contentEditable'
    | 'dangerouslySetInnerHTML'
  > & {
    className?: string;
    shape?: SkeletonShape;
    // Optional `never` members also reject these names when props arrive through a spread.
    children?: never;
    role?: never;
    'aria-hidden'?: never;
    tabIndex?: never;
    contentEditable?: never;
    dangerouslySetInnerHTML?: never;
  }
>;

/**
 * A decorative loading placeholder, always hidden from assistive technology.
 * Announce loading from the parent with aria-busy and a status text.
 */
export const Skeleton = withLism(
  forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
    {
      className,
      shape = 'rect',
      tabIndex: _tabIndex,
      role: _role,
      children: _children,
      dangerouslySetInnerHTML: _html,
      ...props
    },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        aria-hidden="true"
        contentEditable={false}
        className={withClassName(
          `ui-skeleton ui-skeleton--${shape}`,
          className,
        )}
      />
    );
  }),
);
