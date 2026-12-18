import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect } from 'vitest';
import { LinkButton } from '../../components/LinkButton.js';
import { linkButtonManifest } from '../../metadata/components/LinkButton.js';
import type { QualityCheck } from '../../metadata/quality.js';
import { audit } from '../audit.js';

export const linkButtonChecks: Record<string, QualityCheck> = {
  'link-button.link-semantics': async () => {
    for (const variant of linkButtonManifest.variants)
      for (const size of linkButtonManifest.sizes) {
        const { container, unmount } = render(
          <LinkButton href="/pricing" variant={variant} size={size}>
            See pricing
          </LinkButton>,
        );
        const link = screen.getByRole('link', { name: 'See pricing' });
        expect(link.tagName).toBe('A');
        expect(link).toHaveAttribute('href', '/pricing');
        expect(link).toHaveAccessibleName('See pricing');
        expect(link).toHaveClass(
          'ui-button',
          'ui-link-button',
          `ui-button--${variant}`,
          `ui-button--${size}`,
        );
        expect(screen.queryByRole('button')).toBe(null);
        expect((await audit(container)).violations).toEqual([]);
        unmount();
      }
  },
  'link-button.no-button-semantics': () => {
    let clicks = 0;
    const ref = createRef<HTMLAnchorElement>();
    render(
      <LinkButton
        ref={ref}
        href="#details"
        onClick={(event) => {
          event.preventDefault();
          clicks++;
        }}
      >
        Read the details
      </LinkButton>,
    );
    const link = screen.getByRole('link', { name: 'Read the details' });
    expect(ref.current).toBe(link);
    for (const attribute of ['role', 'type', 'disabled', 'aria-disabled'])
      expect(link).not.toHaveAttribute(attribute);
    expect(link.tabIndex).toBe(0);
    fireEvent.click(link);
    expect(clicks).toBe(1);
  },
  'link-button.new-window': () => {
    render(
      <>
        <LinkButton href="https://example.com/a" target="_blank">
          Opens in a new tab
        </LinkButton>
        <LinkButton
          href="https://example.com/b"
          target="_blank"
          rel="noreferrer external"
        >
          Partner site (new tab)
        </LinkButton>
        <LinkButton href="https://example.com/c" target="_blank" rel="NoOpener">
          Already safe (new tab)
        </LinkButton>
        <LinkButton href="/same-tab" rel="next">
          Next page
        </LinkButton>
      </>,
    );
    const rel = (name: string) =>
      screen.getByRole('link', { name }).getAttribute('rel');
    expect(rel('Opens in a new tab')).toBe('noopener');
    expect(rel('Partner site (new tab)')).toBe('noreferrer external noopener');
    expect(rel('Already safe (new tab)')).toBe('NoOpener');
    expect(rel('Next page')).toBe('next');
  },
};
