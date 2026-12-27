'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Menubar as BaseMenubar } from '@base-ui/react/menubar';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { DropdownMenu } from './DropdownMenu.js';
import { type WithLismProps, withLism } from './lism.js';
import { namedPart } from './parts.js';

/**
 * Base UI DirectionProvider, re-exported so right-to-left content can swap the
 * horizontal arrow keys without importing a transitive dependency.
 */
export { DirectionProvider } from '@base-ui/react/direction-provider';

/**
 * Base UI Menubar props. The menubar must be named by aria-label or
 * aria-labelledby (for example the visible heading of the region it controls).
 */
export type MenubarRootProps = WithLismProps<
  Omit<
    BaseMenubar.Props,
    'className' | 'ref' | 'aria-label' | 'aria-labelledby'
  > & {
    className?: string;
  } & (
      | { 'aria-label': string; 'aria-labelledby'?: never }
      | { 'aria-label'?: never; 'aria-labelledby': string }
    )
>;

const rootTarget = {
  name: 'Menubar.Root',
  fix: 'Provide aria-label or an aria-labelledby that references visible text.',
};

const triggerTarget = {
  name: 'Menubar.Trigger',
  fix: 'Provide visible text, aria-label, or a valid aria-labelledby.',
  nameFromContent: true,
};

const submenuTriggerTarget = {
  name: 'Menubar.SubmenuTrigger',
  fix: 'Provide visible text, aria-label, or a valid aria-labelledby.',
  nameFromContent: true,
};

const Root = withLism(
  forwardRef<HTMLDivElement, MenubarRootProps>(function MenubarRoot(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(rootTarget, ref);
    return (
      <BaseMenubar
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-menubar', className)}
      />
    );
  }),
);

// Base UI checks on a timer after a trigger blurs whether focus left its menu,
// and counts only the top popup, not submenus. When the timer runs late, keys
// typed meanwhile have already reached a submenu and every menu closes. Focus
// moving into the trigger's own popup never leaves the menu, so skip the check.
const OwnMenuTrigger = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<typeof BaseMenu.Trigger>
>(function OwnMenuTrigger({ onBlur, ...props }, ref) {
  return (
    <BaseMenu.Trigger
      {...props}
      ref={ref}
      onBlur={(event) => {
        onBlur?.(event);
        const trigger = event.currentTarget;
        const popupId = trigger.getAttribute('aria-controls');
        const popup = popupId
          ? trigger.ownerDocument.getElementById(popupId)
          : null;
        if (popup?.contains(event.relatedTarget as Node | null)) {
          event.preventBaseUIHandler();
        }
      }}
    />
  );
}) as typeof BaseMenu.Trigger;

/**
 * A bar of menus built on Base UI Menubar. Each Menu is a DropdownMenu-style
 * popup; the popup parts reuse DropdownMenu's markup and styles. Base UI
 * provides the menubar/menuitem roles, arrow-key roving between triggers,
 * submenu arrow keys, Escape and focus return.
 *
 * @remarks
 * Run each action from Item `onClick`, which closes all menus and returns focus
 * to the Trigger. Set `disabled` on a Menu or Item instead of removing it. Add no
 * `tabIndex` or key handlers, and put no form fields in a Popup. Use DropdownMenu
 * for a single menu and NavigationMenu for site navigation.
 */
export const Menubar = {
  Root,
  Menu: BaseMenu.Root,
  Trigger: namedPart(OwnMenuTrigger, 'ui-menubar__trigger', triggerTarget),
  Portal: DropdownMenu.Portal,
  Positioner: DropdownMenu.Positioner,
  Popup: DropdownMenu.Popup,
  Item: DropdownMenu.Item,
  Group: DropdownMenu.Group,
  GroupLabel: DropdownMenu.GroupLabel,
  Separator: DropdownMenu.Separator,
  SubmenuRoot: BaseMenu.SubmenuRoot,
  SubmenuTrigger: namedPart(
    BaseMenu.SubmenuTrigger,
    'ui-dropdown-menu__item ui-menubar__submenu-trigger',
    submenuTriggerTarget,
  ),
};
