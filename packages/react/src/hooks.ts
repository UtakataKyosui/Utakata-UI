'use client';

/**
 * `@utakata-ui/react/hooks`: the public hooks of Utakata-UI.
 *
 * @remarks
 * This entry imports only the hook modules, not the component parts, so a
 * hook-only import does not bundle the components.
 *
 * - `useAccessibilityRef` needs no provider and is exported only here.
 * - `useToastManager` needs `Toast.Provider`.
 * - `useSidebar` needs `Sidebar.Provider`.
 *
 * `useToastManager` and `useSidebar` are the same declarations that the
 * package root exports, and read the context of the provider from
 * `@utakata-ui/react/components` or the root.
 *
 * @packageDocumentation
 */
import { type Ref, useMemo } from 'react';
import { useAccessibilityRef as useDiagnosticRef } from './components/accessibility.js';

export { useSidebar } from './components/sidebarState.js';
export { useToastManager } from './components/toastManager.js';

/** Describes a custom control to `useAccessibilityRef`. */
export interface AccessibilityRefTarget {
  /** Name of your component, shown in the warning. It is not the accessible name. */
  name: string;
  /**
   * How to fix a missing name, appended to the warning.
   *
   * @defaultValue 'Provide a label, aria-label, or a valid aria-labelledby.'
   */
  fix?: string;
  /**
   * Whether text content names the control, as it does for a button or a link.
   * Leave it off for roles that take no name from content, such as text boxes
   * and groups.
   *
   * @defaultValue false
   */
  nameFromContent?: boolean;
}

const defaultFix = 'Provide a label, aria-label, or a valid aria-labelledby.';

/**
 * Returns a ref for the element of a custom control. In development it warns
 * in the console when that element has no accessible name source, or when
 * `aria-labelledby` or `aria-describedby` points to a missing element.
 *
 * @remarks
 * Import it from `@utakata-ui/react/hooks`; the package root does not export
 * it. No provider is needed. Prefer a Utakata-UI component when one exists:
 * this hook adds no role, label or keyboard behavior, so the control must
 * supply them, for example by building on a native element.
 *
 * Pass the returned callback to the `ref` of the element that carries the
 * role, on one element per call. Your own `ref` may be a callback ref, an
 * object ref, `null` or `undefined`, and is attached and released with the
 * element. A cleanup returned by a callback ref runs once instead of a call
 * with `null`, on React 18 as well. `target` may be an inline object: the ref
 * is attached again only when a field of `target`, or `ref`, changes.
 *
 * Checks run after commit and again when the document changes, so labels
 * rendered elsewhere are found. The same problem on the same element is
 * reported once until it is fixed. Timers and the observer are released on
 * unmount. When `NODE_ENV` is `production` nothing is checked or observed and
 * only the ref is attached. Nothing runs during server rendering.
 *
 * The check looks for common name sources in the element's document. It does
 * not compute the full accessible name, does not look inside shadow roots,
 * and does not replace type checks, axe, or testing with a browser and
 * assistive technology. The wording of the warnings may change in any release.
 *
 * @param target - Describes the control in the warning.
 * @param ref - Your own ref to the same element.
 * @returns A callback ref for the element.
 *
 * @example
 * ```tsx
 * import { type ComponentPropsWithoutRef, forwardRef } from 'react';
 * import { useAccessibilityRef } from '@utakata-ui/react/hooks';
 *
 * const ColorInput = forwardRef<
 *   HTMLInputElement,
 *   Omit<ComponentPropsWithoutRef<'input'>, 'type'>
 * >(function ColorInput(props, ref) {
 *   const accessibilityRef = useAccessibilityRef(
 *     { name: 'ColorInput', fix: 'Add a label or pass aria-label.' },
 *     ref,
 *   );
 *   return <input {...props} ref={accessibilityRef} type="color" />;
 * });
 *
 * export const Example = () => (
 *   <label>
 *     Accent color <ColorInput name="accent" defaultValue="#1d4ed8" />
 *   </label>
 * );
 * ```
 */
export function useAccessibilityRef<T extends HTMLElement>(
  target: AccessibilityRefTarget,
  ref?: Ref<T>,
): (element: T | null) => void {
  const { name, fix = defaultFix, nameFromContent = false } = target;
  // Primitive dependencies keep the callback stable for inline targets.
  const diagnosticTarget = useMemo(
    () => ({ name, fix, nameFromContent }),
    [name, fix, nameFromContent],
  );
  return useDiagnosticRef(diagnosticTarget, ref);
}
