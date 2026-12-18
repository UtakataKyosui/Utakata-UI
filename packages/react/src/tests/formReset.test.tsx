import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { createRef, type Ref, StrictMode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Checkbox } from '../components/Checkbox.js';
import { RadioGroup } from '../components/RadioGroup.js';
import { settle } from './quality-helpers.js';

afterEach(cleanup);

type Probe = {
  ref: (input: HTMLInputElement | null) => (() => void) | undefined;
  attached: HTMLInputElement[];
  cleaned: HTMLInputElement[];
  nulls: number;
  live: Set<HTMLInputElement>;
};

/** Callback ref that subscribes per input and unsubscribes in its cleanup. */
function cleanupProbe(): Probe {
  const probe: Probe = {
    attached: [],
    cleaned: [],
    nulls: 0,
    live: new Set(),
    ref: (input) => {
      if (!input) {
        probe.nulls++;
        return undefined;
      }
      probe.attached.push(input);
      probe.live.add(input);
      return () => {
        probe.cleaned.push(input);
        probe.live.delete(input);
      };
    },
  };
  return probe;
}

const controls = [
  {
    name: 'Checkbox.Root',
    render: (
      inputRef: Ref<HTMLInputElement>,
      formRef?: Ref<HTMLFormElement>,
    ) => (
      <form ref={formRef}>
        <Checkbox.Root aria-label="Accept" name="terms" inputRef={inputRef} />
      </form>
    ),
    toggle: () =>
      fireEvent.click(screen.getByRole('checkbox', { name: 'Accept' })),
    checked: () =>
      screen
        .getByRole('checkbox', { name: 'Accept' })
        .getAttribute('aria-checked'),
  },
  {
    name: 'RadioGroup.Root',
    render: (
      inputRef: Ref<HTMLInputElement>,
      formRef?: Ref<HTMLFormElement>,
    ) => (
      <form ref={formRef}>
        <RadioGroup.Root aria-label="Plan" name="plan" inputRef={inputRef}>
          <RadioGroup.Item value="free">Free</RadioGroup.Item>
          <RadioGroup.Item value="pro">Pro</RadioGroup.Item>
        </RadioGroup.Root>
      </form>
    ),
    toggle: () => fireEvent.click(screen.getByRole('radio', { name: 'Pro' })),
    checked: () =>
      screen.getByRole('radio', { name: 'Pro' }).getAttribute('aria-checked'),
  },
] as const;

describe.each(controls)('$name inputRef lifecycle', (control) => {
  it('runs a returned cleanup once on unmount instead of calling the ref with null', () => {
    const probe = cleanupProbe();
    const { unmount } = render(control.render(probe.ref));
    expect(probe.live.size).toBe(1);
    unmount();
    expect(probe.live.size).toBe(0);
    expect(probe.cleaned).toEqual(probe.attached);
    expect(probe.nulls).toBe(0);
  });

  it('releases the old input before notifying the remounted one after form reset', async () => {
    const probe = cleanupProbe();
    const formRef = createRef<HTMLFormElement>();
    render(control.render(probe.ref, formRef));
    const first = probe.attached.at(-1);
    control.toggle();
    expect(control.checked()).toBe('true');
    act(() => formRef.current?.reset());
    await settle();
    expect(control.checked()).toBe('false');
    expect(probe.attached.at(-1)).not.toBe(first);
    expect(probe.cleaned).toContain(first);
    expect([...probe.live]).toEqual([probe.attached.at(-1)]);
    expect(new Set(probe.cleaned).size).toBe(probe.cleaned.length);
    expect(probe.nulls).toBe(0);
  });

  it('keeps a completed reset when a later reset in the same task is canceled', async () => {
    const formRef = createRef<HTMLFormElement>();
    render(control.render(createRef<HTMLInputElement>(), formRef));
    control.toggle();
    expect(control.checked()).toBe('true');
    const form = formRef.current;
    if (!form) throw new Error('form missing');
    act(() => {
      form.reset();
      const cancel = (event: Event) => event.preventDefault();
      form.addEventListener('reset', cancel, { once: true });
      form.reset();
    });
    await settle();
    expect(control.checked()).toBe('false');
  });

  it('cleans up once when the ref is replaced', () => {
    const first = cleanupProbe();
    const second = cleanupProbe();
    const { rerender } = render(control.render(first.ref));
    rerender(control.render(second.ref));
    expect(first.live.size).toBe(0);
    expect(first.cleaned).toEqual(first.attached);
    expect(second.live.size).toBe(1);
    expect(first.nulls + second.nulls).toBe(0);
  });

  it('leaves no subscription and no double cleanup under StrictMode', () => {
    const probe = cleanupProbe();
    const { unmount } = render(
      <StrictMode>{control.render(probe.ref)}</StrictMode>,
    );
    expect(probe.live.size).toBe(1);
    unmount();
    expect(probe.live.size).toBe(0);
    // StrictMode attaches the same input twice; each attach is released once.
    expect(probe.cleaned).toEqual(probe.attached);
  });

  it('keeps callback refs without a cleanup and object refs', () => {
    const calls: (HTMLInputElement | null)[] = [];
    const objectRef = createRef<HTMLInputElement>();
    const { unmount } = render(
      control.render((input) => void calls.push(input)),
    );
    expect(calls.at(-1)).toBeInstanceOf(HTMLInputElement);
    unmount();
    expect(calls.at(-1)).toBeNull();
    const second = render(control.render(objectRef));
    expect(objectRef.current).toBeInstanceOf(HTMLInputElement);
    second.unmount();
    expect(objectRef.current).toBeNull();
  });
});
