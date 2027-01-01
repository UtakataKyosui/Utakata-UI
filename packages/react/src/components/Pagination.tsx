import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type JSX,
} from 'react';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type PaginationPartProps<Tag extends keyof JSX.IntrinsicElements> =
  WithLismProps<
    Omit<ComponentPropsWithoutRef<Tag>, 'className'> & {
      className?: string;
    }
  >;

// Optional `never` members also reject these names when props arrive through a spread.
type AnchorProps = Omit<
  PaginationPartProps<'a'>,
  'href' | 'aria-current' | 'aria-disabled' | 'role'
> & {
  'aria-current'?: never;
  'aria-disabled'?: never;
  role?: never;
};

/**
 * Defaults to aria-label="ページ送り"; aria-labelledby replaces it. The
 * default name is Japanese; on a page in another language, pass `aria-label`
 * or `aria-labelledby` in the page language.
 */
export type PaginationRootProps = WithLismProps<PaginationPartProps<'nav'>>;

/**
 * Props for {@link Pagination}.Link: a native anchor to one page.
 *
 * @remarks
 * `href` is required; the consumer computes page URLs. Set `isCurrent` on the
 * current page only. `aria-current`, `aria-disabled` and `role` are rejected
 * because `isCurrent` owns them. Visible text is the accessible name; add
 * `aria-label` such as "3ページ" when a bare number is ambiguous.
 *
 * @defaultValue `isCurrent` is `false`.
 */
export type PaginationLinkProps = WithLismProps<
  AnchorProps & {
    href: string;
    /** The current page; renders aria-current="page". */
    isCurrent?: boolean;
    /**
     * @deprecated Use `isCurrent`, which wins when both are passed. It will be
     * removed in v2.
     */
    active?: boolean;
  }
>;

/**
 * An enabled Previous/Next needs a URL. When disabled it renders no href, is
 * removed from the Tab order and ignores clicks.
 */
export type PaginationDirectionProps = WithLismProps<
  AnchorProps &
    ({ disabled?: false; href: string } | { disabled: true; href?: never })
>;

/**
 * Props for {@link Pagination}.Ellipsis: a non-interactive marker for skipped pages.
 *
 * @remarks
 * Takes no children or `role`. The visual "…" is hidden from assistive
 * technology and `label` is read instead; adapt it to the context. The default
 * is Japanese; on a page in another language, pass `label` in the page language.
 *
 * @defaultValue `label` is `"省略されたページ"`.
 */
export type PaginationEllipsisProps = WithLismProps<
  Omit<PaginationPartProps<'span'>, 'children' | 'role'> & {
    children?: never;
    role?: never;
    /** Text read by assistive technology instead of the visual "…". */
    label?: string;
  }
>;

/** Named `nav` landmark that contains the page list. */
const Root = withLism(
  forwardRef<HTMLElement, PaginationRootProps>(function PaginationRoot(
    { className, ...props },
    ref,
  ) {
    return (
      <nav
        aria-label={props['aria-labelledby'] ? undefined : 'ページ送り'}
        {...props}
        ref={ref}
        className={withClassName('ui-pagination', className)}
      />
    );
  }),
);

/** Unordered list (`ul`) of page items. */
const List = withLism(
  forwardRef<HTMLUListElement, PaginationPartProps<'ul'>>(
    function PaginationList({ className, children, ...props }, ref) {
      return (
        <ul
          {...props}
          ref={ref}
          className={withClassName('ui-pagination__list', className)}
        >
          {children}
        </ul>
      );
    },
  ),
);

/** List item (`li`) holding one Link, Previous, Next or Ellipsis. */
const Item = withLism(
  forwardRef<HTMLLIElement, PaginationPartProps<'li'>>(function PaginationItem(
    { className, ...props },
    ref,
  ) {
    return (
      <li
        {...props}
        ref={ref}
        className={withClassName('ui-pagination__item', className)}
      />
    );
  }),
);

