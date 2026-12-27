import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as components from '../components.js';
import * as hooks from '../hooks.js';
import * as root from '../index.js';
import { componentManifest } from '../metadata/manifest.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Value exports that stay on the package root only (and `componentManifest`
// also on `@utakata-ui/react/manifest`).
const rootOnly = [
  'componentManifest',
  'evaluateQuality',
  'formatQualityReport',
  'matchRequest',
  'qualityRules',
];
// Hooks that the root exported before the subpaths existed. New hooks are
// exported from `@utakata-ui/react/hooks` only.
const rootHooks = ['useSidebar', 'useToastManager'];
const publicHooks = ['useAccessibilityRef', ...rootHooks];

const packageJson = JSON.parse(
  readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8'),
) as { exports: Record<string, unknown> };

describe('public entry points', () => {
  it('declares the components and hooks subpaths next to the existing entries', () => {
    expect(Object.keys(packageJson.exports).sort()).toEqual(
      ['.', './components', './hooks', './manifest', './styles.css'].sort(),
    );
    expect(packageJson.exports['./components']).toEqual({
      types: './dist/components.d.ts',
      import: './dist/components.js',
    });
    expect(packageJson.exports['./hooks']).toEqual({
      types: './dist/hooks.d.ts',
      import: './dist/hooks.js',
    });
    // No wildcard subpath exposes internal modules.
    expect(
      Object.keys(packageJson.exports).some((key) => key.includes('*')),
    ).toBe(false);
  });

  it('exports only hooks from the hooks entry', () => {
    expect(Object.keys(hooks).sort()).toEqual(publicHooks);
  });

  it('exports no hooks from the components entry', () => {
    expect(
      Object.keys(components).filter((name) => /^use[A-Z]/.test(name)),
    ).toEqual([]);
  });

  it('keeps every root export and adds nothing new to the root', () => {
    expect(Object.keys(root).sort()).toEqual(
      [...Object.keys(components), ...rootHooks, ...rootOnly].sort(),
    );
  });

  it('re-exports the same declarations as the root from both subpaths', () => {
    const rootValues = root as Record<string, unknown>;
    for (const [name, value] of Object.entries(components))
      expect(value, name).toBe(rootValues[name]);
    for (const name of rootHooks)
      expect((hooks as Record<string, unknown>)[name], name).toBe(
        rootValues[name],
      );
  });

  it('exports every manifest component from the components entry', () => {
    for (const name of Object.keys(componentManifest.components))
      expect(components, name).toHaveProperty(name);
  });
});

type UseToastManager = typeof hooks.useToastManager;

function AddToast({ useManager }: { useManager: UseToastManager }) {
  const manager = useManager();
  return (
    <button type="button" onClick={() => manager.add({ title: 'Saved' })}>
      Save
    </button>
  );
}

function ToastList({ useManager }: { useManager: UseToastManager }) {
  const { toasts } = useManager();
  return toasts.map((toast) => (
    <components.Toast.Root key={toast.id} toast={toast}>
      <components.Toast.Content>
        <components.Toast.Title />
      </components.Toast.Content>
    </components.Toast.Root>
  ));
}

function SidebarState() {
  const { open } = hooks.useSidebar();
  return <output>{open ? 'open' : 'closed'}</output>;
}

describe('mixing entry points', () => {
  it.each([
    ['components', components.Toast.Provider],
    ['root', root.Toast.Provider],
  ])(
    'shows a toast added with the hooks entry under the %s Toast.Provider',
    (_, Provider) => {
      render(
        <Provider>
          <AddToast useManager={hooks.useToastManager} />
          <components.Toast.Portal>
            <components.Toast.Viewport aria-label="Notifications">
              <ToastList useManager={root.useToastManager} />
            </components.Toast.Viewport>
          </components.Toast.Portal>
        </Provider>,
      );
      act(() => screen.getByRole('button', { name: 'Save' }).click());
      expect(screen.getByText('Saved')).toBeInTheDocument();
    },
  );

  it('reads the components Sidebar.Provider state with the hooks useSidebar', () => {
    render(
      <components.Sidebar.Provider defaultOpen={false}>
        <SidebarState />
        <root.Sidebar.Trigger>Menu</root.Sidebar.Trigger>
      </components.Sidebar.Provider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('closed');
    act(() => screen.getByRole('button', { name: 'Menu' }).click());
    expect(screen.getByRole('status')).toHaveTextContent('open');
  });

  it('throws outside Sidebar.Provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<SidebarState />)).toThrow(
      'Sidebar parts must be used inside Sidebar.Provider.',
    );
  });
});
