export interface HookManifest {
  /** What the hook is for, as shown in the packed usage guide. */
  description: string;
  /** Package entries that export the hook. */
  entries: readonly string[];
  /** Provider or element the hook depends on. */
  requires: string;
  /** What the application still has to provide or check. */
  accessibility: string;
}

/**
 * The public hooks. It is the source for the hook sections of `dist/USAGE.md`,
 * and tests compare it with the hooks entry, the documentation pages and the
 * consumer Skill. Hooks have no Props table, so they are kept apart from
 * `componentManifest`. It is not exported from the package.
 */
export const hookManifest: Readonly<Record<string, HookManifest>> = {
  useAccessibilityRef: {
    description:
      'Returns a ref for the element of your own custom control. In development it warns when the element has no accessible name source or when aria-labelledby or aria-describedby points to a missing element. It only attaches the ref when NODE_ENV is production.',
    entries: ['@utakata-ui/react/hooks'],
    requires:
      'No provider. Attach the returned ref to the one element that carries the role, and pass your own ref as the second argument.',
    accessibility:
      'Prefer a Utakata-UI component when one exists. The hook adds no role, label or keyboard behavior: build on a native element or supply them yourself. The absence of a warning does not prove accessibility; check with axe, a browser and assistive technology.',
  },
  useSidebar: {
    description:
      'Reads and changes the state of the nearest Sidebar.Provider, for controls that Sidebar.Trigger does not cover.',
    entries: ['@utakata-ui/react/hooks', '@utakata-ui/react'],
    requires: 'Call it inside Sidebar.Provider. It throws outside a provider.',
    accessibility:
      'Prefer Sidebar.Trigger, which sets aria-expanded and aria-controls and receives focus when a viewport change hides the focused part of the sidebar. A custom control must provide its own name and expanded state.',
  },
  useToastManager: {
    description:
      "Adds, updates and closes the toasts of the nearest Toast.Provider. It is Base UI's Toast.useToastManager, re-exported unchanged.",
    entries: ['@utakata-ui/react/hooks', '@utakata-ui/react'],
    requires:
      'Call it inside Toast.Provider, and render its toasts in one Toast.Viewport. It throws outside a provider.',
    accessibility:
      'Do not make a toast the only place for an error or an important action, and use timeout: 0 for a toast that must stay until it is closed.',
  },
};
