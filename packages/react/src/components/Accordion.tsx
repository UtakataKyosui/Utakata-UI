'use client';

import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { forwardRef } from 'react';
import type { AccordionHeadingLevel } from '../metadata/components/Accordion.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type PartProps<P> = Omit<P, 'className' | 'ref'> & { className?: string };

/**
 * Props for {@link Accordion}.Root: Base UI Accordion root props plus Lism props.
 *
 * @remarks
 * `value` and `defaultValue` are arrays of Item values even when only one item
 * can be open; set `multiple` to let items open independently. For controlled
 * use pass `value` with `onValueChange` instead of mirroring the state.
 *
 * @defaultValue `defaultValue` is `[]`, `multiple` is `false`.
 */
export type AccordionRootProps = WithLismProps<
  PartProps<BaseAccordion.Root.Props>
>;
/**
 * Props for {@link Accordion}.Item: one section, identified by `value`.
 *
 * @remarks
 * Set `disabled` on the Item to keep its trigger from opening the panel.
 */
export type AccordionItemProps = WithLismProps<
  PartProps<BaseAccordion.Item.Props>
>;
/**
 * Props for {@link Accordion}.Header: the heading that wraps a section's trigger.
 *
 * @remarks
 * Choose `level` to fit the page's heading outline. Put only the Trigger inside
 * the Header.
 */
export type AccordionHeaderProps = WithLismProps<
  PartProps<BaseAccordion.Header.Props> & {
    /**
     * Heading level matching the surrounding document outline.
     *
     * @defaultValue 3
     */
    level?: AccordionHeadingLevel;
  }
>;
/**
 * Props for {@link Accordion}.Trigger: the button that opens and closes a section.
 *
 * @remarks
 * The trigger needs an accessible name; visible text is enough, otherwise use
 * `aria-label` or a valid `aria-labelledby`. Development builds warn when it is
 * missing.
 */
export type AccordionTriggerProps = WithLismProps<
  PartProps<BaseAccordion.Trigger.Props>
>;
/**
 * Props for {@link Accordion}.Panel: the content revealed by a section's trigger.
 *
 * @remarks
 * Closed panels are unmounted unless `keepMounted` is set, which hides them
 * instead. Do not force a closed panel visible with custom CSS.
 */
export type AccordionPanelProps = WithLismProps<
  PartProps<BaseAccordion.Panel.Props>
>;

const triggerTarget = {
  name: 'Accordion.Trigger',
  fix: 'Provide visible text, aria-label, or a valid aria-labelledby.',
  nameFromContent: true,
};

/** Container for the sections; owns which items are open. */
const Root = withLism(
  forwardRef<HTMLDivElement, AccordionRootProps>(function AccordionRoot(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseAccordion.Root
        {...props}
        ref={ref}
        className={withClassName('ui-accordion', className)}
      />
    );
  }),
);

/** One section, holding a Header and a Panel. */
const Item = withLism(
  forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseAccordion.Item
        {...props}
        ref={ref}
        className={withClassName('ui-accordion__item', className)}
      />
    );
  }),
);

/** Heading element (`h3` by default) that wraps the Trigger. */
const Header = withLism(
  forwardRef<HTMLHeadingElement, AccordionHeaderProps>(function AccordionHeader(
    { className, level = 3, render, ...props },
    ref,
  ) {
    const Heading = `h${level}` as const;
    return (
      <BaseAccordion.Header
        {...props}
        ref={ref}
        render={render ?? <Heading />}
        className={withClassName('ui-accordion__header', className)}
      />
    );
  }),
);

/** Native button exposing the expanded state and controlling its Panel. */
const Trigger = withLism(
  forwardRef<HTMLButtonElement, AccordionTriggerProps>(
    function AccordionTrigger({ className, ...props }, ref) {
      const accessibilityRef = useAccessibilityRef(triggerTarget, ref);
      return (
        <BaseAccordion.Trigger
          {...props}
          ref={accessibilityRef}
          className={withClassName('ui-accordion__trigger', className)}
        />
      );
    },
  ),
);

/** Closed panels are unmounted unless keepMounted, which hides them instead. */
const Panel = withLism(
  forwardRef<HTMLDivElement, AccordionPanelProps>(function AccordionPanel(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseAccordion.Panel
        {...props}
        ref={ref}
        className={withClassName('ui-accordion__panel', className)}
      />
    );
  }),
);

/**
 * A set of headed sections that expand and collapse, built on Base UI Accordion.
 *
 * @remarks
 * Compose `Root > Item > (Header > Trigger) + Panel`. Base UI renders triggers as
 * buttons with `aria-expanded`/`aria-controls`, labels panels by their trigger and
 * removes closed content from the Tab order; every enabled trigger stays in the
 * Tab order (no arrow-key navigation). The consumer chooses the heading level and
 * trigger wording. Use Collapsible for a single region.
 *
 * @example
 * ```tsx
 * <Accordion.Root>
 *   <Accordion.Item value="shipping">
 *     <Accordion.Header>
 *       <Accordion.Trigger>Shipping</Accordion.Trigger>
 *     </Accordion.Header>
 *     <Accordion.Panel>Ships within 3 business days.</Accordion.Panel>
 *   </Accordion.Item>
 * </Accordion.Root>
 * ```
 */
export const Accordion = { Root, Item, Header, Trigger, Panel };
