'use client';

import type { Dialog as BaseDialog } from '@base-ui/react/dialog';
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Button } from './Button.js';
import { withClassName } from './classNames.js';
import { Dialog } from './Dialog.js';

type PopupProps = ComponentPropsWithoutRef<typeof BaseDialog.Popup>;

/**
 * How {@link TitledDialog} opens: from its own `trigger` (uncontrolled), or
 * from controlled `open` and `onOpenChange`. A controlled dialog may also have
 * a `trigger`; without one, focus returns to the element focused before it
 * opened.
 */
export type TitledDialogOpenProps =
  // The uncontrolled member is listed last so that, when Props are missing,
  // TypeScript reports them against the common trigger form.
  | {
      /** Whether the dialog is open. Pair it with `onOpenChange`. */
      open: boolean;
      /** Called when the dialog asks to open or close. Set `open` to the value it receives. */
      onOpenChange: (open: boolean) => void;
      /** Optional element that opens the dialog and receives focus back. */
      trigger?: ReactElement;
      defaultOpen?: never;
    }
  | {
      /**
       * The element that opens the dialog, usually a `Button` with visible
       * text. It must be a button that keeps its own accessible name.
       */
      trigger: ReactElement;
      /** Called when the dialog opens or closes. */
      onOpenChange?: (open: boolean) => void;
      /**
       * Whether the uncontrolled dialog starts open.
       * @defaultValue false
       */
      defaultOpen?: boolean;
      open?: never;
    };

/**
 * Props for {@link TitledDialog}. The title, the body and the close button
 * text are required; the dialog builds its own title, description and close
 * button, so naming ARIA attributes are rejected.
 */
export type TitledDialogProps = TitledDialogOpenProps & {
  /** Heading that names the dialog, for example "Edit profile". */
  title: string;
  /** Optional text under the title that describes the dialog's purpose. */
  description?: ReactNode;
  /** Body of the dialog, for example a form or details. */
  children: ReactNode;
  /** Text of the close button, for example "Close" or "Cancel". */
  closeLabel: string;
  /**
   * Further actions placed after the close button, for example a submit
   * `Button` with visible text. Each action must keep its own name.
   */
  actions?: ReactNode;
  /** Element that receives focus when the dialog opens. Defaults to the first focusable element. */
  initialFocus?: PopupProps['initialFocus'];
  /** Element that receives focus after the dialog closes. Defaults to the trigger. */
  finalFocus?: PopupProps['finalFocus'];
  /** Extra class names appended to the popup. */
  className?: string;
  // Optional `never` members also reject these when props arrive through a spread.
  'aria-label'?: never;
  'aria-labelledby'?: never;
  'aria-describedby'?: never;
  role?: never;
};

/**
 * A modal dialog that requires its title, body and close button text, built
 * on Dialog.
 *
 * @remarks
 * TitledDialog renders a modal Dialog whose Title comes from `title`, an
 * optional Description from `description`, the `children` as the body, and a
 * footer with the close button followed by `actions`. The title names the
 * dialog and the description describes it, so you pass no ARIA attributes.
 * Base UI keeps the focus trap, Escape, outside press, scroll lock and focus
 * return. Types cannot check wording, translation or blank strings; a blank
 * `title` triggers a development warning. Use ConfirmDialog to confirm an
 * action and the Dialog parts for layouts this entry does not cover.
 *
 * @example
 * ```tsx
 * <TitledDialog
 *   trigger={<Button variant="outline">Edit profile</Button>}
 *   title="Edit profile"
 *   description="Changes are visible to your team."
 *   closeLabel="Cancel"
 *   actions={<Button type="submit" form="profile">Save</Button>}
 * >
 *   <form id="profile">…</form>
 * </TitledDialog>
 * ```
 */
export const TitledDialog = forwardRef<HTMLDivElement, TitledDialogProps>(
  function TitledDialog(
    {
      trigger,
      open,
      defaultOpen,
      onOpenChange,
      title,
      description,
      children,
      closeLabel,
      actions,
      initialFocus,
      finalFocus,
      className,
    },
    ref,
  ) {
    return (
      <Dialog.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined}
      >
        {trigger && <Dialog.Trigger render={trigger} />}
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup
            ref={ref}
            initialFocus={initialFocus}
            finalFocus={finalFocus}
            className={withClassName('ui-titled-dialog', className)}
          >
            <Dialog.Title>{title}</Dialog.Title>
            {description != null && description !== false && (
              <Dialog.Description>{description}</Dialog.Description>
            )}
            <div className="ui-titled-dialog__body">{children}</div>
            <div className="ui-titled-dialog__actions">
              <Dialog.Close render={<Button variant="outline" />}>
                {closeLabel}
              </Dialog.Close>
              {actions}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );
  },
);
