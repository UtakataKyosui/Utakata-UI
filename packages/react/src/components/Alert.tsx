import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { AlertVariant } from '../metadata/components/Alert.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Alert}.Root: native `div` props plus Lism props, `variant` and a restricted `role`.
 *
 * @remarks
 * No role is applied by default, so static messages present on page load are
 * read in document order. Set `role` only for dynamic messages. `variant` only
 * changes appearance; state the meaning (for example an error) in the Title or
 * Description text and keep any icon decorative with `aria-hidden="true"`.
 *
 * @defaultValue `variant` is `'default'`; `role` is unset.
 */
export type AlertRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'div'>, 'className' | 'role'> & {
    className?: string;
    /** Visual style only; it never changes `role` or focus. */
    variant?: AlertVariant;
    /**
     * Unset for static messages. Use "alert" only for urgent messages inserted
     * dynamically and "status" for non-urgent updates.
     */
    role?: 'alert' | 'status';
  }
>;

/**
 * Props for {@link Alert}.Title: native `div` props plus Lism props.
 *
 * @remarks
 * The Title is a `div` so it fits any heading outline; put a Heading inside it
 * when the message needs a heading. It is the place to state the outcome in text.
 */
export type AlertTitleProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'div'>, 'className'> & {
    className?: string;
  }
>;

/**
 * Props for {@link Alert}.Description: native `div` props plus Lism props.
 *
 * @remarks
 * Holds the supporting message text. Optional; an Alert may have only a Title.
 */
export type AlertDescriptionProps = WithLismProps<AlertTitleProps>;

/**
 * Props for {@link Alert}.Feedback: a standalone live region that renders `message` as an alert.
 *
 * @remarks
 * `className`, `id` and `style` apply to the always-mounted live-region wrapper
 * (`aria-atomic="true"`), not to the visible Alert. `children` is not accepted.
 * Mount Feedback before the action and update `message` in place; it never
 * moves focus and has no dismissal or auto-hide. Keep field validation errors
 * associated with their controls with Field.Error.
 *
 * @defaultValue `variant` is `'default'`; `role` is `'status'`.
 */
export type AlertFeedbackProps = WithLismProps<
  Pick<ComponentPropsWithoutRef<'div'>, 'className' | 'id' | 'style'> & {
    /** Pass the current message, or null to clear the visible feedback. */
    message?: string | null;
    /** Visual style of the rendered Alert; it never changes `role`. */
    variant?: AlertVariant;
    /** Defaults to polite updates. Use "alert" for urgent interruptions. */
    role?: 'status' | 'alert';
    children?: never;
  }
>;

/** Container for one in-page message; adds a `ui-alert--{variant}` class. */
const Root = withLism(
  forwardRef<HTMLDivElement, AlertRootProps>(function AlertRoot(
    { className, variant = 'default', ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName(`ui-alert ui-alert--${variant}`, className)}
      />
    );
  }),
);

/** Short heading-like line that states the outcome in text. */
const Title = withLism(
  forwardRef<HTMLDivElement, AlertTitleProps>(function AlertTitle(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-alert__title', className)}
      />
    );
  }),
);

/** Supporting message text. */
const Description = withLism(
  forwardRef<HTMLDivElement, AlertDescriptionProps>(function AlertDescription(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-alert__description', className)}
      />
    );
  }),
);

/** Live region that shows `message` as an Alert and renders nothing inside while it is empty. */
const Feedback = withLism(
  forwardRef<HTMLDivElement, AlertFeedbackProps>(function AlertFeedback(
    { className, id, style, message, variant = 'default', role = 'status' },
    ref,
  ) {
    return (
      <div
        ref={ref}
        id={id}
        className={className}
        style={style}
        role={role}
        aria-atomic="true"
      >
        {message?.trim() ? (
          <Root variant={variant}>
            <Description>{message}</Description>
          </Root>
        ) : null}
      </div>
    );
  }),
);

/**
 * In-page messages with a title and description, plus a live-region Feedback part.
 *
 * @remarks
 * Compose `Root > (icon) + Title + Description`; Title and Description are
 * optional. Root has no live-region role unless the consumer sets one; do not
 * add `role="alert"` to static content. Use Feedback for changes to the result
 * of an action. The consumer supplies the message text; whether announcements
 * are heard as intended is a manual screen-reader check.
 *
 * @example
 * ```tsx
 * <Alert.Root variant="destructive">
 *   <Alert.Title>Could not save</Alert.Title>
 *   <Alert.Description>Check your connection and try again.</Alert.Description>
 * </Alert.Root>
 * <Alert.Feedback variant="destructive" message={saveError} />
 * ```
 */
export const Alert = { Root, Title, Description, Feedback };
