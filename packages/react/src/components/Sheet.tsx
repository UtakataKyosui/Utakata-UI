'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { SheetSide } from '../metadata/components/Sheet.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { Dialog } from './Dialog.js';
import { uiControlProps, type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Sheet}.Popup: Base UI Dialog popup props, Lism props and `side`.
 *
 * @remarks
 * The popup needs an accessible name; compose a `Sheet.Title` (or use
 * `aria-label`/`aria-labelledby`). Development builds warn when it is missing.
 * Keep the content free of fixed heights so it can scroll inside the popup.
 */
export type SheetPopupProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseDialog.Popup>, 'className'> & {
    className?: string;
    /**
     * Viewport edge the panel is attached to.
     *
     * @defaultValue 'right'
     */
    side?: SheetSide;
  }
>;

/**
 * Props for {@link Sheet}.Root: Base UI Dialog root props without `modal`.
 *
 * @remarks
 * A Sheet is always modal, so `modal` is typed as `never` and rejected at
 * typecheck time. For controlled use pass `open` with `onOpenChange`;
 * `defaultOpen` starts it open.
 *
 * @defaultValue `defaultOpen` is `false`.
 */
export type SheetRootProps<Payload = unknown> = Omit<
  BaseDialog.Root.Props<Payload>,
  'modal'
> & {
  /** A Sheet is always modal; the Dialog `modal` option is not available. */
  modal?: never;
};

const popupDiagnostics = {
  name: 'Sheet.Popup',
  fix: 'Provide a Sheet.Title or another accessible label.',
};

/** Container that owns the open state; the Dialog root with `modal` fixed to modal by type. */
function Root<Payload = unknown>(props: SheetRootProps<Payload>) {
  return <BaseDialog.Root {...props} />;
}

/**
 * The sheet surface, attached to one viewport edge. It is a Dialog popup, so
 * name it with `Sheet.Title` and include a `Sheet.Close`.
 */
const Popup = withLism(
  forwardRef<HTMLDivElement, SheetPopupProps>(function SheetPopup(
    { className, side = 'right', ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(popupDiagnostics, ref);
    return (
      <BaseDialog.Popup
        {...props}
        ref={accessibilityRef}
        data-side={side}
        className={withClassName(
          `ui-dialog__popup ui-sheet__popup ui-sheet__popup--${side}`,
          className,
        )}
      />
    );
  }),
);

/**
 * A modal panel attached to the top, right, bottom or left viewport edge,
 * composed from Base UI Dialog parts.
 *
 * @remarks
 * Compose `Root > Trigger + Portal > (Backdrop + Popup > (Title + Description + Close))`,
 * choosing the edge with `side` on `Sheet.Popup`. Base UI provides the modal
 * dialog role, focus trapping, scroll lock, Escape and backdrop dismissal and
 * focus restoration; Sheet adds edge placement, scrolling and a slide transition
 * that `prefers-reduced-motion` removes. The consumer supplies the Title, a
 * useful Description, a visible Close and the content. The sides are physical
 * (`left` stays left in right-to-left languages); size the panel with
 * `--ui-sheet-size`. There is no swipe gesture: use Drawer for that, Dialog for
 * a centered modal.
 *
 * @example
 * ```tsx
 * <Sheet.Root>
 *   <Sheet.Trigger>Open filters</Sheet.Trigger>
 *   <Sheet.Portal>
 *     <Sheet.Backdrop />
 *     <Sheet.Popup side="right">
 *       <Sheet.Title>Filters</Sheet.Title>
 *       <Sheet.Description>Narrow the list.</Sheet.Description>
 *       <Sheet.Close>Close</Sheet.Close>
 *     </Sheet.Popup>
 *   </Sheet.Portal>
 * </Sheet.Root>
 * ```
 */
export const Sheet = {
  Root,
  /** Button that opens the sheet; use `render` to render your own button. */
  Trigger: withLism(BaseDialog.Trigger, [], uiControlProps),
  /** Renders the Backdrop and Popup into a portal at the end of the document. */
  Portal: BaseDialog.Portal,
  /** Dimmed overlay behind the Popup; a pointer press on it dismisses the sheet. */
  Backdrop: Dialog.Backdrop,
  Popup,
  /** Heading that names the sheet; the Popup's accessible name comes from it. */
  Title: Dialog.Title,
  /** Paragraph that describes the sheet; exposed as its accessible description. */
  Description: Dialog.Description,
  /** Button that closes the sheet; include a visible one in every Popup. */
  Close: withLism(BaseDialog.Close, [], uiControlProps),
};
