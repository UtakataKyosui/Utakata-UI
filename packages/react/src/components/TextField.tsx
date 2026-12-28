'use client';

import { Input as BaseInput } from '@base-ui/react/input';
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
} from 'react';
import type { InputSize } from '../metadata/components/Input.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { Field } from './Field.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Native input types that TextField accepts. Each renders a single-line text
 * box; use Field with another control for numbers, dates, choices or files.
 */
export type TextFieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'search'
  | 'tel'
  | 'url';

// Props that TextField generates from `label`, `description` and `errorMessage`, or
// that would replace the native input. Removed here and re-added as `never`.
type GeneratedProps =
  | 'className'
  | 'style'
  | 'size'
  | 'type'
  | 'value'
  | 'defaultValue'
  | 'children'
  | 'render'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'aria-errormessage'
  | 'aria-invalid';

type TextFieldValueProps =
  | {
      /** Controlled value. Update it from `onValueChange` or `onChange`. */
      value: string;
      defaultValue?: never;
    }
  | {
      value?: never;
      /** Initial value when the field is uncontrolled. */
      defaultValue?: string;
    };

/**
 * Props of {@link TextField}. `label` is required and becomes the visible
 * label of the input. The name, description and error relationships are
 * generated, so the ARIA attributes that would compete with them, `children`,
 * `render` and passing both `value` and `defaultValue` are rejected.
 */
export type TextFieldProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseInput>, GeneratedProps> &
    TextFieldValueProps & {
      /** Visible label and accessible name of the input, for example "Email". */
      label: string;
      /** Help text shown below the input and linked with aria-describedby. */
      description?: ReactNode;
      /**
       * Error message that explains how to fix the value. A non-blank string
       * marks the input invalid and links the message; omit it or pass an
       * empty string when the value is valid.
       */
      errorMessage?: string;
      /**
       * @deprecated Use `errorMessage`, which wins when both are passed. It
       * will be removed in v2.
       */
      error?: string;
      /**
       * Native input type for single-line text.
       * @defaultValue 'text'
       */
      type?: TextFieldType;
      /**
       * Visual size of the input. Set the width with CSS or Lism Props.
       * @defaultValue 'md'
       */
      size?: InputSize;
      /** Class name of the field container. */
      className?: string;
      /** Inline style of the field container. */
      style?: CSSProperties;
      // Optional `never` members also reject these when props arrive through a spread.
      children?: never;
      render?: never;
      'aria-label'?: never;
      'aria-labelledby'?: never;
      'aria-describedby'?: never;
      'aria-errormessage'?: never;
      'aria-invalid'?: never;
    }
>;

const textFieldTarget = {
  name: 'TextField',
  fix: 'Pass a non-empty `label` that names the field.',
};

function hasContent(node: ReactNode) {
  return node !== undefined && node !== null && node !== false && node !== '';
}

/**
 * A labeled single-line text input that requires its label as `label`.
 * Use Field with Input when the label, help or control need custom markup.
 *
 * @remarks
 * TextField renders `Field.Root`, a visible `Field.Label`, one native input
 * and, when given, `Field.Description` and `Field.Error`. Base UI generates the
 * IDs, so the label names the input and the description and error describe it.
 * A non-blank `errorMessage` sets `aria-invalid` and shows the message; without it,
 * Base UI's own validation (for example `required` on submit) still shows the
 * browser message. The public Props disallow `aria-label`, `aria-labelledby`,
 * `aria-describedby`, `aria-errormessage`, `aria-invalid`, `children` and
 * `render`, and accept either `value` or `defaultValue`. `ref` targets the
 * input; `className`, `style` and Lism Props style the field container. Say
 * that a field is required in the label or description text, write the error
 * as how to fix the value, and set `autoComplete` for personal data.
 *
 * @example
 * ```tsx
 * <TextField
 *   label="Email"
 *   type="email"
 *   name="email"
 *   autoComplete="email"
 *   required
 *   description="Used only for receipts."
 * />
 * ```
 */
export const TextField = withLism(
  forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
    {
      className,
      style,
      label,
      description,
      error,
      errorMessage = error,
      size = 'md',
      type = 'text',
      name,
      disabled,
      ...props
    },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(textFieldTarget, ref);
    const invalid =
      typeof errorMessage === 'string' && errorMessage.trim() !== '';
    return (
      <Field.Root
        name={name}
        disabled={disabled}
        invalid={invalid || undefined}
        style={style}
        className={withClassName(
          `ui-text-field ui-text-field--${size}`,
          className,
        )}
      >
        <Field.Label>{label}</Field.Label>
        <BaseInput
          {...props}
          type={type}
          ref={accessibilityRef}
          className={`ui-input ui-input--${size}`}
        />
        {hasContent(description) ? (
          <Field.Description>{description}</Field.Description>
        ) : null}
        {invalid ? (
          <Field.Error match>{errorMessage}</Field.Error>
        ) : (
          <Field.Error />
        )}
      </Field.Root>
    );
  }),
);
