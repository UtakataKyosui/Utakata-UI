import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { SpinnerSize } from '../metadata/components/Spinner.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/** Status or decorative rendering. Decorative spinners are unfocusable and non-editable. */
export type SpinnerAccessibilityProps =
  | {
      isDecorative?: false;
      /** @deprecated Use `isDecorative`. It will be removed in v2. */
      decorative?: false;
      /**
       * Visually hidden status text. Must not be empty. The default
       * "読み込み中" is Japanese; on a page in another language, pass the text
       * in the page language.
       *
       * @defaultValue `"読み込み中"`
       */
      label?: string;
      tabIndex?: number;
      contentEditable?: ComponentPropsWithoutRef<'span'>['contentEditable'];
    }
  | ((
      | {
          /** Hides the Spinner; visible text nearby must state the progress. */
          isDecorative: true;
          /** @deprecated Use `isDecorative`. It will be removed in v2. */
          decorative?: boolean;
        }
      | {
          isDecorative?: undefined;
          /** @deprecated Use `isDecorative`. It will be removed in v2. */
          decorative: true;
        }
    ) & {
      label?: never;
      tabIndex?: never;
      contentEditable?: never;
    });

/** Spinner props. The component owns its graphic and status semantics. */
export type SpinnerProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<'span'>,
    | 'className'
    | 'children'
    | 'role'
    | 'tabIndex'
    | 'contentEditable'
    | 'dangerouslySetInnerHTML'
    | 'aria-hidden'
    | 'aria-label'
    | 'aria-labelledby'
  > & {
    className?: string;
    size?: SpinnerSize;
    role?: never;
    children?: never;
    dangerouslySetInnerHTML?: never;
    // Declared as never (not only omitted): TypeScript skips excess-property
    // checks for hyphenated JSX attributes, so omission alone would allow them.
    /** The name comes from label; use isDecorative to hide the Spinner. */
    'aria-hidden'?: never;
    /** The name comes from label. */
    'aria-label'?: never;
    /** The name comes from label. */
    'aria-labelledby'?: never;
  } & SpinnerAccessibilityProps
>;

/** An indeterminate loading indicator with a visually hidden status label. */
export const Spinner = withLism(
  forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
    {
      className,
      size = 'md',
      decorative = false,
      isDecorative = decorative,
      label = '読み込み中',
      tabIndex,
      contentEditable,
      role: _role,
      children: _children,
      dangerouslySetInnerHTML: _html,
      'aria-hidden': _hidden,
      'aria-label': _label,
      'aria-labelledby': _labelledBy,
      ...props
    },
    ref,
  ) {
    const classes = withClassName(`ui-spinner ui-spinner--${size}`, className);
    const ring = <span className="ui-spinner__ring" aria-hidden="true" />;
    if (isDecorative)
      return (
        <span
          {...props}
          ref={ref}
          aria-hidden="true"
          contentEditable={false}
          className={classes}
        >
          {ring}
        </span>
      );
    return (
      <span
        {...props}
        ref={ref}
        role="status"
        tabIndex={tabIndex}
        contentEditable={contentEditable}
        className={classes}
      >
        {ring}
        <span className="ui-spinner__label">{label}</span>
      </span>
    );
  }),
);
