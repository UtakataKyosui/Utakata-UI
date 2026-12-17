'use client';

import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import { forwardRef } from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type PartProps<P> = Omit<P, 'className' | 'ref'> & { className?: string };

/**
 * Props for {@link Collapsible}.Root: Base UI Collapsible root props plus Lism props.
 *
 * @remarks
 * For controlled use pass `open` with `onOpenChange` instead of mirroring the
 * state in another `useState`. A `disabled` root does not toggle.
 *
 * @defaultValue `defaultOpen` is `false`, `disabled` is `false`.
 */
export type CollapsibleRootProps = WithLismProps<
  PartProps<BaseCollapsible.Root.Props>
>;
/**
 * Props for {@link Collapsible}.Trigger: the button that shows and hides the panel.
 *
 * @remarks
 * The trigger needs an accessible name; visible text is enough, otherwise use
 * `aria-label` or a valid `aria-labelledby`. Development builds warn when it is
 * missing.
 */
export type CollapsibleTriggerProps = WithLismProps<
  PartProps<BaseCollapsible.Trigger.Props>
>;
/**
 * Props for {@link Collapsible}.Panel: the content revealed by the trigger.
 *
 * @remarks
 * Closed panels are unmounted unless `keepMounted` is set, which hides them
 * instead. Do not force a closed panel visible with custom CSS.
 *
 * @defaultValue `keepMounted` is `false`, `hiddenUntilFound` is `false`.
 */
export type CollapsiblePanelProps = WithLismProps<
  PartProps<BaseCollapsible.Panel.Props>
>;

const triggerTarget = {
  name: 'Collapsible.Trigger',
  fix: 'Provide visible text, aria-label, or a valid aria-labelledby.',
  nameFromContent: true,
};

/** Container that owns the open state of the single region. */
const Root = withLism(
  forwardRef<HTMLDivElement, CollapsibleRootProps>(function CollapsibleRoot(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseCollapsible.Root
        {...props}
        ref={ref}
        className={withClassName('ui-collapsible', className)}
      />
    );
  }),
);

/** Native button exposing the expanded state and controlling the Panel. */
const Trigger = withLism(
  forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(
    function CollapsibleTrigger({ className, ...props }, ref) {
      const accessibilityRef = useAccessibilityRef(triggerTarget, ref);
      return (
        <BaseCollapsible.Trigger
          {...props}
          ref={accessibilityRef}
          className={withClassName('ui-collapsible__trigger', className)}
        />
      );
    },
  ),
);

/** Region shown or hidden by the Trigger; unmounted while closed unless `keepMounted`. */
const Panel = withLism(
  forwardRef<HTMLDivElement, CollapsiblePanelProps>(function CollapsiblePanel(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseCollapsible.Panel
        {...props}
        ref={ref}
        className={withClassName('ui-collapsible__panel', className)}
      />
    );
  }),
);

/**
 * A single region shown and hidden by one trigger, built on Base UI Collapsible.
 *
 * @remarks
 * Compose `Root > Trigger + Panel`. Base UI renders the trigger as a button with
 * `aria-expanded` (and `aria-controls` while open) and removes closed content from
 * the accessibility tree and Tab order. The consumer provides the trigger wording.
 * Use Accordion for several coordinated sections.
 *
 * @example
 * ```tsx
 * <Collapsible.Root>
 *   <Collapsible.Trigger>Details</Collapsible.Trigger>
 *   <Collapsible.Panel>Ships within 3 business days.</Collapsible.Panel>
 * </Collapsible.Root>
 * ```
 */
export const Collapsible = { Root, Trigger, Panel };
