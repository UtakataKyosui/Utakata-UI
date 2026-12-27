'use client';

import { Toast as BaseToast } from '@base-ui/react/toast';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type ToastPartProps<T extends ElementType> = WithLismProps<
  Omit<ComponentPropsWithoutRef<T>, 'className'> & { className?: string }
>;

/**
 * Props for {@link Toast}.Viewport: Base UI Toast viewport props plus Lism props.
 *
 * @remarks
 * Render one Viewport per Provider and name it in the page language with
 * `aria-label`. Without one, Base UI names the region with its English default
 * "Notifications", which does not match a page in another language.
 *
 * @defaultValue `aria-label` is `'Notifications'` (set by Base UI).
 */
export type ToastViewportProps = WithLismProps<
  ToastPartProps<typeof BaseToast.Viewport>
>;
/**
 * Props for {@link Toast}.Root: Base UI Toast root props plus Lism props.
 *
 * @remarks
 * Pass the `toast` object from `useToastManager().toasts` and a stable `key`.
 * The toast needs a name source: render a Toast.Title or set a title when
 * calling the manager. Development builds warn when it is missing.
 */
export type ToastRootProps = WithLismProps<
  ToastPartProps<typeof BaseToast.Root>
>;
/**
 * Props for {@link Toast}.Action: Base UI Toast action props plus Lism props.
 *
 * @remarks
 * The button renders only when it has children or the toast's `actionProps`.
 * Give it visible text, `aria-label` or a valid `aria-labelledby`; development
 * builds warn when it has no name. Use `timeout: 0` for toasts with an action.
 */
export type ToastActionProps = WithLismProps<
  ToastPartProps<typeof BaseToast.Action>
>;

/**
 * Use plain text or numbers for the visible name; text mixed with values, such
 * as `Close {title}`, is accepted. With rich children such as icons or JSX
 * wrappers, supply aria-label or aria-labelledby.
 * Verify that the rendered name is meaningful and any referenced ID exists.
 */
export type ToastCloseAccessibilityProps =
  | {
      children:
        | string
        | number
        | readonly [string | number, ...(string | number)[]];
    }
  | { 'aria-label': string }
  | { 'aria-labelledby': string };

/** Props for the dismiss button, including its accessible name source. */
export type ToastCloseProps = WithLismProps<
  ToastPartProps<typeof BaseToast.Close> & ToastCloseAccessibilityProps
>;

const rootDiagnostics = {
  name: 'Toast.Root',
  fix: 'Render a Toast.Title or add a title when calling the toast manager.',
};
const actionDiagnostics = {
  name: 'Toast.Action',
  fix: 'Provide visible action text, aria-label, or a valid aria-labelledby.',
  nameFromContent: true,
};

/**
 * The notification region. Place one per app inside Toast.Provider; Base UI
 * announces additions politely and moves focus here with F6.
 */
const Viewport = withLism(
  forwardRef<HTMLDivElement, ToastViewportProps>(function ToastViewport(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseToast.Viewport
        {...props}
        ref={ref}
        className={withClassName('ui-toast__viewport', className)}
      />
    );
  }),
);

/** One notification; labelled by its Title and described by its Description. */
const Root = withLism(
  forwardRef<HTMLDivElement, ToastRootProps>(function ToastRoot(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(rootDiagnostics, ref);
    return (
      <BaseToast.Root
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-toast', className)}
      />
    );
  }),
);

/** Wrapper for a toast's Title, Description, Action and Close. */
const Content = withLism(
  forwardRef<HTMLDivElement, ToastPartProps<typeof BaseToast.Content>>(
    function ToastContent({ className, ...props }, ref) {
      return (
        <BaseToast.Content
          {...props}
          ref={ref}
          className={withClassName('ui-toast__content', className)}
        />
      );
    },
  ),
);

/** Heading text of the toast; defaults to the manager's `toast.title`. */
const Title = withLism(
  forwardRef<HTMLHeadingElement, ToastPartProps<typeof BaseToast.Title>>(
    function ToastTitle({ className, ...props }, ref) {
      return (
        <BaseToast.Title
          {...props}
          ref={ref}
          className={withClassName('ui-toast__title', className)}
        />
      );
    },
  ),
);

/** Supporting text; defaults to the manager's `toast.description`. */
const Description = withLism(
  forwardRef<
    HTMLParagraphElement,
    ToastPartProps<typeof BaseToast.Description>
  >(function ToastDescription({ className, ...props }, ref) {
    return (
      <BaseToast.Description
        {...props}
        ref={ref}
        className={withClassName('ui-toast__description', className)}
      />
    );
  }),
);

/** Renders only when it has content, from children or the toast's actionProps. */
const Action = withLism(
  forwardRef<HTMLButtonElement, ToastActionProps>(function ToastAction(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(actionDiagnostics, ref);
    return (
      <BaseToast.Action
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-toast__action', className)}
      />
    );
  }),
);

/**
 * Base UI hides Close from assistive technology until the viewport is expanded
 * or the button is focused. Verify the computed name in the expanded or
 * focused state.
 */
const Close = withLism(
  forwardRef<HTMLButtonElement, ToastCloseProps>(function ToastClose(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseToast.Close
        {...props}
        ref={ref}
        className={withClassName('ui-toast__close', className)}
      />
    );
  }),
);

/**
 * Temporary notifications driven by the Base UI Toast manager, announced
 * without moving focus.
 *
 * @remarks
 * Wrap the app in `Toast.Provider` and render one `Toast.Portal > Toast.Viewport`
 * that maps `useToastManager().toasts` to `Toast.Root > Toast.Content` with
 * Title, Description and optional Action and Close. Base UI announces additions
 * politely (high-priority toasts also through `role="alert"`), pauses timers on
 * hover and focus, and moves focus to the viewport with F6. The consumer chooses
 * priority, timeout (`0` keeps a toast until closed), concise text and a
 * localized viewport `aria-label`. To change a shown notification call
 * `manager.update` with its id instead of adding another. Do not put the only path to an important
 * action in an auto-dismissed toast.
 *
 * @example
 * ```tsx
 * function Toasts() {
 *   const { toasts } = useToastManager();
 *   return toasts.map((toast) => (
 *     <Toast.Root key={toast.id} toast={toast}>
 *       <Toast.Content>
 *         <Toast.Title />
 *         <Toast.Description />
 *         <Toast.Close>Close</Toast.Close>
 *       </Toast.Content>
 *     </Toast.Root>
 *   ));
 * }
 *
 * export const app = (
 *   <Toast.Provider>
 *     <Toast.Portal>
 *       <Toast.Viewport aria-label="Notifications">
 *         <Toasts />
 *       </Toast.Viewport>
 *     </Toast.Portal>
 *   </Toast.Provider>
 * );
 * ```
 */
export const Toast = {
  Provider: BaseToast.Provider,
  Portal: BaseToast.Portal,
  Viewport,
  Root,
  Content,
  Title,
  Description,
  Action,
  Close,
};

export { useToastManager } from './toastManager.js';
