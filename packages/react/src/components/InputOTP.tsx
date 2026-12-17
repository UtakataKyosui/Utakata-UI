'use client';

import { OTPField as BaseOTPField } from '@base-ui/react/otp-field';
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  useContext,
  useMemo,
} from 'react';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type SlotLabeller = (position: number, length: number) => string;

type SlotNaming = {
  getSlotLabel: SlotLabeller;
  labelledBy: string | undefined;
};

const SlotNamingContext = createContext<SlotNaming | null>(null);

type BaseRootProps = ComponentPropsWithoutRef<typeof BaseOTPField.Root>;

/**
 * Complete the code with `onValueComplete` and provide an explicit submit
 * control. Root rejects `autoSubmit`. The code is labelled by
 * Field.Label or `aria-labelledby`, which name the first slot.
 */
export type InputOTPRootProps = WithLismProps<
  Omit<BaseRootProps, 'className' | 'autoSubmit' | 'aria-label'> & {
    className?: string;
    /** Filling the last slot reports completion without submitting the form. */
    autoSubmit?: never;
    /** Name the code with Field.Label or Root aria-labelledby. */
    'aria-label'?: never;
    /**
     * Returns the accessible name of a slot after the first, for example
     * "Digit 2 of 6". The first slot is named by the field label. Required so
     * that slots are not announced as duplicates of the same field.
     */
    getSlotLabel: SlotLabeller;
  }
>;

/**
 * The field label or Root's aria-labelledby names the first slot.
 * Root's getSlotLabel names later slots. Slot accepts descriptions but
 * cannot override either name.
 */
export type InputOTPSlotProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<typeof BaseOTPField.Input>,
    'className' | 'render' | 'aria-label' | 'aria-labelledby'
  > & {
    className?: string;
    'aria-label'?: never;
    'aria-labelledby'?: never;
  }
>;

export type InputOTPSeparatorProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseOTPField.Separator>, 'className'> & {
    className?: string;
  }
>;

const slotTarget = {
  name: 'InputOTP.Slot',
  fix: 'Place InputOTP.Root in Field.Root with a Field.Label, or pass aria-labelledby to Root.',
};

const Root = withLism(
  forwardRef<HTMLDivElement, InputOTPRootProps>(function InputOTPRoot(
    { className, getSlotLabel, ...props },
    ref,
  ) {
    const labelledBy = props['aria-labelledby'];
    const naming = useMemo(
      () => ({ getSlotLabel, labelledBy }),
      [getSlotLabel, labelledBy],
    );
    return (
      <SlotNamingContext.Provider value={naming}>
        <BaseOTPField.Root
          {...props}
          autoSubmit={false}
          ref={ref}
          className={withClassName('ui-input-otp', className)}
        />
      </SlotNamingContext.Provider>
    );
  }),
);

const Slot = withLism(
  forwardRef<HTMLInputElement, InputOTPSlotProps>(function InputOTPSlot(
    {
      className,
      'aria-label': _label,
      'aria-labelledby': _labelledBy,
      ...props
    },
    ref,
  ) {
    const naming = useContext(SlotNamingContext);
    const accessibilityRef = useAccessibilityRef(slotTarget, ref);
    return (
      <BaseOTPField.Input
        {...props}
        ref={accessibilityRef}
        className={withClassName('ui-input-otp__slot', className)}
        render={(slotProps, state) => (
          // The first slot keeps the group label (Base UI does not pass a Root
          // aria-labelledby to it); later slots get a position name so they are
          // not announced as duplicates of the same field.
          <input
            {...slotProps}
            aria-label={
              state.index > 0 && naming
                ? naming.getSlotLabel(state.index + 1, state.length)
                : undefined
            }
            aria-labelledby={
              state.index > 0
                ? undefined
                : (slotProps['aria-labelledby'] ?? naming?.labelledBy)
            }
          />
        )}
      />
    );
  }),
);

const Separator = withLism(
  forwardRef<HTMLDivElement, InputOTPSeparatorProps>(function InputOTPSeparator(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseOTPField.Separator
        aria-hidden="true"
        {...props}
        ref={ref}
        className={withClassName('ui-input-otp__separator', className)}
      />
    );
  }),
);

export const InputOTP = { Root, Slot, Separator };
