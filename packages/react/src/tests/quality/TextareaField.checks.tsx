import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { expect } from 'vitest';
import { TextareaField } from '../../components/TextareaField.js';
import { textareaFieldManifest } from '../../metadata/components/TextareaField.js';
import type { QualityCheck } from '../../metadata/quality.js';
import { audit } from '../audit.js';
import { expectDisabledAndReadOnlyTextboxes } from '../quality-helpers.js';

function ErrorExample() {
  const [error, setError] = useState('Write at least 10 characters.');
  return (
    <>
      <TextareaField
        label="Message"
        description="Up to 500 characters."
        errorMessage={error}
        defaultValue="Hi"
      />
      <button type="button" onClick={() => setError('')}>
        Fix
      </button>
    </>
  );
}

function ControlledNote({ onValue }: { onValue: (value: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <TextareaField
      label="Note"
      name="note"
      value={value}
      onValueChange={(next) => {
        onValue(next);
        setValue(next);
      }}
    />
  );
}

export const textareaFieldChecks: Record<string, QualityCheck> = {
  'textarea-field.label': async () => {
    for (const size of textareaFieldManifest.sizes) {
      const ref = createRef<HTMLTextAreaElement>();
      const { container, unmount } = render(
        <TextareaField ref={ref} label="Message" size={size} />,
      );
      expect(container.querySelectorAll('textarea')).toHaveLength(1);
      const textarea = screen.getByRole('textbox', { name: 'Message' });
      expect(ref.current).toBe(textarea);
      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea).toHaveAttribute('rows', '3');
      expect(textarea).toHaveClass(`ui-textarea--${size}`);
      const label = screen.getByText('Message');
      expect(label.tagName).toBe('LABEL');
      expect((label as HTMLLabelElement).control).toBe(textarea);
      expect(textarea).not.toHaveAttribute('aria-invalid');
      expect((await audit(container)).violations).toEqual([]);
      unmount();
    }
    // A consumer id (for example for an error summary link) keeps the label.
    const { unmount } = render(
      <TextareaField id="contact-message" label="Message" />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Message' });
    expect(textarea).toHaveAttribute('id', 'contact-message');
    expect((screen.getByText('Message') as HTMLLabelElement).control).toBe(
      textarea,
    );
    unmount();
  },
  'textarea-field.description-error': async () => {
    const { container } = render(<ErrorExample />);
    const textarea = screen.getByRole('textbox', { name: 'Message' });
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAccessibleDescription(
      'Up to 500 characters. Write at least 10 characters.',
    );
    expect((await audit(container)).violations).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Fix' }));
    expect(textarea).not.toHaveAttribute('aria-invalid');
    expect(textarea).toHaveAccessibleDescription('Up to 500 characters.');
    expect(screen.queryByText('Write at least 10 characters.')).toBe(null);

    // Blank errors count as no error, so the textarea is never invalid without text.
    const blank = render(<TextareaField label="Comment" errorMessage="   " />);
    const comment = screen.getByRole('textbox', { name: 'Comment' });
    expect(comment).not.toHaveAttribute('aria-invalid');
    expect(comment).not.toHaveAttribute('aria-describedby');
    blank.unmount();
  },
  'textarea-field.value-form': () => {
    const values: string[] = [];
    const { container } = render(
      <form>
        <ControlledNote onValue={(value) => values.push(value)} />
        <TextareaField
          label="Address"
          name="address"
          defaultValue="Kyoto"
          rows={4}
          maxLength={200}
          onChange={(event) => values.push(event.currentTarget.value)}
        />
      </form>,
    );
    const note = screen.getByRole('textbox', { name: 'Note' });
    fireEvent.change(note, { target: { value: 'line 1\nline 2' } });
    expect(note).toHaveValue('line 1\nline 2');
    const address = screen.getByRole('textbox', { name: 'Address' });
    expect(address).toHaveAttribute('rows', '4');
    expect(address).toHaveAttribute('maxlength', '200');
    fireEvent.change(address, { target: { value: 'Osaka\nKita' } });
    expect(values).toEqual(['line 1\nline 2', 'Osaka\nKita']);
    const form = container.querySelector('form') as HTMLFormElement;
    expect(Object.fromEntries(new FormData(form))).toEqual({
      note: 'line 1\nline 2',
      address: 'Osaka\nKita',
    });
  },
  'textarea-field.states': () => {
    render(
      <>
        <TextareaField label="Disabled" disabled defaultValue="x" />
        <TextareaField label="Read only" readOnly defaultValue="kept" />
        <TextareaField label="Required" required />
      </>,
    );
    expectDisabledAndReadOnlyTextboxes();
    expect(screen.getByRole('textbox', { name: 'Required' })).toBeRequired();
  },
};
