/**
 * `@utakata-ui/react/hooks`: the public hooks of Utakata-UI.
 *
 * @remarks
 * This entry imports only the hook modules, not the component parts, so a
 * hook-only import does not bundle the components. Each hook is the same
 * declaration that the package root exports, and it reads the context of the
 * provider from `@utakata-ui/react/components` or the root:
 *
 * - `useToastManager` needs `Toast.Provider`.
 * - `useSidebar` needs `Sidebar.Provider`.
 *
 * @packageDocumentation
 */
export { useSidebar } from './components/sidebarState.js';
export { useToastManager } from './components/toastManager.js';
