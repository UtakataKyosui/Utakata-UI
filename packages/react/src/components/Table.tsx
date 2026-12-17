import { type ComponentPropsWithoutRef, forwardRef, type JSX } from 'react';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type TablePartProps<Tag extends keyof JSX.IntrinsicElements> = WithLismProps<
  Omit<ComponentPropsWithoutRef<Tag>, 'className'> & {
    className?: string;
  }
>;

/**
 * Props for {@link Table}.Container: native `section` props plus Lism props.
 *
 * @remarks
 * Exactly one of `aria-label` or `aria-labelledby` is required (a type error
 * otherwise); referencing the Caption's id is the usual choice. `role` and
 * `tabIndex` are rejected because the container always renders as a focusable
 * region (`tabIndex={0}`) so keyboard users can scroll an overflowing table.
 */
export type TableContainerProps = WithLismProps<
  Omit<
    TablePartProps<'section'>,
    'role' | 'tabIndex' | 'aria-label' | 'aria-labelledby'
  > & {
    // Optional `never` members also reject these names when props arrive through a spread.
    role?: never;
    tabIndex?: never;
  } & (
      | { 'aria-label': string; 'aria-labelledby'?: never }
      | { 'aria-label'?: never; 'aria-labelledby': string }
    )
>;

/**
 * The only horizontal scroller. Any table can overflow at narrow widths or
 * high zoom, so the region is always named and focusable for keyboard
 * scrolling (Safari does not focus scroll containers by default).
 */
const Container = withLism(
  forwardRef<HTMLElement, TableContainerProps>(function TableContainer(
    { className, ...props },
    ref,
  ) {
    return (
      <section
        {...props}
        ref={ref}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be keyboard focusable to scroll it.
        tabIndex={0}
        className={withClassName('ui-table-container', className)}
      />
    );
  }),
);

/** Native `table` element; keeps table semantics inside the Container. */
const Root = withLism(
  forwardRef<HTMLTableElement, TablePartProps<'table'>>(function TableRoot(
    { className, children, ...props },
    ref,
  ) {
    return (
      <table
        {...props}
        ref={ref}
        className={withClassName('ui-table', className)}
      >
        {children}
      </table>
    );
  }),
);

/** Native `caption` that names the table; reference its `id` from the Container's `aria-labelledby`. */
const Caption = withLism(
  forwardRef<HTMLTableCaptionElement, TablePartProps<'caption'>>(
    function TableCaption({ className, ...props }, ref) {
      return (
        <caption
          {...props}
          ref={ref}
          className={withClassName('ui-table__caption', className)}
        />
      );
    },
  ),
);

/** Native `thead` holding the column header rows. */
const Header = withLism(
  forwardRef<HTMLTableSectionElement, TablePartProps<'thead'>>(
    function TableHeader({ className, children, ...props }, ref) {
      return (
        <thead
          {...props}
          ref={ref}
          className={withClassName('ui-table__header', className)}
        >
          {children}
        </thead>
      );
    },
  ),
);

/** Native `tbody` holding the data rows. */
const Body = withLism(
  forwardRef<HTMLTableSectionElement, TablePartProps<'tbody'>>(
    function TableBody({ className, children, ...props }, ref) {
      return (
        <tbody
          {...props}
          ref={ref}
          className={withClassName('ui-table__body', className)}
        >
          {children}
        </tbody>
      );
    },
  ),
);

/** Native `tfoot` for summary rows. */
const Footer = withLism(
  forwardRef<HTMLTableSectionElement, TablePartProps<'tfoot'>>(
    function TableFooter({ className, children, ...props }, ref) {
      return (
        <tfoot
          {...props}
          ref={ref}
          className={withClassName('ui-table__footer', className)}
        >
          {children}
        </tfoot>
      );
    },
  ),
);

/** Native `tr` grouping header and data cells. */
const Row = withLism(
  forwardRef<HTMLTableRowElement, TablePartProps<'tr'>>(function TableRow(
    { className, children, ...props },
    ref,
  ) {
    return (
      <tr
        {...props}
        ref={ref}
        className={withClassName('ui-table__row', className)}
      >
        {children}
      </tr>
    );
  }),
);

/**
 * Native `th` header cell; set `scope` (`col`, `row`, `colgroup` or `rowgroup`)
 * so assistive technology associates it with its cells.
 */
const Head = withLism(
  forwardRef<HTMLTableCellElement, TablePartProps<'th'>>(function TableHead(
    { className, ...props },
    ref,
  ) {
    return (
      <th
        {...props}
        ref={ref}
        className={withClassName('ui-table__head', className)}
      />
    );
  }),
);

/** Native `td` data cell; use `colSpan` for empty-state rows and `data-align="end"` for numeric columns. */
const Cell = withLism(
  forwardRef<HTMLTableCellElement, TablePartProps<'td'>>(function TableCell(
    { className, ...props },
    ref,
  ) {
    return (
      <td
        {...props}
        ref={ref}
        className={withClassName('ui-table__cell', className)}
      />
    );
  }),
);

/**
 * Props for {@link Table}.Head: native `th` props plus Lism props.
 *
 * @remarks
 * The consumer sets `scope` on each header cell; the component does not infer it.
 */
export type TableHeadProps = TablePartProps<'th'>;
/**
 * Props for {@link Table}.Cell: native `td` props plus Lism props (for example
 * `colSpan`, `rowSpan`).
 *
 * @remarks
 * Links and buttons placed in a cell need their own specific names.
 */
export type TableCellProps = TablePartProps<'td'>;

/**
 * A static, semantic data table with a named, keyboard-scrollable container.
 *
 * @remarks
 * Compose `Container > Root > Caption, Header/Body/Footer > Row > Head | Cell`.
 * Only Container scrolls horizontally; do not hide columns at narrow widths.
 * Sorting, selection, pagination and virtualization are composed by the
 * consumer. The consumer supplies the caption, header `scope` and cell control
 * labels. Do not use Table for layout.
 *
 * @example
 * ```tsx
 * <Table.Container aria-labelledby="invoices">
 *   <Table.Root>
 *     <Table.Caption id="invoices">Invoices</Table.Caption>
 *     <Table.Header>
 *       <Table.Row>
 *         <Table.Head scope="col">Number</Table.Head>
 *         <Table.Head scope="col">Amount</Table.Head>
 *       </Table.Row>
 *     </Table.Header>
 *     <Table.Body>
 *       <Table.Row>
 *         <Table.Head scope="row">INV-001</Table.Head>
 *         <Table.Cell data-align="end">1,000</Table.Cell>
 *       </Table.Row>
 *     </Table.Body>
 *   </Table.Root>
 * </Table.Container>
 * ```
 */
export const Table = {
  Container,
  Root,
  Caption,
  Header,
  Body,
  Footer,
  Row,
  Head,
  Cell,
};
