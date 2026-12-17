'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { forwardRef } from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type PartProps<P> = Omit<P, 'className' | 'ref'> & { className?: string };
type TabValue = BaseTabs.Tab.Value;

/** The initially selected tab must be explicit: pass value or defaultValue. */
export type TabsRootProps = WithLismProps<
  Omit<PartProps<BaseTabs.Root.Props>, 'value' | 'defaultValue'> &
    (
      | { value: TabValue; defaultValue?: never }
      | { defaultValue: TabValue; value?: never }
    )
>;
/** Name the list with aria-label or aria-labelledby when the context is not obvious. */
export type TabsListProps = WithLismProps<PartProps<BaseTabs.List.Props>>;
/**
 * Props for {@link Tabs}.Tab: the button that selects one panel, identified by `value`.
 *
 * @remarks
 * `value` must match the `value` of exactly one Tabs.Panel. The tab needs an
 * accessible name; visible text is enough, otherwise use `aria-label` or a valid
 * `aria-labelledby`. Development builds warn when it is missing. A `disabled`
 * tab stays focusable but cannot be selected.
 */
export type TabsTabProps = WithLismProps<PartProps<BaseTabs.Tab.Props>>;
/**
 * Props for {@link Tabs}.Panel: the content shown while its tab is selected.
 *
 * @remarks
 * `value` must match a Tabs.Tab. Inactive panels are unmounted unless
 * `keepMounted` is set, which hides them instead; do not reveal an inactive panel
 * with custom CSS.
 *
 * @defaultValue `keepMounted` is `false`.
 */
export type TabsPanelProps = WithLismProps<PartProps<BaseTabs.Panel.Props>>;
/**
 * Props for {@link Tabs}.Indicator: an optional animated marker for the selected tab.
 *
 * @remarks
 * Place it inside Tabs.List. It is decoration only; the selected tab is already
 * distinguished without it.
 */
export type TabsIndicatorProps = WithLismProps<
  PartProps<BaseTabs.Indicator.Props>
>;

const tabTarget = {
  name: 'Tabs.Tab',
  fix: 'Provide visible text, aria-label, or a valid aria-labelledby.',
  nameFromContent: true,
};

/** Container for the tabs and panels; owns which tab is selected. */
const Root = withLism(
  forwardRef<HTMLDivElement, TabsRootProps>(function TabsRoot(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseTabs.Root
        {...props}
        ref={ref}
        className={withClassName('ui-tabs', className)}
      />
    );
  }),
);

/** Wrapper (`role="tablist"`) holding the Tabs; handles arrow-key navigation. */
const List = withLism(
  forwardRef<HTMLDivElement, TabsListProps>(function TabsList(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseTabs.List
        {...props}
        ref={ref}
        className={withClassName('ui-tabs__list', className)}
      />
    );
  }),
);

/** Native button (`role="tab"`) that selects the Panel with the same `value`. */
const Tab = withLism(
  forwardRef<HTMLElement, TabsTabProps>(function TabsTab(
    { className, ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(tabTarget, ref);
    return (
      <BaseTabs.Tab
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-tabs__tab', className)}
      />
    );
  }),
);

/** Inactive panels are unmounted unless keepMounted, which hides them instead. */
const Panel = withLism(
  forwardRef<HTMLDivElement, TabsPanelProps>(function TabsPanel(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseTabs.Panel
        {...props}
        ref={ref}
        className={withClassName('ui-tabs__panel', className)}
      />
    );
  }),
);

/** Optional animated marker; the selected Tab is styled without it. */
const Indicator = withLism(
  forwardRef<HTMLSpanElement, TabsIndicatorProps>(function TabsIndicator(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseTabs.Indicator
        {...props}
        ref={ref}
        className={withClassName('ui-tabs__indicator', className)}
      />
    );
  }),
);

/**
 * A tab list that switches between related panels, built on Base UI Tabs.
 *
 * @remarks
 * Compose `Root > List > Tab` plus one `Panel` per tab value. Pass `value` or
 * `defaultValue` to Root; the types require an explicit initial tab. Base UI
 * provides the tab roles, `aria-selected`, tab/panel references and roving focus
 * (arrow keys follow `orientation`, Home/End jump to the ends); selection
 * follows Enter/Space or click unless `activateOnFocus` is set on List. The
 * consumer names the list (`aria-label` or `aria-labelledby`) when the context is
 * not obvious and writes the tab labels. Use links, not Tabs, for page navigation.
 *
 * @example
 * ```tsx
 * <Tabs.Root defaultValue="profile">
 *   <Tabs.List aria-label="Settings">
 *     <Tabs.Tab value="profile">Profile</Tabs.Tab>
 *     <Tabs.Tab value="security">Security</Tabs.Tab>
 *   </Tabs.List>
 *   <Tabs.Panel value="profile">Profile settings</Tabs.Panel>
 *   <Tabs.Panel value="security">Authentication settings</Tabs.Panel>
 * </Tabs.Root>
 * ```
 */
export const Tabs = { Root, List, Tab, Panel, Indicator };
