import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { InputGroupAddonAlign } from '../metadata/components/InputGroup.js';
import { Button, type ButtonProps } from './Button.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link InputGroup}.Root: native `div` props plus Lism props.
 *
 * @remarks
 * Root carries no role and no input state; it only reflects the state of the
 * single Input or Textarea inside it. Keep the label, value and validation on
 * that control (for example through Field).
 */
export type InputGroupRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'div'>, 'className'> & {
    className?: string;
  }
>;

/**
 * Props for {@link InputGroup}.Addon: native `div` props, Lism props and `align`.
 *
 * @remarks
 * Use it for decorative icons, Text or a Button around the control. Hide
 * decorative icons from assistive technology with `aria-hidden="true"`.
 *
 * @see {@link InputGroupAddonAlign}
 */
export type InputGroupAddonProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'div'>, 'className'> & {
    className?: string;
    /**
     * Spacing and placement around the input. It does not reorder content:
     * put inline-start/block-start addons before the input in the DOM and
     * inline-end/block-end addons after it so reading and Tab order match.
     */
    align?: InputGroupAddonAlign;
  }
>;

/**
 * Props for {@link InputGroup}.Text: native `span` props plus Lism props.
 *
 * @remarks
 * Static prefix or suffix text. It does not name the input; give it an `id` and
 * reference it from the control with `aria-describedby` when the unit matters.
 */
export type InputGroupTextProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<'span'>, 'className'> & {
    className?: string;
  }
>;

/** Button props; defaults to variant="ghost" and size="sm". */
export type InputGroupButtonProps = WithLismProps<ButtonProps>;

/**
 * Visual frame around one Input or Textarea and its addons. It adds no role
 * or input state; the label, value and validation stay on the control.
 */
const Root = withLism(
  forwardRef<HTMLDivElement, InputGroupRootProps>(function InputGroupRoot(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-input-group', className)}
      />
    );
  }),
);

/** Container for icons, text or a button placed beside or above/below the control. */
const Addon = withLism(
  forwardRef<HTMLDivElement, InputGroupAddonProps>(function InputGroupAddon(
    { className, align = 'inline-start', ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName(
          `ui-input-group__addon ui-input-group__addon--${align}`,
          className,
        )}
      />
    );
  }),
);

/** Static prefix/suffix text. Link meaningful units to the input with aria-describedby. */
const Text = withLism(
  forwardRef<HTMLSpanElement, InputGroupTextProps>(function InputGroupText(
    { className, ...props },
    ref,
  ) {
    return (
      <span
        {...props}
        ref={ref}
        className={withClassName('ui-input-group__text', className)}
      />
    );
  }),
);

/** An existing Button sized for the group; Base UI renders type="button". */
const InputGroupButton = withLism(
  forwardRef<HTMLElement, InputGroupButtonProps>(
    function InputGroupButton(props, ref) {
      return (
        <Button
          variant="ghost"
          size="sm"
          {...props}
          ref={ref}
          className={withClassName('ui-input-group__button', props.className)}
        />
      );
    },
  ),
);

/**
 * A frame that adds prefix or suffix text, icons and buttons around an existing
 * Input or Textarea.
 *
 * @remarks
 * Compose `Field.Root > Field.Label + InputGroup.Root` containing one Input or
 * Textarea plus `InputGroup.Addon` parts. The consumer provides the label and
 * any search, clear or password-visibility logic; the group adds no role or
 * name. Put inline-start/block-start addons before the control and
 * inline-end/block-end addons after it so DOM, Tab and visual order match. Do
 * not add a second input.
 *
 * @example
 * ```tsx
 * <Field.Root name="query">
 *   <Field.Label>Search</Field.Label>
 *   <InputGroup.Root>
 *     <Input type="search" />
 *     <InputGroup.Addon align="inline-end">
 *       <InputGroup.Button>Search</InputGroup.Button>
 *     </InputGroup.Addon>
 *   </InputGroup.Root>
 * </Field.Root>
 * ```
 */
export const InputGroup = { Root, Addon, Text, Button: InputGroupButton };
