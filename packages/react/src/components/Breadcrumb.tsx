'use client';

import { useRender } from '@base-ui/react/use-render';
import { type ComponentPropsWithoutRef, forwardRef, type JSX } from 'react';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type BreadcrumbPartProps<Tag extends keyof JSX.IntrinsicElements> =
  WithLismProps<
    Omit<ComponentPropsWithoutRef<Tag>, 'className'> & {
      className?: string;
    }
  >;

/**
 * Defaults to aria-label="パンくずリスト"; aria-labelledby replaces it. The
 * default name is Japanese; on a page in another language, pass `aria-label`
 * or `aria-labelledby` in the page language.
 */
export type BreadcrumbRootProps = WithLismProps<BreadcrumbPartProps<'nav'>>;

/**
 * A link needs a destination: pass href, or a `render` element such as a
 * router link that provides it.
 */
export type BreadcrumbLinkProps = WithLismProps<
  BreadcrumbPartProps<'a'> &
    (
      | { href: string; render?: useRender.RenderProp }
      | { href?: string; render: useRender.RenderProp }
    )
>;

// Optional `never` members also reject these names when props arrive through a spread.
/**
 * Props for {@link Breadcrumb}.Page: native `span` props plus Lism props.
 *
 * @remarks
 * Page always renders `aria-current="page"`, so passing `aria-current` is a
 * type error. Use it once, for the current location; it is not a link.
 */
export type BreadcrumbPageProps = WithLismProps<
  Omit<BreadcrumbPartProps<'span'>, 'aria-current'> & { 'aria-current'?: never }
>;

/**
 * Props for {@link Breadcrumb}.Separator: native `li` props plus Lism props.
 *
 * @remarks
 * Separator always renders `aria-hidden="true"`, so `aria-hidden` and `role` are
 * type errors. `children` default to `/`. Place it between Items as a sibling
 * `li`, never inside a Link.
 *
 * @defaultValue `children` is `"/"`.
 */
export type BreadcrumbDecorationProps = WithLismProps<
  Omit<BreadcrumbPartProps<'li'>, 'aria-hidden' | 'role'> & {
    'aria-hidden'?: never;
    role?: never;
  }
>;

/** Named `nav` landmark wrapping the list; labelled "パンくずリスト" unless `aria-labelledby` is set. */
const Root = withLism(
  forwardRef<HTMLElement, BreadcrumbRootProps>(function BreadcrumbRoot(
    { className, ...props },
    ref,
  ) {
    return (
      <nav
        aria-label={props['aria-labelledby'] ? undefined : 'パンくずリスト'}
        {...props}
        ref={ref}
        className={withClassName('ui-breadcrumb', className)}
      />
    );
  }),
);

/** Ordered list (`ol`) of Items and Separators. */
const List = withLism(
  forwardRef<HTMLOListElement, BreadcrumbPartProps<'ol'>>(
    function BreadcrumbList({ className, children, ...props }, ref) {
      return (
        <ol
          {...props}
          ref={ref}
          className={withClassName('ui-breadcrumb__list', className)}
        >
          {children}
        </ol>
      );
    },
  ),
);

/** One level of the hierarchy (`li`), holding a Link, the Page or an Ellipsis. */
const Item = withLism(
  forwardRef<HTMLLIElement, BreadcrumbPartProps<'li'>>(function BreadcrumbItem(
    { className, ...props },
    ref,
  ) {
    return (
      <li
        {...props}
        ref={ref}
        className={withClassName('ui-breadcrumb__item', className)}
      />
    );
  }),
);

/** Link to an ancestor level (`a`); needs `href` or a `render` element, e.g. a router link. */
const Link = withLism(
  forwardRef<HTMLAnchorElement, BreadcrumbLinkProps>(function BreadcrumbLink(
    { className, render, ...props },
    ref,
  ) {
    return useRender({
      defaultTagName: 'a',
      render,
      ref,
      props: {
        ...props,
        className: withClassName('ui-breadcrumb__link', className),
      },
    });
  }),
);

/** The current page; exposes aria-current="page" and is not a link. */
const Page = withLism(
  forwardRef<HTMLSpanElement, BreadcrumbPageProps>(function BreadcrumbPage(
    { className, ...props },
    ref,
  ) {
    return (
      <span
        {...props}
        ref={ref}
        aria-current="page"
        className={withClassName('ui-breadcrumb__page', className)}
      />
    );
  }),
);

/** A decorative list item between items; hidden from assistive technology. */
const Separator = withLism(
  forwardRef<HTMLLIElement, BreadcrumbDecorationProps>(
    function BreadcrumbSeparator({ className, children = '/', ...props }, ref) {
      return (
        <li
          {...props}
          ref={ref}
          aria-hidden="true"
          className={withClassName('ui-breadcrumb__separator', className)}
        >
          {children}
        </li>
      );
    },
  ),
);

/** A decorative mark for collapsed levels inside an Item; not interactive. */
const Ellipsis = withLism(
  forwardRef<
    HTMLSpanElement,
    Omit<BreadcrumbPartProps<'span'>, 'aria-hidden' | 'role'>
  >(function BreadcrumbEllipsis({ className, children = '…', ...props }, ref) {
    return (
      <span
        {...props}
        ref={ref}
        aria-hidden="true"
        className={withClassName('ui-breadcrumb__ellipsis', className)}
      >
        {children}
      </span>
    );
  }),
);

/**
 * A named navigation landmark showing the current location within a hierarchy.
 *
 * @remarks
 * Compose `Root > List > Item` (a `Link` or the single `Page`), with `Separator`
 * as a sibling `li` between Items. Separator and Ellipsis are `aria-hidden` and
 * not focusable; Ellipsis does not expand collapsed levels, so provide another
 * route to them if needed. The consumer supplies link text and a unique landmark
 * label when a page has several navigations.
 *
 * @example
 * ```tsx
 * <Breadcrumb.Root>
 *   <Breadcrumb.List>
 *     <Breadcrumb.Item>
 *       <Breadcrumb.Link href="/">ホーム</Breadcrumb.Link>
 *     </Breadcrumb.Item>
 *     <Breadcrumb.Separator />
 *     <Breadcrumb.Item>
 *       <Breadcrumb.Page>設定</Breadcrumb.Page>
 *     </Breadcrumb.Item>
 *   </Breadcrumb.List>
 * </Breadcrumb.Root>
 * ```
 */
export const Breadcrumb = { Root, List, Item, Link, Page, Separator, Ellipsis };
