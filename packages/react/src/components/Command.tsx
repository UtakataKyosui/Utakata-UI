'use client';

import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
  type HTMLAttributes,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type CommandPartProps<T extends ElementType> = WithLismProps<
  ComponentPropsWithoutRef<T> & {
    className?: string;
  }
>;

/**
 * A searchable list of commands that is always visible: the list is rendered
 * inline, so there is no popup, open state or form value. Run a command with
 * Command.Item onClick (pointer click and Enter on the highlighted item).
 */
export type CommandRootProps<Item> = Omit<
  BaseAutocomplete.Root.Props<Item>,
  | 'inline'
  | 'open'
  | 'defaultOpen'
  | 'onOpenChange'
  | 'name'
  | 'form'
  | 'required'
  | 'readOnly'
>;

/** Input needs a name from a label element, aria-label or aria-labelledby. */
export type CommandInputProps = WithLismProps<
  CommandPartProps<typeof BaseAutocomplete.Input>
>;

const inputTarget = {
  name: 'Command.Input',
  fix: 'Provide a label element, aria-label or aria-labelledby (for example aria-label="Search commands"). A placeholder is not a name.',
};

/** Owns the search text and filtering of the inline command list. */
function Root<Item>(props: CommandRootProps<Item>) {
  // Base UI overloads the generic Items/Item signatures; the omitted keys above
  // make the inline, always-open configuration the only one.
  const rootProps = props as ComponentPropsWithoutRef<
    typeof BaseAutocomplete.Root
  >;
  return <BaseAutocomplete.Root {...rootProps} inline open />;
}

/** Visual surface for the input and list; use it as the child of Dialog.Popup or on its own. */
const Panel = withLism(
  forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    function CommandPanel({ className, ...props }, ref) {
      return (
        <div
          {...props}
          ref={ref}
          className={withClassName('ui-command', className)}
        />
      );
    },
  ),
);

/** Search input with `role="combobox"`; focus stays here while commands are highlighted. */
const Input = withLism(
  forwardRef<HTMLInputElement, CommandInputProps>(function CommandInput(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(inputTarget, ref);
    return (
      <BaseAutocomplete.Input
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-command__input', className)}
      />
    );
  }),
);

/** Always-visible listbox of commands, filtered by the input. */
const List = withLism(
  forwardRef<HTMLDivElement, CommandPartProps<typeof BaseAutocomplete.List>>(
    function CommandList({ className, ...props }, ref) {
      return (
        <BaseAutocomplete.List
          {...props}
          ref={ref}
          className={withClassName('ui-command__list', className)}
        />
      );
    },
  ),
);

/** Always mounted live region; it shows its children only while no item matches. */
const Empty = withLism(
  forwardRef<HTMLDivElement, CommandPartProps<typeof BaseAutocomplete.Empty>>(
    function CommandEmpty({ className, ...props }, ref) {
      return (
        <BaseAutocomplete.Empty
          {...props}
          ref={ref}
          className={withClassName('ui-command__empty', className)}
        />
      );
    },
  ),
);

/** Section of related commands, named by its GroupLabel. */
const Group = withLism(
  forwardRef<HTMLDivElement, CommandPartProps<typeof BaseAutocomplete.Group>>(
    function CommandGroup({ className, ...props }, ref) {
      return (
        <BaseAutocomplete.Group
          {...props}
          ref={ref}
          className={withClassName('ui-command__group', className)}
        />
      );
    },
  ),
);

/** Visible heading that names its Group. */
const GroupLabel = withLism(
  forwardRef<
    HTMLDivElement,
    CommandPartProps<typeof BaseAutocomplete.GroupLabel>
  >(function CommandGroupLabel({ className, ...props }, ref) {
    return (
      <BaseAutocomplete.GroupLabel
        {...props}
        ref={ref}
        className={withClassName('ui-command__group-label', className)}
      />
    );
  }),
);

/** One command (`role="option"`); run it from `onClick` (pointer click and Enter on the highlighted item). */
const Item = withLism(
  forwardRef<HTMLDivElement, CommandPartProps<typeof BaseAutocomplete.Item>>(
    function CommandItem({ className, ...props }, ref) {
      return (
        <BaseAutocomplete.Item
          {...props}
          ref={ref}
          className={withClassName('ui-command__item', className)}
        />
      );
    },
  ),
);

/** Visual divider between groups of commands. */
const Separator = withLism(
  forwardRef<
    HTMLDivElement,
    CommandPartProps<typeof BaseAutocomplete.Separator>
  >(function CommandSeparator({ className, ...props }, ref) {
    return (
      <BaseAutocomplete.Separator
        {...props}
        ref={ref}
        className={withClassName('ui-command__separator', className)}
      />
    );
  }),
);

/** Decorative hint such as a key combination; the command must not depend on it. */
const Shortcut = withLism(
  forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
    function CommandShortcut({ className, ...props }, ref) {
      return (
        <span
          {...props}
          ref={ref}
          className={withClassName('ui-command__shortcut', className)}
        />
      );
    },
  ),
);

/**
 * A searchable, always-visible list of commands built on Base UI Autocomplete
 * (inline list), typically hosted in a Dialog as a command palette.
 *
 * @remarks
 * Compose `Root > Panel > Input + Empty + List > Group > (GroupLabel +
 * Collection > Item)`. There is no popup, Portal, Positioner, open state, form
 * value or selection: run a command from `Command.Item` `onClick` and decide
 * whether to close the host. For a palette put Root inside `Dialog.Popup` next
 * to a `Dialog.Title` and control the Dialog with `open`/`onOpenChange`. The
 * consumer names the Input (label element, `aria-label` or `aria-labelledby`;
 * Field.Label does not apply), provides the localized Empty text, the Dialog
 * title, any shortcut that opens the palette (the list must stay reachable
 * without it), and announces the result of a command. Enter does not run a
 * command during IME composition. Use Combobox to choose and submit one value,
 * Select for a fixed list without search, and DropdownMenu for a small action
 * menu.
 *
 * @example
 * ```tsx
 * <Command.Root items={[{ value: 'Actions', items: ['Copy link'] }]}>
 *   <Command.Panel>
 *     <Command.Input aria-label="Search commands" placeholder="Search" />
 *     <Command.Empty>No commands found</Command.Empty>
 *     <Command.List>
 *       {(group) => (
 *         <Command.Group key={group.value} items={group.items}>
 *           <Command.GroupLabel>{group.value}</Command.GroupLabel>
 *           <Command.Collection>
 *             {(item) => (
 *               <Command.Item key={item} value={item}>
 *                 {item}
 *               </Command.Item>
 *             )}
 *           </Command.Collection>
 *         </Command.Group>
 *       )}
 *     </Command.List>
 *   </Command.Panel>
 * </Command.Root>
 * ```
 */
export const Command = {
  Root,
  Panel,
  Input,
  List,
  Empty,
  Group,
  GroupLabel,
  Item,
  Separator,
  Shortcut,
  Collection: BaseAutocomplete.Collection,
};
