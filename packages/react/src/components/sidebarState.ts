'use client';

import { createContext, useContext } from 'react';

/** State shared by the parts of one `Sidebar.Provider`. */
export interface SidebarContextValue {
  /** Desktop expansion, and whether the narrow-viewport sheet is open. */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** True while the viewport is narrower than the breakpoint. */
  isMobile: boolean;
  /** Expanded (desktop) or open (narrow-viewport sheet) state of the sidebar. */
  expanded: boolean;
  toggle: () => void;
  id: string;
  triggerRef: { current: HTMLElement | null };
}

/**
 * Context of the nearest `Sidebar.Provider`. It lives in its own module so the
 * `@utakata-ui/react/hooks` entry can read sidebar state without importing the
 * Sidebar component parts, while both entries share this one context object.
 */
export const SidebarContext = createContext<SidebarContextValue | null>(null);

/**
 * Reads the sidebar state. `open` is the persistent (wide viewport) state,
 * `isMobile` tells whether the sheet is shown, and `expanded` is the state the
 * trigger currently controls.
 *
 * @remarks
 * Call it inside `Sidebar.Provider`; outside a provider it throws. Import it
 * from `@utakata-ui/react/hooks` (or the package root) and the provider from
 * `@utakata-ui/react/components` (or the root): every entry shares one context.
 * A custom control must provide its own name and `aria-expanded`; prefer
 * `Sidebar.Trigger`, which does.
 *
 * @example
 * ```tsx
 * function MenuButton() {
 *   const { expanded, toggle } = useSidebar();
 *   return (
 *     <Button aria-expanded={expanded} onClick={toggle}>
 *       Menu
 *     </Button>
 *   );
 * }
 * ```
 */
export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context)
    throw new Error('Sidebar parts must be used inside Sidebar.Provider.');
  return context;
}
