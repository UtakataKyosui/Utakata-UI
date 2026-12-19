import { cleanup, render, screen } from '@testing-library/react';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LinkButton, type LinkButtonProps } from '../components/LinkButton.js';
import {
  linkButtonManifest,
  linkButtonQualityRules,
} from '../metadata/components/LinkButton.js';
import { linkButtonChecks } from './quality/LinkButton.checks.js';
import { expectAutomatedQuality, settle } from './quality-helpers.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const basic: LinkButtonProps = { href: '/docs', children: 'Read the docs' };
const styled: LinkButtonProps = {
  href: 'https://example.com',
  children: 'Example (new tab)',
  target: '_blank',
  rel: 'noreferrer',
  variant: 'outline',
  size: 'lg',
  onClick: () => {},
  download: true,
};
// @ts-expect-error `href` is required: a link without a destination is not a link.
const noHref: LinkButtonProps = { children: 'Docs' };
// @ts-expect-error Visible link text is required.
const noChildren: LinkButtonProps = { href: '/docs' };
const base = { href: '/', children: 'Home' };
const withType: LinkButtonProps = {
  ...base,
  // @ts-expect-error `type` is a button attribute.
  type: 'submit',
};
const withDisabled: LinkButtonProps = {
  ...base,
  // @ts-expect-error Links cannot be disabled.
  disabled: true,
};
const withAriaDisabled: LinkButtonProps = {
  ...base,
  // @ts-expect-error aria-disabled would leave a focusable link that still navigates.
  'aria-disabled': true,
};
const withFormAction: LinkButtonProps = {
  ...base,
  // @ts-expect-error Form attributes belong to submit buttons.
  formAction: '/save',
};
const withName: LinkButtonProps = {
  ...base,
  // @ts-expect-error Links do not submit a name.
  name: 'go',
};
const withValue: LinkButtonProps = {
  ...base,
  // @ts-expect-error Links do not submit a value.
  value: 'go',
};
const withRole: LinkButtonProps = {
  ...base,
  // @ts-expect-error The role stays link.
  role: 'button',
};
const badVariant: LinkButtonProps = {
  ...base,
  // @ts-expect-error Only manifest variants are accepted.
  variant: 'neon',
};
const buttonProps = { type: 'button' as const, disabled: true };
const spreadButton = (
  // @ts-expect-error Spreads cannot bring button-only Props.
  <LinkButton href="/" {...buttonProps}>
    Home
  </LinkButton>
);
const noHrefProps = { children: 'Home' };
// @ts-expect-error Spreads without `href` are still rejected.
const spreadNoHref = <LinkButton {...noHrefProps} />;
void [
  basic,
  styled,
  noHref,
  noChildren,
  withType,
  withDisabled,
  withAriaDisabled,
  withFormAction,
  withName,
  withValue,
  withRole,
  badVariant,
  spreadButton,
  spreadNoHref,
];

// A minimal router link that renders an anchor, as router libraries do.
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'>>(
  function RouterLink(props, ref) {
    return <a {...props} ref={ref} data-router="" />;
  },
);

describe('LinkButton', () => {
  it('passes its automated quality rules without diagnostics', async () => {
    await expectAutomatedQuality(linkButtonQualityRules, linkButtonChecks);
  });

  it('keeps the manifest props aligned with the public contract', () => {
    expect(Object.keys(linkButtonManifest.props)).toEqual(
      expect.arrayContaining(['href', 'children', 'variant', 'size']),
    );
    expect(Object.keys(linkButtonManifest.props)).not.toContain('disabled');
    expect(linkButtonManifest.variants).toContain('link');
  });

  it('renders a router link through render and keeps href and classes', () => {
    render(
      <LinkButton href="/settings" render={<RouterLink />} variant="secondary">
        Open settings
      </LinkButton>,
    );
    const link = screen.getByRole('link', { name: 'Open settings' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/settings');
    expect(link).toHaveClass('ui-link-button', 'ui-button--secondary');
  });

  it('accepts Lism styling Props on the anchor', () => {
    render(
      <LinkButton href="/" w="100%">
        Home
      </LinkButton>,
    );
    expect(screen.getByRole('link', { name: 'Home' }).className).toMatch(
      /ui-link-button/,
    );
  });

  it('warns in development when the link has no text', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <LinkButton href="/">
        <svg aria-hidden="true" />
      </LinkButton>,
    );
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('LinkButton'),
      ),
    ).toBe(true);
  });

  it('warns in development when aria-label does not contain the visible text', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <LinkButton href="/pricing" aria-label="Plans">
        See pricing
      </LinkButton>,
    );
    await settle();
    expect(
      warn.mock.calls.some(
        ([message]) =>
          String(message).includes('LinkButton') &&
          String(message).includes(
            'does not contain the visible text "See pricing"',
          ),
      ),
    ).toBe(true);
  });

  it('warns in development when aria-labelledby does not contain the visible text', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <span id="other-name">Documentation home</span>
        <LinkButton href="/docs" aria-labelledby="other-name">
          Read the docs
        </LinkButton>
      </>,
    );
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('does not contain the visible text'),
      ),
    ).toBe(true);
  });

  it('does not warn when aria-label starts with the visible text, ignoring case and spaces', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <LinkButton href="/pricing" aria-label="see  PRICING for teams">
        See pricing
      </LinkButton>,
    );
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });

  it('compares against displayed text, also when it is aria-hidden', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <LinkButton href="/pricing" aria-label="Plans">
        <span aria-hidden="true">See pricing</span>
      </LinkButton>,
    );
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes(
          'does not contain the visible text "See pricing"',
        ),
      ),
    ).toBe(true);
  });

  it('does not compare a name that comes from the content itself', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <LinkButton href="/signup">
        <span>Sign</span>up
      </LinkButton>,
    );
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });

  it('reads a referenced label with the same inline joining as the visible text', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <span id="signup-label">
          <span>新規</span>
          <span>登録</span>
        </span>
        <LinkButton href="/ja/signup" aria-labelledby="signup-label">
          <span>新規</span>
          <span>登録</span>
        </LinkButton>
      </>,
    );
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps descendant names inside a referenced label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <span id="plans-label">
          <span role="img" aria-label="Plans">
            See pricing
          </span>
        </span>
        <LinkButton href="/pricing" aria-labelledby="plans-label">
          See pricing
        </LinkButton>
      </>,
    );
    await settle();
    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('does not contain the visible text'),
      ),
    ).toBe(true);
  });

  it('does not warn when a visible word is split across inline elements', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <LinkButton href="/signup" aria-label="Signup now">
          <span>Sign</span>up
        </LinkButton>
        <LinkButton href="/ja/signup" aria-label="新規登録はこちら">
          <span>新規</span>
          <span>登録</span>
        </LinkButton>
      </>,
    );
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn for meaningful link text', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<LinkButton href="/docs">Read the docs</LinkButton>);
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });
});
