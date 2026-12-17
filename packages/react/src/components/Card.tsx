import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
  type ReactNode,
} from 'react';
import type { CardTitleLevel } from '../metadata/components/Card.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

type CardPartProps<T extends ElementType> = Omit<
  ComponentPropsWithoutRef<T>,
  'className'
> & {
  className?: string;
};

/**
 * Props for {@link Card}.Root: native `div` props plus Lism props.
 *
 * @remarks
 * Static, non-interactive container. Do not make it clickable or focusable;
 * put a Button or link inside. Padding, border and background come from
 * `--ui-card-padding`, `--ui-card-border` and `--ui-card-background`.
 */
export type CardRootProps = WithLismProps<CardPartProps<'div'>>;
/**
 * Props for {@link Card}.Header: native `div` props plus Lism props.
 *
 * @remarks
 * Optional wrapper for Title and Description.
 */
export type CardHeaderProps = WithLismProps<CardPartProps<'div'>>;
/**
 * Props for {@link Card}.Title: native heading props plus `level` and Lism props.
 *
 * @remarks
 * `children` is required. Choose `level` from the page's heading outline, not
 * for its visual size; style with `className` instead.
 */
export type CardTitleProps = WithLismProps<
  Omit<CardPartProps<'h3'>, 'children'> & {
    /**
     * Heading level, matching Lism Heading. Choose it from the page outline.
     *
     * @defaultValue '3'
     */
    level?: CardTitleLevel;
    children: ReactNode;
  }
>;
/**
 * Props for {@link Card}.Description: native `p` props plus Lism props.
 */
export type CardDescriptionProps = WithLismProps<CardPartProps<'p'>>;
/**
 * Props for {@link Card}.Content: native `div` props plus Lism props.
 */
export type CardContentProps = WithLismProps<CardPartProps<'div'>>;
/**
 * Props for {@link Card}.Footer: native `div` props plus Lism props.
 *
 * @remarks
 * Typical place for actions; use Button or link elements, not a clickable Card.
 */
export type CardFooterProps = WithLismProps<CardPartProps<'div'>>;

/** Bordered container (`div`) for the card; every part inside is optional. */
const Root = withLism(
  forwardRef<HTMLDivElement, CardRootProps>(function CardRoot(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-card', className)}
      />
    );
  }),
);

/** Wrapper (`div`) for the Title and Description. */
const Header = withLism(
  forwardRef<HTMLDivElement, CardHeaderProps>(function CardHeader(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-card__header', className)}
      />
    );
  }),
);

/** Heading element (`h3` by default) naming the card. */
const Title = withLism(
  forwardRef<HTMLHeadingElement, CardTitleProps>(function CardTitle(
    { className, level = '3', ...props },
    ref,
  ) {
    const Heading = `h${level}` as const;
    return (
      <Heading
        {...props}
        ref={ref}
        className={withClassName('ui-card__title', className)}
      />
    );
  }),
);

/** Paragraph (`p`) with supporting text under the Title. */
const Description = withLism(
  forwardRef<HTMLParagraphElement, CardDescriptionProps>(
    function CardDescription({ className, ...props }, ref) {
      return (
        <p
          {...props}
          ref={ref}
          className={withClassName('ui-card__description', className)}
        />
      );
    },
  ),
);

/** Main body (`div`) of the card. */
const Content = withLism(
  forwardRef<HTMLDivElement, CardContentProps>(function CardContent(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-card__content', className)}
      />
    );
  }),
);

/** Footer region (`div`), usually holding actions. */
const Footer = withLism(
  forwardRef<HTMLDivElement, CardFooterProps>(function CardFooter(
    { className, ...props },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={withClassName('ui-card__footer', className)}
      />
    );
  }),
);

/** Static content grouping. Actions belong to Button or link elements inside. */
export const Card = { Root, Header, Title, Description, Content, Footer };
