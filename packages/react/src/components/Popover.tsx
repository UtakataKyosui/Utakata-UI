'use client';

import { Popover as BasePopover } from '@base-ui/react/popover';
import { classedPart, namedPart } from './parts.js';

const triggerTarget = {
  name: 'Popover.Trigger',
  fix: 'Provide visible text, aria-label, or a valid aria-labelledby.',
  nameFromContent: true,
};

const closeTarget = { ...triggerTarget, name: 'Popover.Close' };

const popupTarget = {
  name: 'Popover.Popup',
  fix: 'Provide a Popover.Title or another accessible label.',
};

/**
 * A non-modal floating panel opened from a trigger, built on Base UI Popover.
 *
 * @remarks
 * Compose `Root > Trigger + Portal > Positioner > Popup > (Title, Description?, Close)`.
 * Base UI exposes the trigger's expanded state, a dialog role named by Title and
 * described by Description, moves focus into the popup and back to the trigger,
 * and closes on Escape or outside press. The consumer provides the trigger and
 * close names and a Title (or `aria-label`); development builds warn when missing.
 * Not for hover-only content (use Tooltip) or modal flows (use Dialog).
 *
 * @defaultValue `open` is `false`, `modal` is `false`, `side` is `"bottom"`, `sideOffset` is `0`.
 *
 * @example
 * ```tsx
 * <Popover.Root>
 *   <Popover.Trigger render={<Button variant="outline" />}>Display settings</Popover.Trigger>
 *   <Popover.Portal>
 *     <Popover.Positioner sideOffset={8}>
 *       <Popover.Popup>
 *         <Popover.Title>Display settings</Popover.Title>
 *         <Popover.Description>Adjust how items are shown.</Popover.Description>
 *         <Popover.Close render={<Button />}>Close</Popover.Close>
 *       </Popover.Popup>
 *     </Popover.Positioner>
 *   </Popover.Portal>
 * </Popover.Root>
 * ```
 */
export const Popover = {
  /** Owns open state (`open`, `defaultOpen`, `onOpenChange`, `modal`). */
  Root: BasePopover.Root,
  /** Button that toggles the popover and exposes its expanded state; needs an accessible name. Renders unstyled, so compose onto Button with `render`. */
  Trigger: namedPart(BasePopover.Trigger, 'ui-popover__trigger', triggerTarget),
  /** Renders the positioned popup outside the trigger's DOM subtree. */
  Portal: BasePopover.Portal,
  /** Positions the popup relative to the trigger (`side`, `align`, `sideOffset`). */
  Positioner: classedPart(
    BasePopover.Positioner,
    'ui-popover__positioner',
    'Popover.Positioner',
  ),
  /** Dialog-role surface that receives focus when opened; name it with Popover.Title or `aria-label`. */
  Popup: namedPart(BasePopover.Popup, 'ui-popover__popup', popupTarget),
  /** Optional pointer to the trigger, placed inside Positioner. */
  Arrow: classedPart(BasePopover.Arrow, 'ui-popover__arrow', 'Popover.Arrow'),
  /** Heading (`h2`) that names the popup dialog. */
  Title: classedPart(BasePopover.Title, 'ui-popover__title', 'Popover.Title'),
  /** Paragraph that describes the popup dialog. */
  Description: classedPart(
    BasePopover.Description,
    'ui-popover__description',
    'Popover.Description',
  ),
  /** Button that closes the popover and restores focus to the trigger; needs an accessible name. Renders unstyled, so compose onto Button with `render`. */
  Close: namedPart(BasePopover.Close, 'ui-popover__close', closeTarget),
};
