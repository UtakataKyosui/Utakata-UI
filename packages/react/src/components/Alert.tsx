import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { AlertVariant } from '../metadata/components/Alert.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

export type AlertRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'div'>, 'className' | 'role'> & {
    className?: string;
    variant?: AlertVariant;
    /**
     * Unset for static messages. Use "alert" only for urgent messages inserted
     * dynamically and "status" for non-urgent updates.
     */
    role?: 'alert' | 'status';
  }
>;

export type AlertTitleProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'div'>, 'className'> & {
    className?: string;
  }
>;

export type AlertDescriptionProps = WithLismProps<AlertTitleProps>;

export type AlertFeedbackProps = WithLismProps<
  Pick<ComponentPropsWithoutRef<'div'>, 'className' | 'id' | 'style'> & {
    /** Pass the current message, or null to clear the visible feedback. */
    message?: string | null;
    variant?: AlertVariant;
    /** Defaults to polite updates. Use "alert" for urgent interruptions. */
    role?: 'status' | 'alert';
    children?: never;
  }
>;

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

/** In-page messages. Use Feedback for changes to the result of an action. */
export const Alert = { Root, Title, Description, Feedback };
