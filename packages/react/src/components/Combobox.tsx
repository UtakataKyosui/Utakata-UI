'use client';

import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type ComboboxPartProps<T extends ElementType> = WithLismProps<
  ComponentPropsWithoutRef<T> & {
    className?: string;
  }
>;

/**
 * Single selection with the input outside the popup. Multiple selection,
 * chips, inline lists, grids and virtualization are not provided.
 */
export type ComboboxRootProps<Value, Item = Value> = Omit<
  BaseCombobox.Root.Props<Value, false, Item>,
  'multiple' | 'inline' | 'grid' | 'virtualized'
> & {
  multiple?: never;
  inline?: never;
  grid?: never;
  virtualized?: never;
};

/** Input needs a name from Field.Label, a label element, aria-label or aria-labelledby. */
export type ComboboxInputProps = WithLismProps<
  ComboboxPartProps<typeof BaseCombobox.Input>
>;

/**
 * Use plain text or numbers for the visible name; text mixed with values, such
 * as `Close {title}`, is accepted. With rich children such as icons or JSX
 * wrappers, supply aria-label or aria-labelledby.
 * Verify that the rendered name is meaningful and any referenced ID exists.
 */
export type ComboboxButtonAccessibilityProps =
  | {
      children:
        | string
        | number
        | readonly [string | number, ...(string | number)[]];
    }
  | { 'aria-label': string }
  | { 'aria-labelledby': string };

/** Named button that opens the options. */
export type ComboboxTriggerProps = WithLismProps<
  ComboboxPartProps<typeof BaseCombobox.Trigger> &
    ComboboxButtonAccessibilityProps
>;

/** Named button that clears the current selection. */
export type ComboboxClearProps = WithLismProps<
  ComboboxPartProps<typeof BaseCombobox.Clear> &
    ComboboxButtonAccessibilityProps
>;

const inputTarget = {
  name: 'Combobox.Input',
  fix: 'Place it in Field.Root with a Field.Label, or provide a label element, aria-label or aria-labelledby. A placeholder is not a name.',
};
const triggerTarget = {
  name: 'Combobox.Trigger',
  fix: 'Provide aria-label (for example "Show options") or a valid aria-labelledby.',
  nameFromContent: true,
};
const clearTarget = {
  name: 'Combobox.Clear',
  fix: 'Provide aria-label (for example "Clear") or a valid aria-labelledby.',
  nameFromContent: true,
};

/** Owns the selected item, input text and open state; single selection only. */
function Root<Value, Item = Value>(props: ComboboxRootProps<Value, Item>) {
  return (
    <BaseCombobox.Root
      {...props}
      multiple={false}
      inline={false}
      grid={false}
      virtualized={false}
    />
  );
}

/** Visual frame around the Input and its Clear and Trigger buttons. */
const InputGroup = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.InputGroup>>(
    function ComboboxInputGroup({ className, ...props }, ref) {
      return (
        <BaseCombobox.InputGroup
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__input-group', className)}
        />
      );
    },
  ),
);

/** Text input with `role="combobox"` that filters the options; focus stays here while options are highlighted. */
const Input = withLism(
  forwardRef<HTMLInputElement, ComboboxInputProps>(function ComboboxInput(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(inputTarget, ref);
    return (
      <BaseCombobox.Input
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-combobox__input', className)}
      />
    );
  }),
);

/** Named, pointer-only button (outside the Tab order) that opens the options. */
const Trigger = withLism(
  forwardRef<HTMLButtonElement, ComboboxTriggerProps>(function ComboboxTrigger(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(triggerTarget, ref);
    return (
      <BaseCombobox.Trigger
        {...props}
        // Base UI would otherwise label the button with Field.Label and ignore aria-label.
        aria-labelledby={props['aria-labelledby']}
        ref={accessibilityRef}
        className={withClassName('ui-combobox__trigger', className)}
      />
    );
  }),
);

/** Named, pointer-only button (outside the Tab order) shown while a value exists; clears the selection. */
const Clear = withLism(
  forwardRef<HTMLButtonElement, ComboboxClearProps>(function ComboboxClear(
    { className, children = null, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(clearTarget, ref);
    // Without children, CSS draws the clear mark instead of Base UI's "x" text,
    // so the visible glyph is not text that differs from the accessible name.
    return (
      <BaseCombobox.Clear
        {...props}
        // Base UI would otherwise label the button with Field.Label and ignore aria-label.
        aria-labelledby={props['aria-labelledby']}
        ref={accessibilityRef}
        className={withClassName('ui-combobox__clear', className)}
      >
        {children}
      </BaseCombobox.Clear>
    );
  }),
);

/** Positions the Popup relative to the input (`side`, `align`, `sideOffset`). */
const Positioner = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.Positioner>>(
    function ComboboxPositioner({ className, ...props }, ref) {
      return (
        <BaseCombobox.Positioner
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__positioner', className)}
        />
      );
    },
  ),
);

