'use client';

import { Select as BaseSelect } from '@base-ui/react/select';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type SelectPartProps<T extends ElementType> = WithLismProps<
  ComponentPropsWithoutRef<T> & {
    className?: string;
  }
>;

/** Single selection only; use several controls or a listbox for multiple values. */
export type SelectRootProps<Value> = Omit<
  BaseSelect.Root.Props<Value, false>,
  'multiple'
> & { multiple?: never };

const triggerTarget = {
  name: 'Select.Trigger',
  fix: 'Provide a Select.Label, a Field.Label, aria-label, or a valid aria-labelledby. The selected value is not a name.',
};

/** Owns the selected value and open state; single selection only. */
function Root<Value>(props: SelectRootProps<Value>) {
  return <BaseSelect.Root {...props} multiple={false} />;
}

/** Visible label that names the Trigger. */
const Label = withLism(
  forwardRef<HTMLDivElement, SelectPartProps<typeof BaseSelect.Label>>(
    function SelectLabel({ className, ...props }, ref) {
      return (
        <BaseSelect.Label
          {...props}
          ref={ref}
          className={withClassName('ui-select__label', className)}
        />
      );
    },
  ),
);

/** Button (`role="combobox"`) that opens the listbox; needs a name from Label, Field.Label or ARIA, not from the selected value. */
const Trigger = withLism(
  forwardRef<HTMLButtonElement, SelectPartProps<typeof BaseSelect.Trigger>>(
    function SelectTrigger({ className, ...props }, ref) {
      const accessibilityRef = useAccessibilityRef(triggerTarget, ref);
      return (
        <BaseSelect.Trigger
          {...props}
          ref={accessibilityRef}
          className={withClassName('ui-select__trigger', className)}
        />
      );
    },
  ),
);

/** Shows the selected item's label (or a placeholder) inside the Trigger. */
const Value = withLism(
  forwardRef<HTMLSpanElement, SelectPartProps<typeof BaseSelect.Value>>(
    function SelectValue({ className, ...props }, ref) {
      return (
        <BaseSelect.Value
          {...props}
          ref={ref}
          className={withClassName('ui-select__value', className)}
        />
      );
    },
  ),
);

/** Decorative indicator inside the Trigger. */
const Icon = withLism(
  forwardRef<HTMLSpanElement, SelectPartProps<typeof BaseSelect.Icon>>(
    function SelectIcon({ className, children = null, ...props }, ref) {
      // Without children, CSS draws the chevron instead of Base UI's ▼ glyph so
      // the decorative icon is not exposed as text content.
      return (
        <BaseSelect.Icon
          {...props}
          ref={ref}
          className={withClassName('ui-select__icon', className)}
        >
          {children}
        </BaseSelect.Icon>
      );
    },
  ),
);

/** Positions the Popup relative to the Trigger. */
const Positioner = withLism(
  forwardRef<HTMLDivElement, SelectPartProps<typeof BaseSelect.Positioner>>(
    function SelectPositioner({ className, ...props }, ref) {
      return (
        <BaseSelect.Positioner
          {...props}
          ref={ref}
          className={withClassName('ui-select__positioner', className)}
        />
      );
    },
  ),
);

/** Surface that contains the List. */
const Popup = withLism(
  forwardRef<HTMLDivElement, SelectPartProps<typeof BaseSelect.Popup>>(
    function SelectPopup({ className, ...props }, ref) {
      return (
        <BaseSelect.Popup
          {...props}
          ref={ref}
          className={withClassName('ui-select__popup', className)}
        />
      );
    },
  ),
);

/** Listbox of options. */
const List = withLism(
  forwardRef<HTMLDivElement, SelectPartProps<typeof BaseSelect.List>>(
    function SelectList({ className, ...props }, ref) {
      return (
        <BaseSelect.List
          {...props}
          ref={ref}
          className={withClassName('ui-select__list', className)}
        />
      );
    },
  ),
);

/** One selectable option (`role="option"`). */
const Item = withLism(
  forwardRef<HTMLElement, SelectPartProps<typeof BaseSelect.Item>>(
    function SelectItem({ className, ...props }, ref) {
      return (
        <BaseSelect.Item
          {...props}
          ref={ref}
          className={withClassName('ui-select__item', className)}
        />
      );
    },
  ),
);

/** Text of an Item; the label shown in the Value once selected. */
const ItemText = withLism(
  forwardRef<HTMLDivElement, SelectPartProps<typeof BaseSelect.ItemText>>(
    function SelectItemText({ className, ...props }, ref) {
      return (
        <BaseSelect.ItemText
          {...props}
          ref={ref}
          className={withClassName('ui-select__item-text', className)}
        />
      );
    },
  ),
);

/** Glyph marking the selected Item, so selection is not shown by color alone. */
const ItemIndicator = withLism(
  forwardRef<HTMLSpanElement, SelectPartProps<typeof BaseSelect.ItemIndicator>>(
    function SelectItemIndicator({ className, ...props }, ref) {
      return (
        <BaseSelect.ItemIndicator
          {...props}
          ref={ref}
          className={withClassName('ui-select__item-indicator', className)}
        />
      );
    },
  ),
);

/** Section of related Items, named by a GroupLabel. */
const Group = withLism(
  forwardRef<HTMLDivElement, SelectPartProps<typeof BaseSelect.Group>>(
    function SelectGroup({ className, ...props }, ref) {
      return (
        <BaseSelect.Group
          {...props}
          ref={ref}
          className={withClassName('ui-select__group', className)}
        />
      );
    },
  ),
);

/** Visible heading that names its Group. */
const GroupLabel = withLism(
  forwardRef<HTMLDivElement, SelectPartProps<typeof BaseSelect.GroupLabel>>(
    function SelectGroupLabel({ className, ...props }, ref) {
      return (
        <BaseSelect.GroupLabel
          {...props}
          ref={ref}
          className={withClassName('ui-select__group-label', className)}
        />
      );
    },
  ),
);

/**
 * A single-selection select built on Base UI Select with a portalled listbox
 * popup.
 *
 * @remarks
 * Compose `Root > Label + Trigger (Value + optional Icon)`, then
 * `Portal > Positioner > Popup > List > Item > ItemText`; use Group and
 * GroupLabel for sections. Pass `items` (value/label pairs) to Root so the
 * Trigger shows the selected label before the popup has opened. Selection is
 * single only. The consumer provides the Trigger's name (Select.Label,
 * Field.Label, `aria-label` or a valid `aria-labelledby`; the selected value or
 * placeholder is not a name); development diagnostics warn when none is found.
 * Use NativeSelect to keep the native platform picker.
 *
 * @example
 * ```tsx
 * <Select.Root items={[{ value: 'jp', label: 'Japan' }]}>
 *   <Select.Label>Country</Select.Label>
 *   <Select.Trigger>
 *     <Select.Value />
 *   </Select.Trigger>
 *   <Select.Portal>
 *     <Select.Positioner>
 *       <Select.Popup>
 *         <Select.List>
 *           <Select.Item value="jp">
 *             <Select.ItemText>Japan</Select.ItemText>
 *           </Select.Item>
 *         </Select.List>
 *       </Select.Popup>
 *     </Select.Positioner>
 *   </Select.Portal>
 * </Select.Root>
 * ```
 */
export const Select = {
  Root,
  Label,
  Trigger,
  Value,
  Icon,
  Portal: BaseSelect.Portal,
  Positioner,
  Popup,
  List,
  Item,
  ItemText,
  ItemIndicator,
  Group,
  GroupLabel,
};
