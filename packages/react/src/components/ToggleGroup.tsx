'use client';

import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import { forwardRef } from 'react';
import type { ToggleGroupOrientation } from '../metadata/components/ToggleGroup.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';
import { Toggle, type ToggleProps } from './Toggle.js';

/**
 * Base UI ToggleGroup props. The group must be named by aria-label or
 * aria-labelledby. `multiple` follows Base UI; values are always arrays.
 */
export type ToggleGroupRootProps = WithLismProps<
  Omit<
    BaseToggleGroup.Props<string>,
    'className' | 'ref' | 'orientation' | 'aria-label' | 'aria-labelledby'
  > & {
    className?: string;
    orientation?: ToggleGroupOrientation;
  } & (
      | { 'aria-label': string; 'aria-labelledby'?: never }
      | { 'aria-label'?: never; 'aria-labelledby': string }
    )
>;

// Distributes over the ToggleProps union to keep the isIconOnly name requirement.
type GroupedToggleProps<P> = P extends unknown
  ? Omit<P, 'value' | 'pressed' | 'defaultPressed' | 'onPressedChange'> & {
      value: string;
    }
  : never;

/**
 * Toggle appearance props plus the required group value. Pressed state is
 * owned by ToggleGroup.Root, so the per-toggle pressed props are omitted.
 */
export type ToggleGroupItemProps = WithLismProps<
  GroupedToggleProps<ToggleProps>
>;

const groupTarget = {
  name: 'ToggleGroup.Root',
  fix: 'Provide aria-label or an aria-labelledby that references visible text.',
};

/**
 * Container with `role="group"` that owns which items are pressed and moves
 * focus between them with the arrow keys.
 */
const Root = withLism(
  forwardRef<HTMLDivElement, ToggleGroupRootProps>(function ToggleGroupRoot(
    { className, orientation = 'horizontal', ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(groupTarget, ref);
    return (
      <BaseToggleGroup
        {...props}
        ref={accessibilityRef}
        orientation={orientation}
        className={withClassName(
          `ui-toggle-group ui-toggle-group--${orientation}`,
          className,
        )}
      />
    );
  }),
);

/** A Toggle inside the group; it keeps Toggle names, sizes and variants. */
const Item = withLism(
  forwardRef<HTMLButtonElement, ToggleGroupItemProps>(
    function ToggleGroupItem(props, ref) {
      return (
        <Toggle
          {...props}
          ref={ref}
          className={withClassName('ui-toggle-group__item', props.className)}
        />
      );
    },
  ),
);

/**
 * A named set of toggle buttons with single or multiple pressed values, built
 * on Base UI ToggleGroup.
 *
 * @remarks
 * Compose `Root > Item`. Name the Root with `aria-label` or `aria-labelledby`
 * and give each Item a unique `value`; `value`, `defaultValue` and
 * `onValueChange` always use string arrays, and the selection may be empty
 * (use RadioGroup when one option must always be chosen). The group has one
 * Tab stop and arrow keys move focus (`orientation`, `loopFocus`). Items render
 * `type="button"`; the group adds no form submission or required validation.
 *
 * @example
 * ```tsx
 * <ToggleGroup.Root aria-label="Text formatting" multiple defaultValue={['bold']}>
 *   <ToggleGroup.Item value="bold">Bold</ToggleGroup.Item>
 *   <ToggleGroup.Item value="italic">Italic</ToggleGroup.Item>
 * </ToggleGroup.Root>
 * ```
 *
 * @see {@link Toggle}
 */
export const ToggleGroup = { Root, Item };
