import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
} from 'react';
import type { EmptyTitleLevel } from '../metadata/components/Empty.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Empty}.Root: native `div` props plus Lism props.
 *
 * @remarks
 * `role` and `aria-live` are typed as `never` and dropped at runtime, because
 * the empty state is static and not a live region. Announce dynamic results
 * with a separate status region.
 */
export type EmptyRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'div'>, 'aria-live' | 'role'> & {
    'aria-live'?: never;
    role?: never;
  }
>;

/**
 * Props for {@link Empty}.Title: native heading props plus `level`.
 *
 * @remarks
 * `children` is required, so the heading always has visible text. Choose
 * `level` to fit the page's heading outline.
 */
export type EmptyTitleProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'h3'>, 'children'> & {
    /**
     * Heading level matching the surrounding document outline.
     *
     * @defaultValue '3'
     */
    level?: EmptyTitleLevel;
    children: ReactNode;
  }
>;

/**
 * Props for {@link Empty}.Description: native `p` props plus Lism props.
 *
 * @remarks
 * Use it for the explanation that follows the Title.
 */
export type EmptyDescriptionProps = WithLismProps<
  ComponentPropsWithoutRef<'p'>
>;
/**
 * Props for {@link Empty}.Actions: native `div` props plus Lism props.
 *
 * @remarks
 * Render Actions only when the user can take a next step. Put named buttons or
 * links inside; the container adds no role of its own.
 */
export type EmptyActionsProps = WithLismProps<ComponentPropsWithoutRef<'div'>>;

/** Static container (`div`) for the empty state; has no role and does not move focus. */
const Root = withLism(
  forwardRef<HTMLDivElement, EmptyRootProps>(function EmptyRoot(
    { className, 'aria-live': _live, role: _role, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-empty', className)}
      />
    );
  }),
);

/** Native heading (`h3` by default) at the chosen `level`. */
const Title = withLism(
  forwardRef<HTMLHeadingElement, EmptyTitleProps>(function EmptyTitle(
    { className, level = '3', ...props },
    ref,
  ) {
    const Heading = `h${level}` as const;
    return (
      <Heading
        {...props}
        ref={ref}
        className={withClassName('ui-empty__title', className)}
      />
    );
  }),
);

/** Paragraph explaining why the state is empty or what to do next. */
const Description = withLism(
  forwardRef<HTMLParagraphElement, EmptyDescriptionProps>(
    function EmptyDescription({ className, ...props }, ref) {
      return (
        <p
          {...props}
          ref={ref}
          className={withClassName('ui-empty__description', className)}
        />
      );
    },
  ),
);

/** Container for the next-step buttons or links. */
const Actions = withLism(
  forwardRef<HTMLDivElement, EmptyActionsProps>(function EmptyActions(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-empty__actions', className)}
      />
    );
  }),
);

/**
 * A static empty state with a heading, an explanation and optional actions.
 *
 * @remarks
 * Place Title and Description inside Root; add Actions only when there is a
 * next step. The root has no announcement role and does not move focus, so the
 * consumer chooses the heading level, supplies descriptive action names, and
 * manages any announcements or focus changes after actions. Use a Button for an
 * action and an anchor for navigation. Spacing can be adjusted with
 * `--ui-empty-padding` and `--ui-empty-gap`.
 *
 * @example
 * ```tsx
 * <Empty.Root>
 *   <Empty.Title level="2">No projects</Empty.Title>
 *   <Empty.Description>Create a project to get started.</Empty.Description>
 *   <Empty.Actions>
 *     <Button>Create project</Button>
 *   </Empty.Actions>
 * </Empty.Root>
 * ```
 */
export const Empty = { Root, Title, Description, Actions };
