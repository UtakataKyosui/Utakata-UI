import { type Ref, useCallback, useRef, useState } from 'react';

/**
 * Base UI keeps the checked state in React, so a native form reset only
 * resets its hidden input. Remount the control after reset so the visible
 * state, aria-checked and the submitted value return to defaultChecked
 * (controlled consumers reset their own state).
 *
 * The forwarded `inputRef` keeps React's ref contract: a callback ref that
 * returns a cleanup (React 19) has that cleanup run exactly once on detach,
 * ref replacement or the remount after a reset, instead of being called with
 * `null`; callback refs without a cleanup and object refs receive `null`.
 * The previous input is always released before the next one is attached.
 */
export function useFormResetKey(inputRef: Ref<HTMLInputElement> | undefined) {
  const [key, setKey] = useState(0);
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const refCleanup = useRef<(() => void) | undefined>(undefined);
  const ref = useCallback(
    (input: HTMLInputElement | null) => {
      cleanup.current?.();
      cleanup.current = undefined;
      if (typeof inputRef === 'function') {
        if (!input && refCleanup.current) {
          const release = refCleanup.current;
          refCleanup.current = undefined;
          release();
        } else {
          // Release a cleanup the previous input left behind before
          // notifying the next one, in case no detach call came between.
          const release = refCleanup.current;
          refCleanup.current = undefined;
          release?.();
          const result: unknown = inputRef(input);
          refCleanup.current =
            typeof result === 'function' ? (result as () => void) : undefined;
        }
      } else if (inputRef) inputRef.current = input;
      const form = input?.form;
      if (!form) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      // The reset event fires before the form restores its controls.
      const onReset = (event: Event) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          // Ancestor/React reset handlers run after this native listener.
          if (!event.defaultPrevented) setKey((value) => value + 1);
        }, 0);
      };
      form.addEventListener('reset', onReset);
      // A pending reset is kept when the ref is only re-attached (for example
      // an inline inputRef re-created by a render from an onReset handler);
      // after unmount the queued state update does nothing.
      cleanup.current = () => form.removeEventListener('reset', onReset);
    },
    [inputRef],
  );
  return [key, ref] as const;
}
