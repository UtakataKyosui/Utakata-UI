'use client';

import { useRender } from '@base-ui/react/use-render';
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
} from 'react';
import type { ButtonSize, ButtonVariant } from '../metadata/manifest.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link LinkButton}: native anchor attributes, a required `href`
 * and visible link text, Button's `size` and `variant`, and Lism styling Props.
 *
 * @remarks
 * Button-only attributes are rejected by type, also when they arrive through a
 * spread: `type`, `disabled`, `aria-disabled`, `form`, `formAction`,
 * `formEncType`, `formMethod`, `formNoValidate`, `formTarget`, `name`, `value`
 * and `role`. A link always navigates, so it has no disabled state; render
 * text or a disabled Button when the destination is unavailable. `onClick`
 * stays available, for example for analytics, but `href` still decides where
 * the link goes.
 */
export type LinkButtonProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<'a'>,
    'className' | 'href' | 'children' | 'role' | 'type'
  > & {
    /** Extra class names appended after the component's own classes. */
    className?: string;
    /** Destination of the link. Required: a link without `href` is not a link. */
    href: string;
    /** Visible link text, which is the accessible name. Describe the destination. */
    children: ReactNode;
    /**
     * Link size: `sm`, `md` or `lg`, the same heights as Button.
     * @defaultValue 'md'
     */
    size?: ButtonSize;
    /**
     * Visual style, the same values as Button: `solid`, `secondary`,
     * `outline`, `ghost`, `destructive` or `link`.
     * @defaultValue 'solid'
     */
    variant?: ButtonVariant;
    /**
     * Replace the anchor, for example with a router link. The element must
     * still render an `a` that receives `href` and the other Props.
     */
    render?: useRender.RenderProp;
    // Optional `never` members also reject these when props arrive through a spread.
    type?: never;
    disabled?: never;
    'aria-disabled'?: never;
    form?: never;
    formAction?: never;
    formEncType?: never;
    formMethod?: never;
    formNoValidate?: never;
    formTarget?: never;
    name?: never;
    value?: never;
    role?: never;
  }
>;

const linkButtonTarget = {
  name: 'LinkButton',
  fix: 'Provide visible link text that describes the destination.',
  nameFromContent: true,
  labelInName: true,
};

/** Adds `noopener` to `rel` for `target="_blank"`, keeping the given tokens. */
function linkRel(target: string | undefined, rel: string | undefined) {
  if (target !== '_blank') return rel;
  const tokens = (rel ?? '').split(/\s+/).filter(Boolean);
  return tokens.some((token) => token.toLowerCase() === 'noopener')
    ? tokens.join(' ')
    : [...tokens, 'noopener'].join(' ');
}

/**
 * A navigation link that looks like a Button. It renders a native `a` with a
 * required `href`, so it keeps link semantics, the link context menu and
 * opening in a new tab, while sharing Button's variants and sizes.
 *
 * @remarks
 * Use it when activating the control goes to another page or location. Use
 * Button for actions on the current page. Its children are the visible text
 * and the accessible name. If you add `aria-label` or `aria-labelledby`,
 * start it with the visible text; development builds warn when the name does
 * not contain it (WCAG 2.5.3). With `target="_blank"` the component adds
 * `noopener` to `rel`. Tell people in the visible text when the link opens a
 * new window or downloads a file. Button-only Props such as `disabled` and
 * `type` are rejected by type.
 *
 * @example
 * ```tsx
 * <LinkButton href="/signup">Create an account</LinkButton>
 * <LinkButton href="https://example.com/help" target="_blank" variant="outline">
 *   Help (opens in a new tab)
 * </LinkButton>
 * ```
 */
export const LinkButton = withLism(
  forwardRef<HTMLAnchorElement, LinkButtonProps>(function LinkButton(
    {
      className,
      size = 'md',
      variant = 'solid',
      render,
      target,
      rel,
      ...props
    },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(linkButtonTarget, ref);
    return useRender({
      defaultTagName: 'a',
      render,
      ref: accessibilityRef,
      props: {
        ...props,
        target,
        rel: linkRel(target, rel),
        className: withClassName(
          `ui-button ui-button--${variant} ui-button--${size} ui-link-button ui-link-button--${variant} ui-link-button--${size}`,
          className,
        ),
      },
    });
  }),
);
