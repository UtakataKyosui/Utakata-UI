'use client';

import { Field as BaseField } from '@base-ui/react/field';
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
} from 'react';
import type { TextareaSize } from '../metadata/components/Textarea.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { Field } from './Field.js';
import { type WithLismProps, withLism } from './lism.js';

// Props that TextareaField generates from `label`, `description` and `errorMessage`,
// or that would replace the native textarea. Removed here and re-added as `never`.
type GeneratedProps =
  | 'className'
  | 'style'
  | 'value'
  | 'defaultValue'
  | 'children'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'aria-errormessage'
  | 'aria-invalid';

type TextareaFieldValueProps =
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
 * Props of {@link TextareaField}. `label` is required and becomes the visible
 * label of the textarea. The name, description and error relationships are
 * generated, so the ARIA attributes that would compete with them, `children`,
 * `render` and passing both `value` and `defaultValue` are rejected.
 */
export type TextareaFieldProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'textarea'>, GeneratedProps> &
    TextareaFieldValueProps & {
      /** Visible label and accessible name of the textarea, for example "Message". */
      label: string;
      /** Help text shown below the textarea and linked with aria-describedby. */
      description?: ReactNode;
      /**
       * Error message that explains how to fix the value. A non-blank string
       * marks the textarea invalid and links the message; omit it or pass an
       * empty string when the value is valid.
       */
      errorMessage?: string;
      /**
       * @deprecated Use `errorMessage`, which wins when both are passed. It
       * will be removed in v2.
       */
      error?: string;
      /**
       * Called with the new text whenever the value changes.
       */
      onValueChange?: ComponentPropsWithoutRef<
        typeof BaseField.Control
      >['onValueChange'];
      /**
       * Visible number of text lines.
       * @defaultValue 3
       */
      rows?: number;
      /**
       * Visual size of the textarea. Set the width with CSS or Lism Props.
       * @defaultValue 'md'
       */
      size?: TextareaSize;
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

type FieldControlProps = ComponentPropsWithoutRef<typeof BaseField.Control>;

// Field.Control supplies id, name, value and ARIA props to the native element.
const renderTextarea: FieldControlProps['render'] = (props) => (
  <textarea {...props} />
);

const textareaFieldTarget = {
  name: 'TextareaField',
  fix: 'Pass a non-empty `label` that names the field.',
};

function hasContent(node: ReactNode) {
  return node !== undefined && node !== null && node !== false && node !== '';
}

/**
 * A labeled multi-line text input that requires its label as `label`.
 * Use Field with Textarea when the label, help or control need custom markup.
 *
 * @remarks
 * TextareaField renders `Field.Root`, a visible `Field.Label`, one native
 * textarea and, when given, `Field.Description` and `Field.Error`. Base UI
 * generates the IDs, so the label names the textarea and the description and
 * error describe it. A non-blank `errorMessage` sets `aria-invalid` and shows the
 * message; without it, Base UI's own validation (for example `required` on
 * submit) still shows the browser message. The public Props disallow
 * `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-errormessage`,
 * `aria-invalid`, `children` and `render`, and accept either `value` or
 * `defaultValue`. Line breaks are kept in the value. `ref` targets the
 * textarea; `className`, `style` and Lism Props style the field container.
 * Say that a field is required, and state a `maxLength` limit, in the label or
 * description text, and write the error as how to fix the value.
 *
 * @example
 * ```tsx
 * <TextareaField
 *   label="Message"
 *   name="message"
 *   rows={5}
 *   maxLength={500}
 *   description="Up to 500 characters."
 * />
 * ```
 */
export const TextareaField = withLism(
  forwardRef<HTMLTextAreaElement, TextareaFieldProps>(function TextareaField(
    {
      className,
      style,
      label,
      description,
      error,
      errorMessage = error,
      size = 'md',
      rows = 3,
      name,
      disabled,
      ...props
    },
    ref,
  ) {
    const accessibilityRef = useAccessibilityRef(textareaFieldTarget, ref);
    const invalid =
      typeof errorMessage === 'string' && errorMessage.trim() !== '';
    return (
      <Field.Root
        name={name}
        disabled={disabled}
        invalid={invalid || undefined}
        style={style}
        className={withClassName(
          `ui-textarea-field ui-textarea-field--${size}`,
          className,
        )}
      >
        <Field.Label>{label}</Field.Label>
        <BaseField.Control
          // Native textarea props; Field.Control forwards them to the element.
          {...({ ...props, rows } as unknown as FieldControlProps)}
          ref={accessibilityRef}
          render={renderTextarea}
          className={`ui-textarea ui-textarea--${size}`}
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
  ['rows', 'cols'],
);
