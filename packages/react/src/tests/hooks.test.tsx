import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef, type Ref, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EnExample from '../../../docs/examples/en/use-accessibility-ref.js';
import JaExample from '../../../docs/examples/use-accessibility-ref.js';
import * as hooks from '../hooks.js';
import { type AccessibilityRefTarget, useAccessibilityRef } from '../hooks.js';
import * as root from '../index.js';
import { hookManifest } from '../metadata/hooks.js';
import { audit } from './audit.js';
import { settle } from './quality-helpers.js';

const repoRoot = resolve(import.meta.dirname, '../../../..');
const defaultFix = 'Provide a label, aria-label, or a valid aria-labelledby.';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const messages = () => warn.mock.calls.map(([message]: unknown[]) => message);

type ControlProps = Omit<React.ComponentPropsWithoutRef<'button'>, 'ref'> & {
  target?: AccessibilityRefTarget;
  controlRef?: Ref<HTMLButtonElement> | undefined;
};

/** Passes a new target object on every render unless one is given. */
function Control({ target, controlRef, ...props }: ControlProps) {
  const ref = useAccessibilityRef(
    target ?? { name: 'Control', fix: 'Name it.' },
    controlRef,
  );
  return <button type="button" {...props} ref={ref} />;
}

describe('useAccessibilityRef diagnostics', () => {
  it('reports a missing name with the consumer name and fix', async () => {
    render(<Control />);
    await settle();
    expect(messages()).toEqual([
      '[Utakata-UI a11y] Control: No accessible name source was found. Name it.',
    ]);
  });

  it('uses a default fix and ignores text content unless it names the control', async () => {
    render(<Control target={{ name: 'Field' }}>Text</Control>);
    await settle();
    expect(messages()).toEqual([
      `[Utakata-UI a11y] Field: No accessible name source was found. ${defaultFix}`,
    ]);
  });

  it('accepts text content, aria-label, aria-labelledby and a label', async () => {
    render(
      <>
        <Control target={{ name: 'Text', nameFromContent: true }}>Save</Control>
        <Control aria-label="Close" />
        <Control aria-labelledby="external" />
        <span id="external">Add</span>
        <label htmlFor="labelled">Accent</label>
        <Control id="labelled" />
      </>,
    );
    await settle();
    expect(messages()).toEqual([]);
  });

  it('reports a dangling reference until it is fixed, and again when it breaks', async () => {
    const view = (id: string) => (
      <>
        <Control aria-label="Save" aria-describedby="hint" />
        <span id={id}>Hint</span>
      </>
    );
    const { rerender } = render(view('other'));
    await settle();
    expect(messages()).toEqual([
      expect.stringContaining(
        'aria-describedby must reference existing elements',
      ),
    ]);
    rerender(view('hint'));
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
    rerender(view('other'));
    await settle();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('reports the same problem once when an inline ref is attached again', async () => {
    const { rerender } = render(<Control controlRef={() => {}} />);
    await settle();
    rerender(<Control controlRef={() => {}} />);
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
    // A different element is a new report.
    rerender(<Control key="remounted" controlRef={() => {}} />);
    await settle();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('reports once under StrictMode', async () => {
    render(
      <StrictMode>
        <Control />
      </StrictMode>,
    );
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('leaves no timer, observer or warning after unmount', async () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const first = render(<Control />);
    first.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
    const second = render(<Control aria-label="Save" />);
    await settle();
    // The change schedules a check that the unmount must cancel.
    act(() => screen.getByRole('button').removeAttribute('aria-label'));
    second.unmount();
    await settle();
    expect(disconnect).toHaveBeenCalledTimes(2);
    expect(messages()).toEqual([]);
  });

  it('only attaches the ref in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const release = vi.fn();
    const ref = vi.fn(() => release);
    const { unmount } = render(<Control controlRef={ref} />);
    await settle();
    expect(ref).toHaveBeenCalledExactlyOnceWith(screen.getByRole('button'));
    unmount();
    expect(release).toHaveBeenCalledTimes(1);
    expect(observe).not.toHaveBeenCalled();
    expect(messages()).toEqual([]);
  });

  it('runs nothing on the server', () => {
    const ref = vi.fn();
    expect(renderToString(<Control controlRef={ref} />)).toContain('<button');
    expect(ref).not.toHaveBeenCalled();
    expect(messages()).toEqual([]);
  });
});

describe('useAccessibilityRef ref contract', () => {
  it('sets and clears an object ref, and accepts no ref', () => {
    const ref = createRef<HTMLButtonElement>();
    const { rerender, unmount } = render(
      <Control aria-label="Save" controlRef={ref} />,
    );
    const button = screen.getByRole('button');
    expect(ref.current).toBe(button);
    rerender(<Control aria-label="Save" controlRef={null} />);
    expect(ref.current).toBeNull();
    rerender(<Control aria-label="Save" controlRef={ref} />);
    expect(ref.current).toBe(button);
    unmount();
    expect(ref.current).toBeNull();
  });

  it('calls a callback ref with null when it returns no cleanup', () => {
    const calls: (HTMLButtonElement | null)[] = [];
    const { unmount } = render(
      <Control
        aria-label="Save"
        controlRef={(element) => void calls.push(element)}
      />,
    );
    const button = screen.getByRole('button');
    unmount();
    expect(calls).toEqual([button, null]);
  });

  it('releases the previous ref once before attaching its replacement', () => {
    const log: string[] = [];
    const tracked = (name: string) => (element: HTMLButtonElement | null) => {
      log.push(`${name}:${element ? 'attach' : 'null'}`);
      return () => void log.push(`${name}:release`);
    };
    const { rerender, unmount } = render(
      <Control aria-label="Save" controlRef={tracked('a')} />,
    );
    rerender(<Control aria-label="Save" controlRef={tracked('b')} />);
    unmount();
    expect(log).toEqual(['a:attach', 'a:release', 'b:attach', 'b:release']);
  });

  it('balances every attach with one release under StrictMode', () => {
    let live = 0;
    const attached = vi.fn();
    const ref = (element: HTMLButtonElement | null) => {
      attached(element);
      live++;
      return () => void live--;
    };
    const { unmount } = render(
      <StrictMode>
        <Control aria-label="Save" controlRef={ref} />
      </StrictMode>,
    );
    expect(live).toBe(1);
    unmount();
    expect(live).toBe(0);
    expect(attached).not.toHaveBeenCalledWith(null);
  });

  it('attaches again only when a field of the target changes', async () => {
    const ref = vi.fn();
    const { rerender } = render(<Control controlRef={ref} />);
    rerender(<Control controlRef={ref} title="Title" />);
    expect(ref).toHaveBeenCalledTimes(1);
    rerender(<Control controlRef={ref} target={{ name: 'Renamed' }} />);
    expect(ref).toHaveBeenCalledTimes(3);
    await settle();
    expect(messages()).toEqual([
      `[Utakata-UI a11y] Renamed: No accessible name source was found. ${defaultFix}`,
    ]);
  });
});

describe('public hook metadata and documentation', () => {
  const read = (path: string) => readFileSync(resolve(repoRoot, path), 'utf8');

  it('lists exactly the hooks of the hooks entry and where each is exported', () => {
    expect(Object.keys(hookManifest).sort()).toEqual(Object.keys(hooks).sort());
    for (const [name, { entries }] of Object.entries(hookManifest)) {
      expect(entries, name).toContain('@utakata-ui/react/hooks');
      expect(entries.includes('@utakata-ui/react'), name).toBe(name in root);
    }
  });

  it.each([
    'packages/docs/docs/04-(advanced)/hooks.mdx',
    'packages/docs/docs/en/04-(advanced)/hooks.mdx',
  ])('has a section for each public hook in %s', (path) => {
    const sections = [...read(path).matchAll(/^## `(use\w+)`/gm)].map(
      ([, name]) => name,
    );
    expect(sections.sort()).toEqual(Object.keys(hookManifest).sort());
  });

  it('names each public hook in the consumer Skill', () => {
    const skill = read('packages/react/skills/utakata-ui/SKILL.md');
    for (const name of Object.keys(hookManifest))
      expect(skill, name).toContain(`\`${name}\``);
  });

  it.each([
    ['English', EnExample, 'Accent color'],
    ['Japanese', JaExample, 'アクセントカラー'],
  ])(
    'renders the %s example without warnings or axe violations',
    async (_, Example, label) => {
      const { container } = render(<Example />);
      await settle();
      expect(screen.getByLabelText(label)).toHaveAttribute('type', 'color');
      expect(messages()).toEqual([]);
      expect((await audit(container)).violations).toEqual([]);
    },
  );
});
