import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect } from 'vitest';
import { ActionButton } from '../../components/ActionButton.js';
import { actionButtonManifest } from '../../metadata/components/ActionButton.js';
import type { QualityCheck } from '../../metadata/quality.js';
import { audit } from '../audit.js';

const icon = <svg viewBox="0 0 8 8" focusable="false" />;

export const actionButtonChecks: Record<string, QualityCheck> = {
  'action-button.name': async () => {
    for (const variant of actionButtonManifest.variants)
      for (const size of actionButtonManifest.sizes) {
        const { container, unmount } = render(
          <ActionButton
            label="Save draft"
            startIcon={icon}
            variant={variant}
            size={size}
          />,
        );
        const button = screen.getByRole('button', { name: 'Save draft' });
        expect(button.tagName).toBe('BUTTON');
        expect(button).toHaveTextContent('Save draft');
        expect(button).not.toHaveAttribute('aria-label');
        expect(button).toHaveClass(
          'ui-button',
          'ui-action-button',
          `ui-button--${variant}`,
          `ui-button--${size}`,
        );
        expect(button).not.toHaveClass('ui-button--square');
        expect((await audit(container)).violations).toEqual([]);
        unmount();
      }
  },
  'action-button.decorative-icons': () => {
    render(
      <ActionButton
        label="Next"
        startIcon={<span data-testid="start">Not the name</span>}
        endIcon={<span data-testid="end">Also not</span>}
      />,
    );
    const button = screen.getByRole('button', { name: 'Next' });
    for (const id of ['start', 'end'])
      expect(screen.getByTestId(id).closest('[aria-hidden="true"]')).not.toBe(
        null,
      );
    expect(button).toHaveAccessibleName('Next');
    expect(button).not.toHaveAttribute('aria-labelledby');
    // Without icons no empty wrapper is rendered.
    render(<ActionButton label="Plain" />);
    expect(
      screen
        .getByRole('button', { name: 'Plain' })
        .querySelector('[aria-hidden="true"]'),
    ).toBe(null);
  },
  'action-button.behavior': () => {
    let clicks = 0;
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <ActionButton ref={ref} label="Add" onClick={() => clicks++} />,
    );
    const button = screen.getByRole('button', { name: 'Add' });
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('type', 'button');
    expect(button.tabIndex).toBe(0);
    fireEvent.click(button);
    expect(clicks).toBe(1);
    rerender(<ActionButton label="Add" disabled onClick={() => clicks++} />);
    const disabled = screen.getByRole('button', { name: 'Add' });
    expect(disabled).toBeDisabled();
    fireEvent.click(disabled);
    expect(clicks).toBe(1);
    rerender(
      <ActionButton
        label="Add"
        disabled
        focusableWhenDisabled
        onClick={() => clicks++}
      />,
    );
    const focusable = screen.getByRole('button', { name: 'Add' });
    expect(focusable).toHaveAttribute('aria-disabled', 'true');
    expect(focusable.tabIndex).toBe(0);
    fireEvent.click(focusable);
    expect(clicks).toBe(1);
    rerender(<ActionButton label="Send" type="submit" />);
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute(
      'type',
      'submit',
    );
  },
};
