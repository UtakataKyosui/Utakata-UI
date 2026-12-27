'use client';

import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';
import { classedPart, type FloatingPartProps } from './parts.js';

/**
 * Tooltip.Root rejects `disableHoverablePopup` so the popup stays
 * open while the pointer moves onto it (WCAG 1.4.13).
 */
export type TooltipRootProps = Omit<
  BaseTooltip.Root.Props,
  'disableHoverablePopup'
> & { disableHoverablePopup?: never };

/** Tooltips contain short plain text only; interactive content belongs in Popover. */
export type TooltipText = string | number | readonly (string | number)[];

/**
 * Props for {@link Tooltip}.Popup: Base UI Tooltip popup props plus Lism props.
 *
 * @remarks
 * `children` is required and must be plain text (string, number or an array of
 * them); links, buttons and form controls belong in Popover. `role` is fixed to
 * `"tooltip"` and cannot be set. The popup gets a generated `id` (or yours) that
 * the Trigger references through `aria-describedby` while it is mounted. Keep
 * essential information visible elsewhere; touch users may never see it.
 */
export type TooltipPopupProps = WithLismProps<
  Omit<FloatingPartProps<typeof BaseTooltip.Popup>, 'children' | 'role'> & {
    children: TooltipText;
    role?: never;
  }
>;

interface Description {
  id: string;
  popupId: string | undefined;
  setPopupId: (id: string | undefined) => void;
}

// Base UI does not describe the trigger, so the mounted popup registers its id.
const DescriptionContext = createContext<Description | null>(null);

function Root(props: TooltipRootProps) {
  const id = useId();
  const [popupId, setPopupId] = useState<string>();
  const value = useMemo(() => ({ id, popupId, setPopupId }), [id, popupId]);
  return (
    <DescriptionContext.Provider value={value}>
      <BaseTooltip.Root {...props} disableHoverablePopup={false} />
    </DescriptionContext.Provider>
  );
}

const triggerTarget = {
  name: 'Tooltip.Trigger',
  fix: 'Provide visible text, aria-label, or a valid aria-labelledby; the tooltip is a description, not the name.',
  nameFromContent: true,
};

const Trigger = withLism(
  forwardRef<HTMLElement, FloatingPartProps<typeof BaseTooltip.Trigger>>(
    function TooltipTrigger(
      { className, 'aria-describedby': describedBy, ...props },
      ref,
    ) {
      const accessibilityRef = useAccessibilityRef(triggerTarget, ref);
      const popupId = useContext(DescriptionContext)?.popupId;
      return (
        <BaseTooltip.Trigger
          {...props}
          ref={accessibilityRef}
          aria-describedby={
            [describedBy, popupId].filter(Boolean).join(' ') || undefined
          }
          className={withClassName('ui-tooltip__trigger', className)}
        />
      );
    },
  ),
);

const Popup = withLism(
  forwardRef<HTMLDivElement, TooltipPopupProps>(function TooltipPopup(
    { className, id, ...props },
    ref,
  ) {
    const context = useContext(DescriptionContext);
    const popupId = id ?? context?.id;
    const setPopupId = context?.setPopupId;
    useEffect(() => {
      setPopupId?.(popupId);
      return () => setPopupId?.(undefined);
    }, [popupId, setPopupId]);
    return (
      <BaseTooltip.Popup
        {...props}
        id={popupId}
        ref={ref}
        role="tooltip"
        className={withClassName('ui-tooltip__popup', className)}
      />
    );
  }),
);

/**
 * A short supplementary text label shown on hover and keyboard focus, built on Base UI Tooltip.
 *
 * @remarks
 * Compose `Provider? > Root > Trigger + Portal > Positioner > Popup (+ Arrow)`.
 * Base UI opens it on hover and focus, keeps it open while the pointer is on the
 * popup and closes it with Escape; Utakata-UI adds `role="tooltip"` and
 * `aria-describedby` on the Trigger while the popup is mounted. The consumer
 * provides the trigger's accessible name. Do not attach it to a natively disabled
 * button (it cannot receive focus): use `<Button focusableWhenDisabled disabled>`
 * so focus can reveal it. Do not put interactive content in it; use Popover.
 *
 * @defaultValue Hover `delay` is 600ms, `closeDelay` 0, `side` `"top"`.
 *
 * @example
 * ```tsx
 * <Tooltip.Provider>
 *   <Tooltip.Root>
 *     <Tooltip.Trigger render={<Button isIconOnly aria-label="Copy" />}>⧉</Tooltip.Trigger>
 *     <Tooltip.Portal>
 *       <Tooltip.Positioner sideOffset={6}>
 *         <Tooltip.Popup>Copy to clipboard</Tooltip.Popup>
 *       </Tooltip.Positioner>
 *     </Tooltip.Portal>
 *   </Tooltip.Root>
 * </Tooltip.Provider>
 * ```
 */
export const Tooltip = {
  /** Shares open delays between tooltips (`delay`, `closeDelay`, `timeout`). Hover delay defaults to 600ms. */
  Provider: BaseTooltip.Provider,
  /** Owns open state; accepts Base UI Root props except `disableHoverablePopup`. */
  Root,
  /**
   * Element that opens the tooltip on hover and keyboard focus; compose it onto an
   * existing control with `render`. Needs its own accessible name; the tooltip only describes it.
   */
  Trigger,
  /** Renders the positioned popup outside the trigger's DOM subtree. */
  Portal: BaseTooltip.Portal,
  /** Positions the popup relative to the trigger (`side`, `align`, `sideOffset`). */
  Positioner: classedPart(
    BaseTooltip.Positioner,
    'ui-tooltip__positioner',
    'Tooltip.Positioner',
  ),
  /** Short plain-text bubble with `role="tooltip"` that describes the trigger. */
  Popup,
  /** Optional pointer to the trigger; place it inside Positioner next to Popup. */
  Arrow: classedPart(BaseTooltip.Arrow, 'ui-tooltip__arrow', 'Tooltip.Arrow'),
};
