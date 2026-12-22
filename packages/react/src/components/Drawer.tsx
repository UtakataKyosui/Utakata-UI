'use client';

import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ElementType,
  forwardRef,
  useContext,
} from 'react';
import type { DrawerSide } from '../metadata/components/Drawer.js';
import { useAccessibilityRef } from './accessibility.js';
import { withClassName } from './classNames.js';
import { uiControlProps, type WithLismProps, withLism } from './lism.js';

type DrawerPartProps<T extends ElementType> = WithLismProps<
  Omit<ComponentPropsWithoutRef<T>, 'className'> & {
    className?: string;
  }
>;

/**
 * Props for {@link Drawer}.Popup: Base UI Drawer popup props plus Lism props.
 *
 * @remarks
 * The popup needs an accessible name; compose a `Drawer.Title` (or use
 * `aria-label`/`aria-labelledby`). Development builds warn when it is missing.
 * `children` are placed inside a scrollable content region, so keep them free
 * of fixed heights. Tune `initialFocus` and `finalFocus` only when the default
 * focus targets are wrong.
 */
export type DrawerPopupProps = DrawerPartProps<typeof BaseDrawer.Popup>;

/**
 * Props for {@link Drawer}.Root: Base UI Drawer root props plus `side`.
 *
 * @remarks
 * A Drawer is always modal and its swipe direction follows `side`, so `modal`,
 * `swipeDirection` and the snap point options are typed as `never` and are
 * rejected at typecheck time. For controlled use pass `open` with
 * `onOpenChange`; `defaultOpen` starts it open.
 *
 * @defaultValue `side` is `'bottom'`, `defaultOpen` is `false`.
 */
export type DrawerRootProps<Payload = unknown> = Omit<
  BaseDrawer.Root.Props<Payload>,
  | 'modal'
  | 'swipeDirection'
  | 'snapPoints'
  | 'snapPoint'
  | 'defaultSnapPoint'
  | 'onSnapPointChange'
  | 'snapToSequentialPoints'
> & {
  /**
   * Viewport edge the drawer is attached to.
   *
   * @defaultValue 'bottom'
   */
  side?: DrawerSide;
  /** A Drawer is always modal; the `modal` option is not available. */
  modal?: never;
  /** The swipe direction follows `side`; set `side` instead. */
  swipeDirection?: never;
  /** Snap points are not provided. */
  snapPoints?: never;
  /** Snap points are not provided. */
  snapPoint?: never;
  /** Snap points are not provided. */
  defaultSnapPoint?: never;
  /** Snap points are not provided. */
  onSnapPointChange?: never;
  /** Snap points are not provided. */
  snapToSequentialPoints?: never;
};

// The swipe that dismisses a drawer moves it back toward its own edge.
const swipeDirections = {
  top: 'up',
  right: 'right',
  bottom: 'down',
  left: 'left',
} as const satisfies Record<DrawerSide, string>;

const SideContext = createContext<DrawerSide>('bottom');

const popupDiagnostics = {
  name: 'Drawer.Popup',
  fix: 'Provide a Drawer.Title or another accessible label.',
};

/**
 * The Base UI Drawer root. `side` picks the edge and the matching swipe-to-
 * dismiss direction; `modal` and the snap point options are not available.
 */
function Root<Payload = unknown>({
  side = 'bottom',
  ...props
}: DrawerRootProps<Payload>) {
  return (
    <SideContext.Provider value={side}>
      <BaseDrawer.Root
        {...(props as BaseDrawer.Root.Props<Payload>)}
        swipeDirection={swipeDirections[side]}
      />
    </SideContext.Provider>
  );
}

/** Dimmed overlay behind the Popup; a pointer press on it dismisses the drawer. */
const Backdrop = withLism(
  forwardRef<HTMLDivElement, DrawerPartProps<typeof BaseDrawer.Backdrop>>(
    function DrawerBackdrop({ className, ...props }, ref) {
      return (
        <BaseDrawer.Backdrop
          {...props}
          ref={ref}
          className={withClassName(
            'ui-dialog__backdrop ui-drawer__backdrop',
            className,
          )}
        />
      );
    },
  ),
);

