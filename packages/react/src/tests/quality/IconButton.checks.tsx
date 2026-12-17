import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect } from 'vitest';
import { IconButton } from '../../components/IconButton.js';
import { iconButtonManifest } from '../../metadata/components/IconButton.js';
import type { QualityCheck } from '../../metadata/quality.js';
import { audit } from '../audit.js';

const icon = <svg viewBox="0 0 8 8" focusable="false" />;

export const iconButtonChecks: Record<string, QualityCheck> = {
  'icon-button.name': async () => {
    for (const variant of iconButtonManifest.variants)
      for (const size of iconButtonManifest.sizes) {
        const { container, unmount } = render(
          <IconButton
            icon={icon}
            label="Save draft"
            variant={variant}
            size={size}
          />,
        );
        const button = screen.getByRole('button', { name: 'Save draft' });
        expect(button.tagName).toBe('BUTTON');
        expect(button).toHaveAttribute('aria-label', 'Save draft');
        expect(button).toHaveClass(
          'ui-button--square',
          `ui-button--${variant}`,
          `ui-button--${size}`,
        );
        expect((await audit(container)).violations).toEqual([]);
        unmount();
      }
  },
  'icon-button.decorative-icon': () => {
    render(
      <IconButton
        icon={<span data-testid="glyph">Not the name</span>}
        label="Close"
      />,
    );
    const button = screen.getByRole('button', { name: 'Close' });
    expect(
      screen.getByTestId('glyph').closest('[aria-hidden="true"]'),
    ).not.toBe(null);
    expect(button).toHaveAccessibleName('Close');
    expect(button).not.toHaveAttribute('aria-labelledby');
  },
  'icon-button.behavior': () => {
    let clicks = 0;
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <IconButton ref={ref} icon={icon} label="Add" onClick={() => clicks++} />,
    );
    const button = screen.getByRole('button', { name: 'Add' });
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('type', 'button');
    expect(button.tabIndex).toBe(0);
    fireEvent.click(button);
    expect(clicks).toBe(1);
    rerender(
      <IconButton icon={icon} label="Add" disabled onClick={() => clicks++} />,
    );
    const disabled = screen.getByRole('button', { name: 'Add' });
    expect(disabled).toBeDisabled();
    fireEvent.click(disabled);
    expect(clicks).toBe(1);
  },
};
