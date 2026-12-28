import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { expect } from 'vitest';
import { TextField } from '../../components/TextField.js';
import { textFieldManifest } from '../../metadata/components/TextField.js';
import type { QualityCheck } from '../../metadata/quality.js';
import { audit } from '../audit.js';
import { expectDisabledAndReadOnlyTextboxes } from '../quality-helpers.js';

function ErrorExample() {
  const [error, setError] = useState('Enter an address such as a@b.jp.');
  return (
    <>
      <TextField
        label="Email"
        description="Used only for receipts."
        errorMessage={error}
        defaultValue="x"
      />
      <button type="button" onClick={() => setError('')}>
        Fix
      </button>
    </>
  );
}

function ControlledNickname({ onValue }: { onValue: (value: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <TextField
      label="Nickname"
      name="nickname"
      value={value}
      onValueChange={(next) => {
        onValue(next);
        setValue(next);
      }}
    />
  );
}

export const textFieldChecks: Record<string, QualityCheck> = {
  'text-field.label': async () => {
    for (const size of textFieldManifest.sizes) {
      const ref = createRef<HTMLInputElement>();
      const { container, unmount } = render(
        <TextField ref={ref} label="Email" type="email" size={size} />,
      );
      expect(container.querySelectorAll('input')).toHaveLength(1);
      const input = screen.getByRole('textbox', { name: 'Email' });
      expect(ref.current).toBe(input);
      expect(input).toHaveAttribute('type', 'email');
      expect(input).toHaveClass(`ui-input--${size}`);
      const label = screen.getByText('Email');
      expect(label.tagName).toBe('LABEL');
      expect((label as HTMLLabelElement).control).toBe(input);
      expect(input).not.toHaveAttribute('aria-invalid');
      expect((await audit(container)).violations).toEqual([]);
      unmount();
    }
    // A consumer id (for example for an error summary link) keeps the label.
    const { unmount } = render(<TextField id="contact-email" label="Email" />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('id', 'contact-email');
    expect((screen.getByText('Email') as HTMLLabelElement).control).toBe(input);
    unmount();
  },
  'text-field.description-error': async () => {
    const { container } = render(<ErrorExample />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(
      'Used only for receipts. Enter an address such as a@b.jp.',
    );
    expect((await audit(container)).violations).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Fix' }));
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAccessibleDescription('Used only for receipts.');
    expect(screen.queryByText('Enter an address such as a@b.jp.')).toBe(null);

    // Blank errors count as no error, so the input is never invalid without text.
    const blank = render(<TextField label="Name" errorMessage="   " />);
    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(name).not.toHaveAttribute('aria-invalid');
    expect(name).not.toHaveAttribute('aria-describedby');
    blank.unmount();
  },
  'text-field.value-form': () => {
    const values: string[] = [];
    const { container } = render(
      <form>
        <ControlledNickname onValue={(value) => values.push(value)} />
        <TextField
          label="City"
          name="city"
          defaultValue="Kyoto"
          onChange={(event) => values.push(event.currentTarget.value)}
        />
      </form>,
    );
    const nickname = screen.getByRole('textbox', { name: 'Nickname' });
    fireEvent.change(nickname, { target: { value: 'utakata' } });
    expect(nickname).toHaveValue('utakata');
    fireEvent.change(screen.getByRole('textbox', { name: 'City' }), {
      target: { value: 'Osaka' },
    });
    expect(values).toEqual(['utakata', 'Osaka']);
    const form = container.querySelector('form') as HTMLFormElement;
    expect(Object.fromEntries(new FormData(form))).toEqual({
      nickname: 'utakata',
      city: 'Osaka',
    });
  },
  'text-field.states': () => {
    render(
      <>
        <TextField label="Disabled" disabled defaultValue="x" />
        <TextField label="Read only" readOnly defaultValue="kept" />
        <TextField label="Required" required />
      </>,
    );
    expectDisabledAndReadOnlyTextboxes();
    expect(screen.getByRole('textbox', { name: 'Required' })).toBeRequired();
  },
};
