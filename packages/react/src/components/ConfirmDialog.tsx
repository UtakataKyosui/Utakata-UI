'use client';

import {
  forwardRef,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AlertDialog } from './AlertDialog.js';
import { useIsoLayoutEffect } from './accessibility.js';
import { Button } from './Button.js';
import { withClassName } from './classNames.js';

/**
 * How {@link ConfirmDialog} opens: from its own `trigger` (uncontrolled), or
 * from controlled `open` and `onOpenChange`. A controlled dialog may also have
 * a `trigger`; without one, focus returns to the element focused before it
 * opened.
 */
export type ConfirmDialogOpenProps =
  // The uncontrolled member is listed last so that, when Props are missing,
  // TypeScript reports them against the common trigger form.
  | {
      /** Whether the dialog is open. Pair it with `onOpenChange`. */
      open: boolean;
      /**
       * Called when the dialog asks to open or close. Set `open` to the value
       * it receives. It is not called with `false` while `onConfirm` is pending.
       */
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
 * The text of a failed confirmation of {@link ConfirmDialog}. One of the two
 * names is required; `confirmErrorMessage` wins when both are passed.
 */
export type ConfirmDialogErrorProps =
  // The current name is listed last so that a missing message reports it.
  | {
      /**
       * @deprecated Use `confirmErrorMessage`, which takes the same value. It
       * will be removed in v2.
       */
      errorMessage: string | ((error: unknown) => string);
      confirmErrorMessage?: undefined;
    }
  | {
      /**
       * Message shown in an alert inside the dialog when `onConfirm` fails.
       * Pass a function to build the text from the thrown value.
       */
      confirmErrorMessage: string | ((error: unknown) => string);
      /**
       * @deprecated Use `confirmErrorMessage`, which takes the same value. It
       * will be removed in v2.
       */
      errorMessage?: string | ((error: unknown) => string);
    };

/**
 * Props for {@link ConfirmDialog}. The title, the consequence, both action
 * labels and the confirming handler are required; the dialog builds its own
 * title, description and actions, so `children` and naming ARIA attributes
 * are rejected.
 */
export type ConfirmDialogProps = ConfirmDialogOpenProps &
  ConfirmDialogErrorProps & {
    /** The question that names the dialog, for example "Delete report.pdf?". */
    title: string;
    /** The consequence of confirming, for example "This cannot be undone.". */
    description: string;
    /** Text of the confirming button, for example "Delete". */
    confirmLabel: string;
    /** Text of the cancel button. It receives the initial focus. */
    cancelLabel: string;
    /**
     * Text of the confirming button while `onConfirm` is pending, for example
     * "Deleting…". Without it the button keeps `confirmLabel`.
     */
    pendingLabel?: string;
    /**
     * Runs the confirmed action. Return a Promise for asynchronous work: the
     * dialog stays open and blocks a second confirmation until it settles,
     * closes when it resolves, and stays open with `confirmErrorMessage` when it
     * rejects. A synchronous throw is treated as a failure too.
     */
    // biome-ignore lint/suspicious/noConfusingVoidType: the handler returns nothing or a Promise.
    onConfirm: () => void | Promise<unknown>;
    /**
     * Visual style of the confirming button. Use `destructive` for actions
     * that delete or discard data.
     * @defaultValue 'solid'
     */
    variant?: 'solid' | 'destructive';
    /** Extra class names appended to the popup. */
    className?: string;
    // Optional `never` members also reject these when props arrive through a spread.
    children?: never;
    'aria-label'?: never;
    'aria-labelledby'?: never;
    'aria-describedby'?: never;
  };

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

type ErrorText = string | ((error: unknown) => string);

type Outcome = { failed: false } | { failed: true; reason: unknown };

/** Runs the handler; `onPending` fires only when it returns a Promise. */
async function runConfirmation(
  onConfirm: ConfirmDialogProps['onConfirm'],
  onPending: () => void,
): Promise<Outcome> {
  try {
    const result: unknown = onConfirm();
    if (isThenable(result)) {
      onPending();
      await result;
    }
    return { failed: false };
  } catch (reason) {
    return { failed: true, reason };
  }
}

/**
 * Open state that may be controlled. While `blocked` is set, requests to close
 * (Cancel, Escape) are ignored.
 */
function useOpenState(
  {
    open,
    defaultOpen,
    onOpenChange,
  }: {
    open: boolean | undefined;
    defaultOpen: boolean;
    onOpenChange: ((open: boolean) => void) | undefined;
  },
  blocked: { readonly current: boolean },
) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const changeOpen = (next: boolean) => {
    if (!next && blocked.current) return;
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  return [open ?? uncontrolledOpen, changeOpen] as const;
}

/**
 * Runs `onConfirm` once at a time. `pendingRef` blocks a second activation
 * before the pending state re-renders. When the work settles, the latest
 * `close` and `confirmErrorMessage` are used, so an owner that re-renders with a new
 * `onOpenChange` while the work is pending is the one asked to close.
 */
function useConfirmation(
  onConfirm: ConfirmDialogProps['onConfirm'],
  confirmErrorMessage: ErrorText,
  pendingRef: { current: boolean },
  close: () => void,
) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  const latest = useRef({ close, confirmErrorMessage });
  useIsoLayoutEffect(() => {
    latest.current = { close, confirmErrorMessage };
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function run() {
    if (pendingRef.current) return;
    setError('');
    const outcome = await runConfirmation(onConfirm, () => {
      pendingRef.current = true;
      setPending(true);
    });
    pendingRef.current = false;
    if (!mounted.current) return;
    setPending(false);
    const { close: closeNow, confirmErrorMessage: message } = latest.current;
    if (!outcome.failed) closeNow();
    else
      setError(
        typeof message === 'function' ? message(outcome.reason) : message,
      );
  }

  const confirm = () => {
    void run();
  };
  return { pending, error, setError, confirm };
}

/** Open state, the confirmation run and its message for one ConfirmDialog. */
function useConfirmDialog(
  props: Pick<
    ConfirmDialogProps,
    | 'open'
    | 'defaultOpen'
    | 'onOpenChange'
    | 'onConfirm'
    | 'confirmErrorMessage'
    | 'errorMessage'
  >,
) {
  const blocked = useRef(false);
  const [open, changeOpen] = useOpenState(
    {
      open: props.open,
      defaultOpen: props.defaultOpen ?? false,
      onOpenChange: props.onOpenChange,
    },
    blocked,
  );
  const cancel = () => changeOpen(false);
  const { pending, error, setError, confirm } = useConfirmation(
    props.onConfirm,
    // The types require one of the two names.
    (props.confirmErrorMessage ?? props.errorMessage) as ErrorText,
    blocked,
    cancel,
  );
  // A message from an earlier attempt does not carry over to the next opening.
  useEffect(() => {
    if (!open) setError('');
  }, [open, setError]);
  return { open, changeOpen, cancel, confirm, pending, error };
}

function confirmText(
  pending: boolean,
  { confirmLabel, pendingLabel }: ConfirmDialogProps,
) {
  return pending && pendingLabel ? pendingLabel : confirmLabel;
}

/**
 * A confirmation dialog that requires its title, consequence, action labels
 * and confirming handler, built on AlertDialog.
 *
 * @remarks
 * ConfirmDialog renders an AlertDialog whose Title and Description come from
 * `title` and `description`, followed by Cancel and the confirming button.
 * Focus starts on Cancel. Opening, Cancel and Escape never call `onConfirm`,
 * and outside presses do not close the dialog. When `onConfirm` returns a
 * Promise the confirming button stays focusable but is disabled
 * (`aria-disabled`) until it settles, and Cancel and Escape are blocked. The
 * dialog closes when the Promise resolves and focus returns to the trigger,
 * so do not close it yourself inside `onConfirm`;
 * when it rejects the dialog stays open and shows `confirmErrorMessage` in a
 * `role="alert"` element. Types cannot check wording, translation or blank
 * strings; a blank `title` triggers a development warning. When confirming
 * removes the trigger, decide where focus goes with controlled `open`. Use the
 * AlertDialog parts for layouts this entry does not cover.
 *
 * @example
 * ```tsx
 * <ConfirmDialog
 *   trigger={<Button variant="outline">Delete report.pdf</Button>}
 *   title="Delete report.pdf?"
 *   description="The file is deleted permanently and cannot be restored."
 *   cancelLabel="Cancel"
 *   confirmLabel="Delete"
 *   pendingLabel="Deleting…"
 *   confirmErrorMessage="The file could not be deleted. Try again."
 *   variant="destructive"
 *   onConfirm={() => fetch('/files/report.pdf', { method: 'DELETE' })}
 * />
 * ```
 */
export const ConfirmDialog = forwardRef<HTMLDivElement, ConfirmDialogProps>(
  function ConfirmDialog(props, ref) {
    const cancelRef = useRef<HTMLElement>(null);
    const { open, changeOpen, cancel, confirm, pending, error } =
      useConfirmDialog(props);
    const { trigger, title, description, variant, className } = props;
    return (
      <AlertDialog.Root open={open} onOpenChange={changeOpen}>
        {trigger && <AlertDialog.Trigger render={trigger} />}
        <AlertDialog.Portal>
          <AlertDialog.Backdrop />
          <AlertDialog.Popup
            ref={ref}
            initialFocus={cancelRef}
            className={withClassName('ui-confirm-dialog', className)}
          >
            <AlertDialog.Title>{title}</AlertDialog.Title>
            <AlertDialog.Description>{description}</AlertDialog.Description>
            <p role="alert" className="ui-confirm-dialog__error">
              {error}
            </p>
            <div className="ui-confirm-dialog__actions">
              {/* Both actions stay focusable while pending, so focus is not lost. */}
              <Button
                ref={cancelRef}
                variant="outline"
                disabled={pending}
                focusableWhenDisabled
                onClick={cancel}
              >
                {props.cancelLabel}
              </Button>
              <Button
                variant={variant ?? 'solid'}
                disabled={pending}
                focusableWhenDisabled
                onClick={confirm}
              >
                {confirmText(pending, props)}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    );
  },
);