/** Surface that contains the Empty message and the List. */
const Popup = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.Popup>>(
    function ComboboxPopup({ className, ...props }, ref) {
      return (
        <BaseCombobox.Popup
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__popup', className)}
        />
      );
    },
  ),
);

/** Listbox of options; accepts a render function over the filtered items. */
const List = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.List>>(
    function ComboboxList({ className, ...props }, ref) {
      return (
        <BaseCombobox.List
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__list', className)}
        />
      );
    },
  ),
);

/** Always mounted live region; it shows its children only while no item matches. */
const Empty = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.Empty>>(
    function ComboboxEmpty({ className, ...props }, ref) {
      return (
        <BaseCombobox.Empty
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__empty', className)}
        />
      );
    },
  ),
);

/** One selectable option (`role="option"`); `value` is the item object. */
const Item = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.Item>>(
    function ComboboxItem({ className, ...props }, ref) {
      return (
        <BaseCombobox.Item
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__item', className)}
        />
      );
    },
  ),
);

/** Glyph marking the selected Item, so selection is not shown by color alone. */
const ItemIndicator = withLism(
  forwardRef<
    HTMLSpanElement,
    ComboboxPartProps<typeof BaseCombobox.ItemIndicator>
  >(function ComboboxItemIndicator(
    { className, children = null, ...props },
    ref,
  ) {
    // Without children, CSS draws the check mark instead of Base UI's emoji glyph.
    return (
      <BaseCombobox.ItemIndicator
        {...props}
        ref={ref}
        className={withClassName('ui-combobox__item-indicator', className)}
      >
        {children}
      </BaseCombobox.ItemIndicator>
    );
  }),
);

/** Section of related Items, named by a GroupLabel. */
const Group = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.Group>>(
    function ComboboxGroup({ className, ...props }, ref) {
      return (
        <BaseCombobox.Group
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__group', className)}
        />
      );
    },
  ),
);

/** Visible heading that names its Group. */
const GroupLabel = withLism(
  forwardRef<HTMLDivElement, ComboboxPartProps<typeof BaseCombobox.GroupLabel>>(
    function ComboboxGroupLabel({ className, ...props }, ref) {
      return (
        <BaseCombobox.GroupLabel
          {...props}
          ref={ref}
          className={withClassName('ui-combobox__group-label', className)}
        />
      );
    },
  ),
);

/**
 * A single-selection searchable combobox built on Base UI Combobox: a text
 * input that filters a portalled listbox of options.
 *
 * @remarks
 * Compose `Root > InputGroup > Input` (+ optional `Clear` and `Trigger`), then
 * `Portal > Positioner > Popup > Empty + List > Item (+ ItemIndicator)`. Pass
 * `items` as value/label objects to Root and render List children as a function
 * over the filtered items. Selection is single only; typed text that matches no
 * item is not a value. The consumer names the Input (Field.Label, a label
 * element, `aria-label` or `aria-labelledby`), names Trigger and Clear (required
 * by types), and provides the localized no-results text in Empty and any
 * asynchronous loading announcements. Empty announces that text, so do not hide
 * it with CSS or render it conditionally. Do not add Enter, Escape or arrow-key
 * handlers; Base UI keeps focus in the input and ignores Enter during IME
 * composition. Use Select for a fixed list without search and NativeSelect for
 * the native picker.
 *
 * @example
 * ```tsx
 * <Field.Root>
 *   <Field.Label>Fruit</Field.Label>
 *   <Combobox.Root name="fruit" items={[{ value: 'apple', label: 'Apple' }]}>
 *     <Combobox.InputGroup>
 *       <Combobox.Input placeholder="Search fruit" />
 *       <Combobox.Trigger aria-label="Show options" />
 *     </Combobox.InputGroup>
 *     <Combobox.Portal>
 *       <Combobox.Positioner>
 *         <Combobox.Popup>
 *           <Combobox.Empty>No fruit found</Combobox.Empty>
 *           <Combobox.List>
 *             {(item) => (
 *               <Combobox.Item key={item.value} value={item}>
 *                 {item.label}
 *               </Combobox.Item>
 *             )}
 *           </Combobox.List>
 *         </Combobox.Popup>
 *       </Combobox.Positioner>
 *     </Combobox.Portal>
 *   </Combobox.Root>
 * </Field.Root>
 * ```
 */
export const Combobox = {
  Root,
  InputGroup,
  Input,
  Trigger,
  Clear,
  Portal: BaseCombobox.Portal,
  Positioner,
  Popup,
  List,
  Empty,
  Item,
  ItemIndicator,
  Group,
  GroupLabel,
  Collection: BaseCombobox.Collection,
};
