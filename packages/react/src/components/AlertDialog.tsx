'use client';

import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { Dialog } from './Dialog.js';
import { uiControlProps, type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link AlertDialog}.Popup: Base UI Alert Dialog popup props plus Lism props.
 *
 * @remarks
 * Use `initialFocus` and `finalFocus` to override focus targets. The popup needs
 * an accessible name from AlertDialog.Title or another label; development builds
 * warn when none is found.
 */
export type AlertDialogPopupProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseAlertDialog.Popup>, 'className'> & {
    className?: string;
  }
>;

const popupDiagnostics = {
  name: 'AlertDialog.Popup',
  fix: 'Provide an AlertDialog.Title or another accessible label.',
};

/**
 * The alertdialog surface. Place the cancel `AlertDialog.Close` first or pass
 * `initialFocus` so focus starts on the least destructive action.
 */
const Popup = withLism(
  forwardRef<HTMLDivElement, AlertDialogPopupProps>(function AlertDialogPopup(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(popupDiagnostics, ref);
    return (
      <BaseAlertDialog.Popup
        {...props}
        ref={accessibilityRef}
        className={withClassName(
          'ui-dialog__popup ui-alert-dialog__popup',
          className,
        )}
      />
    );
  }),
);

/**
 * A modal confirmation for important or destructive actions, built on Base UI Alert Dialog.
 *
 * @remarks
 * Compose `Root > Trigger + Portal > Backdrop + Popup > Title + Description +
 * Close + confirm Button`. Base UI renders `role="alertdialog"`, traps focus,
 * closes on Escape and restores focus to the trigger; unlike Dialog, outside
 * presses do not dismiss it. Backdrop, Title and Description are the styled
 * Dialog parts. The consumer supplies Title and Description text, a
 * non-destructive first action (`Close` first, or `initialFocus`) and the
 * confirming handler. For asynchronous confirmation close with controlled
 * `open`/`onOpenChange`; there is no confirm Promise API.
 *
 * @example
 * ```tsx
 * <AlertDialog.Root>
 *   <AlertDialog.Trigger>Delete</AlertDialog.Trigger>
 *   <AlertDialog.Portal>
 *     <AlertDialog.Backdrop />
 *     <AlertDialog.Popup>
 *       <AlertDialog.Title>Delete item?</AlertDialog.Title>
 *       <AlertDialog.Description>This cannot be undone.</AlertDialog.Description>
 *       <AlertDialog.Close>Cancel</AlertDialog.Close>
 *       <button type="button" onClick={() => {}}>Delete</button>
 *     </AlertDialog.Popup>
 *   </AlertDialog.Portal>
 * </AlertDialog.Root>
 * ```
 */
// Base UI Alert Dialog reuses the Dialog backdrop, title and description parts,
// so the styled Dialog parts and their ui-dialog__* classes are shared.
export const AlertDialog = {
  Root: BaseAlertDialog.Root,
  Trigger: withLism(BaseAlertDialog.Trigger, [], uiControlProps),
  Portal: BaseAlertDialog.Portal,
  Backdrop: Dialog.Backdrop,
  Popup,
  Title: Dialog.Title,
  Description: Dialog.Description,
  Close: withLism(BaseAlertDialog.Close, [], uiControlProps),
};
