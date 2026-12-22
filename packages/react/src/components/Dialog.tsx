'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { uiControlProps, type WithLismProps, withLism } from './lism.js';

type DialogPartProps<T extends ElementType> = WithLismProps<
  ComponentPropsWithoutRef<T> & {
    className?: string;
  }
>;

function withClassName(className: string, extraClassName?: string) {
  return [className, extraClassName].filter(Boolean).join(' ');
}

const Backdrop = withLism(
  forwardRef<HTMLDivElement, DialogPartProps<typeof BaseDialog.Backdrop>>(
    function DialogBackdrop({ className, ...props }, ref) {
      return (
        <BaseDialog.Backdrop
          {...props}
          ref={ref}
          className={withClassName('ui-dialog__backdrop', className)}
        />
      );
    },
  ),
);

const Popup = withLism(
  forwardRef<HTMLDivElement, DialogPartProps<typeof BaseDialog.Popup>>(
    function DialogPopup({ className, ...props }, ref) {
      const accessibilityRef = useAccessibilityRef('Dialog.Popup', ref);
      return (
        <BaseDialog.Popup
          {...props}
          ref={accessibilityRef}
          className={withClassName('ui-dialog__popup', className)}
        />
      );
    },
  ),
);

const Title = withLism(
  forwardRef<HTMLHeadingElement, DialogPartProps<typeof BaseDialog.Title>>(
    function DialogTitle({ className, ...props }, ref) {
      return (
        <BaseDialog.Title
          {...props}
          ref={ref}
          className={withClassName('ui-dialog__title', className)}
        />
      );
    },
  ),
);

const Description = withLism(
  forwardRef<
    HTMLParagraphElement,
    DialogPartProps<typeof BaseDialog.Description>
  >(function DialogDescription({ className, ...props }, ref) {
    return (
      <BaseDialog.Description
        {...props}
        ref={ref}
        className={withClassName('ui-dialog__description', className)}
      />
    );
  }),
);

/**
 * A modal dialog composed from Base UI Dialog parts.
 *
 * @remarks
 * Compose `Dialog.Root` with a `Dialog.Trigger` and a `Dialog.Portal` containing
 * `Dialog.Backdrop` and `Dialog.Popup`. Include a `Dialog.Title` in the popup:
 * it provides the dialog's accessible name, and development diagnostics warn
 * when `Dialog.Popup` has no name source. Open state, focus management and
 * Escape dismissal come from Base UI, so do not add a second implementation.
 * `Root` and `Portal` are the Base UI parts as-is; the other parts accept Lism
 * styling props. The component does not decide the dialog's content or what a
 * confirmation means; those remain the consumer's responsibility.
 *
 * @example
 * ```tsx
 * <Dialog.Root>
 *   <Dialog.Trigger>Open</Dialog.Trigger>
 *   <Dialog.Portal>
 *     <Dialog.Backdrop />
 *     <Dialog.Popup>
 *       <Dialog.Title>Settings</Dialog.Title>
 *       <Dialog.Close>Close</Dialog.Close>
 *     </Dialog.Popup>
 *   </Dialog.Portal>
 * </Dialog.Root>
 * ```
 */
export const Dialog = {
  Root: BaseDialog.Root,
  Trigger: withLism(BaseDialog.Trigger, [], uiControlProps),
  Portal: BaseDialog.Portal,
  Backdrop,
  /** Dialog panel. Provide an accessible name through Dialog.Title or an explicit name source. */
  Popup,
  Title,
  Description,
  Close: withLism(BaseDialog.Close, [], uiControlProps),
};