/**
 * The drawer surface, attached to the edge chosen on `Drawer.Root`. It renders
 * the Base UI viewport (required for swipe handling), popup and a scrollable
 * content region, so name it with `Drawer.Title` and include a `Drawer.Close`.
 */
const Popup = withLism(
  forwardRef<HTMLDivElement, DrawerPopupProps>(function DrawerPopup(
    { className, children, ...props },
    ref,
  ) {
    const side = useContext(SideContext);
    const accessibilityRef = useAccessibilityRef(popupDiagnostics, ref);
    return (
      <BaseDrawer.Viewport className="ui-drawer__viewport" data-side={side}>
        <BaseDrawer.Popup
          {...props}
          ref={accessibilityRef}
          data-side={side}
          className={withClassName(
            `ui-dialog__popup ui-drawer__popup ui-drawer__popup--${side}`,
            className,
          )}
        >
          <BaseDrawer.Content className="ui-drawer__content">
            {children}
          </BaseDrawer.Content>
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    );
  }),
);

/** Heading that names the drawer; the Popup's accessible name comes from it. */
const Title = withLism(
  forwardRef<HTMLHeadingElement, DrawerPartProps<typeof BaseDrawer.Title>>(
    function DrawerTitle({ className, ...props }, ref) {
      return (
        <BaseDrawer.Title
          {...props}
          ref={ref}
          className={withClassName('ui-dialog__title', className)}
        />
      );
    },
  ),
);

/** Paragraph that describes the drawer; exposed as its accessible description. */
const Description = withLism(
  forwardRef<
    HTMLParagraphElement,
    DrawerPartProps<typeof BaseDrawer.Description>
  >(function DrawerDescription({ className, ...props }, ref) {
    return (
      <BaseDrawer.Description
        {...props}
        ref={ref}
        className={withClassName('ui-dialog__description', className)}
      />
    );
  }),
);

/**
 * A modal panel attached to a viewport edge that can also be swiped away,
 * built on Base UI Drawer.
 *
 * @remarks
 * Compose `Root > Trigger + Portal > (Backdrop + Popup > (Title + Description + Close))`.
 * Base UI provides the modal dialog role, focus trapping, scroll lock, Escape
 * and backdrop dismissal, swipe dismissal and focus restoration; Drawer adds edge
 * placement, a scrollable content region and a slide transition that
 * `prefers-reduced-motion` removes. The consumer supplies the Title, a useful
 * Description and a visible Close, because swiping must never be the only way to
 * close. Do not run irreversible actions on pointer or touch start. The sides are
 * physical (`left` stays left in right-to-left languages); size the panel with
 * `--ui-drawer-size`. Use Sheet for an edge panel without swipe, Dialog for a
 * centered modal.
 *
 * @example
 * ```tsx
 * <Drawer.Root side="bottom">
 *   <Drawer.Trigger>Open filters</Drawer.Trigger>
 *   <Drawer.Portal>
 *     <Drawer.Backdrop />
 *     <Drawer.Popup>
 *       <Drawer.Title>Filters</Drawer.Title>
 *       <Drawer.Description>Narrow the list.</Drawer.Description>
 *       <Drawer.Close>Close</Drawer.Close>
 *     </Drawer.Popup>
 *   </Drawer.Portal>
 * </Drawer.Root>
 * ```
 */
export const Drawer = {
  Root,
  /** Button that opens the drawer; use `render` to render your own button. */
  Trigger: withLism(BaseDrawer.Trigger, [], uiControlProps),
  /** Renders the Backdrop and Popup into a portal at the end of the document. */
  Portal: BaseDrawer.Portal,
  Backdrop,
  Popup,
  Title,
  Description,
  /** Button that closes the drawer; include a visible one in every Popup. */
  Close: withLism(BaseDrawer.Close, [], uiControlProps),
};