/** Anchor to a page; `isCurrent` marks the current page with `aria-current="page"`. */
const Link = withLism(
  forwardRef<HTMLAnchorElement, PaginationLinkProps>(function PaginationLink(
    { className, active = false, isCurrent = active, ...props },
    ref,
  ) {
    return (
      <a
        {...props}
        ref={ref}
        aria-current={isCurrent ? 'page' : undefined}
        className={withClassName('ui-pagination__link', className)}
      />
    );
  }),
);

type DirectionLinkProps = PaginationDirectionProps & {
  direction: 'previous' | 'next';
  forwardedRef: ForwardedRef<HTMLAnchorElement>;
};

function DirectionLink({
  className,
  direction,
  disabled = false,
  forwardedRef,
  onClick,
  ...props
}: DirectionLinkProps) {
  // A disabled link has no href, so it is not focusable and cannot navigate.
  const state = disabled
    ? { href: undefined, role: 'link', 'aria-disabled': true as const }
    : { onClick };
  return (
    <a
      {...props}
      {...state}
      ref={forwardedRef}
      className={withClassName(
        `ui-pagination__link ui-pagination__${direction}`,
        className,
      )}
    />
  );
}

/**
 * Link to the previous page; text defaults to "前のページ" (Japanese, so pass
 * children in the page language on other pages). Use `disabled` on the first page.
 */
const Previous = withLism(
  forwardRef<HTMLAnchorElement, PaginationDirectionProps>(
    function PaginationPrevious({ children = '前のページ', ...props }, ref) {
      return (
        <DirectionLink {...props} direction="previous" forwardedRef={ref}>
          {children}
        </DirectionLink>
      );
    },
  ),
);

/**
 * Link to the next page; text defaults to "次のページ" (Japanese, so pass
 * children in the page language on other pages). Use `disabled` on the last page.
 */
const Next = withLism(
  forwardRef<HTMLAnchorElement, PaginationDirectionProps>(
    function PaginationNext({ children = '次のページ', ...props }, ref) {
      return (
        <DirectionLink {...props} direction="next" forwardedRef={ref}>
          {children}
        </DirectionLink>
      );
    },
  ),
);

/** Marks skipped pages. It is not interactive. */
const Ellipsis = withLism(
  forwardRef<HTMLSpanElement, PaginationEllipsisProps>(
    function PaginationEllipsis(
      { className, label = '省略されたページ', ...props },
      ref,
    ) {
      return (
        <span
          {...props}
          ref={ref}
          className={withClassName('ui-pagination__ellipsis', className)}
        >
          <span aria-hidden="true">…</span>
          <span className="ui-pagination__hidden-text">{label}</span>
        </span>
      );
    },
  ),
);

/**
 * Navigation between pages using native links; the consumer owns page state.
 *
 * @remarks
 * Compose `Root > List > Item > Link | Previous | Next | Ellipsis`. The consumer
 * computes pages and URLs, and links work without JavaScript. Root defaults to
 * `aria-label="ページ送り"` unless `aria-labelledby` is set; give it a specific
 * name when several paginations exist. Mark at most one Link `isCurrent`. A
 * disabled Previous/Next renders no `href`, exposes `aria-disabled` and leaves
 * the Tab order. Do not nest Button inside links or use buttons for URL-based
 * pagination.
 *
 * @example
 * ```tsx
 * <Pagination.Root aria-label="Search results">
 *   <Pagination.List>
 *     <Pagination.Item>
 *       <Pagination.Previous disabled />
 *     </Pagination.Item>
 *     <Pagination.Item>
 *       <Pagination.Link href="?page=1" isCurrent>
 *         1
 *       </Pagination.Link>
 *     </Pagination.Item>
 *     <Pagination.Item>
 *       <Pagination.Ellipsis />
 *     </Pagination.Item>
 *     <Pagination.Item>
 *       <Pagination.Next href="?page=2" />
 *     </Pagination.Item>
 *   </Pagination.List>
 * </Pagination.Root>
 * ```
 */
export const Pagination = { Root, List, Item, Link, Previous, Next, Ellipsis };
