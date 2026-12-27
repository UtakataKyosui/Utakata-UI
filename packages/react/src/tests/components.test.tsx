import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Button } from '../components/Button.js';
import { Dialog } from '../components/Dialog.js';
import { Field } from '../components/Field.js';
import { componentManifest } from '../metadata/manifest.js';

describe('Button', () => {
  it('uses the manifest defaults and forwards native button behavior', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Button disabled ref={ref}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });

    expect(button).toBeDisabled();
    expect(button).toHaveClass('ui-button--solid', 'ui-button--md');
    expect(ref.current).toBe(button);
  });

  it('allows supported variants and sizes', () => {
    render(
      <Button size="lg" variant="outline">
        Cancel
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass(
      'ui-button--outline',
      'ui-button--lg',
    );
    expect(componentManifest.components.Button.variants).toContain('outline');
    expect(componentManifest.components.Button.sizes).toContain('lg');
  });

  it.each(['secondary', 'destructive', 'link'] as const)(
    'renders the %s variant as a native button with its own class',
    (variant) => {
      render(<Button variant={variant}>Action</Button>);
      const button = screen.getByRole('button', { name: 'Action' });
      expect(button).toHaveClass(`ui-button--${variant}`);
      expect(componentManifest.components.Button.variants).toContain(variant);
    },
  );

  it('adds a square target only for named icon-only buttons and keeps size', () => {
    render(
      <>
        <Button isIconOnly isSquare size="lg" aria-label="Add">
          +
        </Button>
        <Button isIconOnly aria-label="Plain">
          +
        </Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Add' })).toHaveClass(
      'ui-button--square',
      'ui-button--lg',
    );
    expect(screen.getByRole('button', { name: 'Plain' })).not.toHaveClass(
      'ui-button--square',
    );
    expect(screen.getByRole('button', { name: 'Add' })).not.toHaveAttribute(
      'issquare',
    );
  });

  it('does not activate a disabled destructive button', () => {
    let activations = 0;
    render(
      <Button variant="destructive" disabled onClick={() => activations++}>
        Delete account
      </Button>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    expect(activations).toBe(0);
  });

  it('keeps a link-styled action a button and navigation a real link', () => {
    render(
      <>
        <Button variant="link">Show details</Button>
        <a href="/docs">Documentation</a>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Show details' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Documentation' })).toBeTruthy();
  });
});

describe('Field', () => {
  it('associates the visible label and description with its control', () => {
    render(
      <Field.Root>
        <Field.Label>Email</Field.Label>
        <Field.Control type="email" />
        <Field.Description>Used for account updates.</Field.Description>
      </Field.Root>,
    );

    expect(
      screen.getByRole('textbox', { name: 'Email' }),
    ).toHaveAccessibleDescription('Used for account updates.');
  });
});

describe('Dialog', () => {
  it('opens a labelled modal and closes through its trigger control', async () => {
    render(
      <Dialog.Root>
        <Dialog.Trigger>Open preferences</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Dialog.Title>Preferences</Dialog.Title>
            <Dialog.Description>Choose your settings.</Dialog.Description>
            <Dialog.Close>Close</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open preferences' }));
    expect(
      await screen.findByRole('dialog', { name: 'Preferences' }),
    ).toBeVisible();
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      'Choose your settings.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
