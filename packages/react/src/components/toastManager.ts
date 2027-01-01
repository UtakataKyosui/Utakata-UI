'use client';

import { Toast as BaseToast } from '@base-ui/react/toast';

/**
 * Adds, updates and closes toasts rendered under the nearest Toast.Provider.
 *
 * @remarks
 * This is Base UI's `Toast.useToastManager`, re-exported unchanged; Utakata-UI
 * adds no arguments or return values of its own. Call it inside
 * `Toast.Provider`. It lives in its own module so the
 * `@utakata-ui/react/hooks` entry does not import the Toast component parts;
 * the package root, `@utakata-ui/react/hooks` and `Toast.Provider` from
 * `@utakata-ui/react/components` all use the same Base UI context.
 *
 * @example
 * ```tsx
 * function SaveButton() {
 *   const manager = useToastManager();
 *   return (
 *     <Button onClick={() => manager.add({ title: 'Saved' })}>Save</Button>
 *   );
 * }
 * ```
 */
export const useToastManager = BaseToast.useToastManager;
