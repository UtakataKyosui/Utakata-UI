'use client';

import { Field as BaseField } from '@base-ui/react/field';
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
} from 'react';
import type { FieldControlSize } from '../metadata/manifest.js';
import { useAccessibilityRef } from './accessibility.js';
import { type WithLismProps, withLism } from './lism.js';

type FieldPartProps<T extends ElementType> = WithLismProps<
  ComponentPropsWithoutRef<T> & {
    className?: string;
  }
>;

function withClassName(className: string, extraClassName?: string) {
  return [className, extraClassName].filter(Boolean).join(' ');
}

const Root = withLism(
  forwardRef<HTMLDivElement, FieldPartProps<typeof BaseField.Root>>(
    function FieldRoot({ className, ...props }, ref) {
      return (
        <BaseField.Root
          {...props}
          ref={ref}
          className={withClassName('ui-field', className)}
        />
      );
    },
  ),
);

const Label = withLism(
  forwardRef<HTMLElement, FieldPartProps<typeof BaseField.Label>>(
    function FieldLabel({ className, ...props }, ref) {
      return (
        <BaseField.Label
          {...props}
          ref={ref}
          className={withClassName('ui-field__label', className)}
        />
      );
    },
  ),
);

/**
 * Props for `Field.Control`: the Base UI Field.Control props, Lism props and
 * `controlSize`.
 *
 * @remarks
 * The native numeric `size` stays the HTML attribute. The control takes the
 * width of its container (except checkbox and radio); use Lism `w` or local
 * CSS when it needs its own width.
 */
export type FieldControlProps = FieldPartProps<typeof BaseField.Control> & {
  /**
   * Visual size: minimum height, text and padding of the same `Input` step.
   * @defaultValue 'md'
   */
  controlSize?: FieldControlSize;
};

const Control = withLism(
  forwardRef<HTMLElement, FieldControlProps>(function FieldControl(
    { className, controlSize = 'md', ...props },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef('Field.Control', ref);
    return (
      <BaseField.Control
        {...props}
        ref={accessibilityRef}
        className={withClassName(
          `ui-field__control ui-field__control--${controlSize}`,
          className,
        )}
      />
    );
  }),
);

const Description = withLism(
  forwardRef<
    HTMLParagraphElement,
    FieldPartProps<typeof BaseField.Description>
  >(function FieldDescription({ className, ...props }, ref) {
    return (
      <BaseField.Description
        {...props}
        ref={ref}
        className={withClassName('ui-field__description', className)}
      />
    );
  }),
);

const FieldError = withLism(
  forwardRef<HTMLDivElement, FieldPartProps<typeof BaseField.Error>>(
    function FieldError({ className, ...props }, ref) {
      return (
        <BaseField.Error
          {...props}
          ref={ref}
          className={withClassName('ui-field__error', className)}
        />
      );
    },
  ),
);

/**
 * A form field composed from Base UI Field parts.
 *
 * @remarks
 * `Field.Root` contains a visible `Field.Label`, a `Field.Control` and optional
 * `Field.Description` or `Field.Error`. Associate every control with a visible
 * `Field.Label`; placeholder text is not a label. Development diagnostics warn
 * when `Field.Control` has no name source. Validation timing, error messages and
 * their translation are the consumer's responsibility.
 *
 * @example
 * ```tsx
 * <Field.Root>
 *   <Field.Label>Email</Field.Label>
 *   <Field.Control type="email" />
 *   <Field.Description>We only use it for receipts.</Field.Description>
 * </Field.Root>
 * ```
 */
export const Field = { Root, Label, Control, Description, Error: FieldError };
