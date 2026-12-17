'use client';

import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import type { AvatarSize } from '../metadata/components/Avatar.js';
import { withClassName } from './classNames.js';
import { type WithLismProps, withLism } from './lism.js';

/**
 * Props for {@link Avatar}.Root: Base UI Avatar root props plus Lism props.
 *
 * @remarks
 * `size` selects a preset circle size; override `--ui-avatar-size` to use a custom
 * size. Root only provides the frame and loading state, so put the Image and
 * Fallback inside it.
 *
 * @defaultValue `size` is `'md'`.
 */
export type AvatarRootProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseAvatar.Root>, 'className'> & {
    className?: string;
    size?: AvatarSize;
  }
>;

/**
 * Props for {@link Avatar}.Image: Base UI Avatar image props plus Lism props.
 *
 * @remarks
 * `alt` is required. Base UI renders the `img` only after it loads, so assistive
 * technology reads either this `alt` or the Fallback text, not both. Describe the
 * person or organization by name, not the photo; pass `alt=""` only when a visible
 * name is adjacent, and then set `aria-hidden="true"` on the Fallback.
 */
export type AvatarImageProps = WithLismProps<
  Omit<
    ComponentPropsWithoutRef<typeof BaseAvatar.Image>,
    'className' | 'alt'
  > & {
    className?: string;
    /** The name of the person or organization, or "" when a visible name is adjacent. */
    alt: string;
  }
>;

/**
 * Props for {@link Avatar}.Fallback: Base UI Avatar fallback props plus Lism props.
 *
 * @remarks
 * Shown until the image loads, after an error, and after `src` changes until the
 * new image loads. Pass initials or a short name as children; they are not
 * generated or split, and should identify the same person as the image. Use
 * `delay` (milliseconds) to hold the Fallback back briefly and avoid a flash
 * for fast-loading images.
 *
 * @defaultValue `delay` is `0`.
 */
export type AvatarFallbackProps = WithLismProps<
  Omit<ComponentPropsWithoutRef<typeof BaseAvatar.Fallback>, 'className'> & {
    className?: string;
  }
>;

/** Circular frame that owns the image loading state and the `size`. */
const Root = withLism(
  forwardRef<HTMLSpanElement, AvatarRootProps>(function AvatarRoot(
    { className, size = 'md', ...props },
    ref,
  ) {
    return (
      <BaseAvatar.Root
        {...props}
        ref={ref}
        className={withClassName(`ui-avatar ui-avatar--${size}`, className)}
      />
    );
  }),
);

/** Image shown once loaded; requires `alt`. */
const Image = withLism(
  forwardRef<HTMLImageElement, AvatarImageProps>(function AvatarImage(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseAvatar.Image
        {...props}
        ref={ref}
        className={withClassName('ui-avatar__image', className)}
      />
    );
  }),
);

/** Text or content shown while the image is unavailable. */
const Fallback = withLism(
  forwardRef<HTMLSpanElement, AvatarFallbackProps>(function AvatarFallback(
    { className, ...props },
    ref,
  ) {
    return (
      <BaseAvatar.Fallback
        {...props}
        ref={ref}
        className={withClassName('ui-avatar__fallback', className)}
      />
    );
  }),
);

/**
 * A person or organization image with a text fallback, built on Base UI Avatar.
 *
 * @remarks
 * Compose `Root > Image + Fallback`. `alt` on the Image is required by type.
 * Avatar is not interactive; to make it clickable wrap it in a Button or link
 * that has its own accessible name.
 *
 * @example
 * ```tsx
 * <Avatar.Root size="md">
 *   <Avatar.Image src="/users/aya.jpg" alt="Aya" />
 *   <Avatar.Fallback>A</Avatar.Fallback>
 * </Avatar.Root>
 * ```
 */
export const Avatar = { Root, Image, Fallback };
