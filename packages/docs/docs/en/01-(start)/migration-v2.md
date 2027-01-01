---

title: Migrating from v1 to v2.0
description: Renamed Props, changes to control sizing, how to update, and what to check again
---

v2.0 renames some Props so that the name alone tells what to pass. It also adds APIs that express control sizes by intent and changes some rendered sizes. No public Props that had an effect are removed. There is no runtime deprecation warning.

The new names of the renamed Props and the sizing APIs (`width`, `controlSize`, `--ui-control-min-*`) are already available in 1.3.0. If you switched to the new names in 1.3.0, only the size changes are left to check for v2.0.

This page describes v2.0. The npm `2.0.0` steps can be run after `2.0.0` is published; check the published versions with `npm view @utakata-ui/react versions`.

## Breaking changes at a glance [#summary]

| Change                                                              | Who is affected                                                                            | How you notice                          | What to do                                            |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------- | ----------------------------------------------------- |
| [Renamed Props](#renamed-props)                                     | Apps that use the components and Props in the table                                        | TypeScript errors; search in JavaScript | Use the new names                                     |
| `Toggle` and `ToggleGroup.Item` no longer accept `square`           | Apps that passed `square`                                                                  | TypeScript errors                       | Remove it; it had no effect in v1                     |
| [Icon actions grow from 40px to 44px at `md`](#breaking)            | Apps that use `IconButton` or square `Button`                                              | Look at the screen; no type error       | Check layouts, or [restore the old size](#restore-v1) |
| [The `md` minimum height grows from 40px to 44px](#breaking)        | Themes with a smaller line height or font, and `Field.Control` used as a checkbox or radio | Look at the screen; no type error       | Same as above                                         |
| [`Field.Control` takes the container width](#breaking)              | Apps that place it outside `Field.Root` or in a horizontal row                             | Look at the screen; no type error       | Set `w` or local CSS to keep its own width            |
| Overriding the CSS variable `--ui-button-square-size` has no effect | Apps that overrode this undocumented variable                                              | Look at the screen; no type error       | Use [`--ui-control-min-*`](#tokens)                   |
| Prop names in the manifest change                                   | Tools that read old Prop names from `@utakata-ui/react/manifest`                           | The value becomes `undefined`           | Read the new names                                    |

Public Props and components that are not in this table work as in v1.

### Why these changed [#reasons]

- **Names**: in v1, names such as `active` or `error` did not tell which value to pass or what it does. Booleans now start with `is` and text ends with `Message`, so you can tell what to pass without reading types or comments.
- **Sizes**: icon-only actions are 44×44 CSS px by default so that they are easier to press. Minimum sizes are CSS variables that each app can change.
- **Width**: text controls no longer overflow narrow screens, and they align with their container outside `Field.Root` too.

## Renamed Props [#renamed-props]

Values and behavior do not change. The old names no longer work, so replace them.

| Component                                                                      | v1             | v2.0                  | What to pass                                                                  |
| ------------------------------------------------------------------------------ | -------------- | --------------------- | ----------------------------------------------------------------------------- |
| `TextField`, `TextareaField`                                                   | `error`        | `errorMessage`        | The text of the error shown now                                               |
| `ConfirmDialog`                                                                | `errorMessage` | `confirmErrorMessage` | The text to show when the confirm action fails, or a function that returns it |
| `Pagination.Link`                                                              | `active`       | `isCurrent`           | Whether the link is the current page                                          |
| `Sidebar.MenuButton`                                                           | `current`      | `isCurrent`           | Whether the item is the current location                                      |
| `Button`, `InputGroup.Button`, `Sidebar.Trigger`, `Toggle`, `ToggleGroup.Item` | `iconOnly`     | `isIconOnly`          | Whether the action shows only an icon; `true` requires a name                 |
| `Button`, `InputGroup.Button`, `Sidebar.Trigger`                               | `square`       | `isSquare`            | Whether to make the target square                                             |
| `Separator`, `Spinner`                                                         | `decorative`   | `isDecorative`        | Whether it is decoration only, hidden from assistive technology               |

- `square` on `Toggle` and `ToggleGroup.Item` was accepted by the types in v1 but had no effect. In v2.0 `isSquare` is a type error there too, so remove it instead of renaming it.
- `active` on `NavigationMenu.Link` is a Base UI prop and does not change.
- TypeScript reports old names written directly in JSX. JavaScript, `any` values and spread objects may not be reported. Error text or the current location would then be neither shown nor announced, so search the whole project.
- For `ConfirmDialog`, unlike `TextField`, `errorMessage` is the old name. Check each component instead of replacing everything at once.

```tsx
// v1
<TextField label="Name" error="Enter a name" />
<Button iconOnly square aria-label="Close">×</Button>

// v2.0
<TextField label="Name" errorMessage="Enter a name" />
<Button isIconOnly isSquare aria-label="Close">×</Button>
```

## Visual changes [#breaking]

1. `IconButton` and `isSquare` buttons (`square` in v1) change from 40×40 to 44×44 CSS px at `md`.
2. The `md` minimum height of `Button`, `LinkButton`, `ActionButton` and `Field.Control` changes from 40 to 44 CSS px. With the standard line height the rendered height stays 46 CSS px; themes with a smaller line height or font become taller. With `type="checkbox"` or `"radio"`, the rendered `Field.Control` height changes from 40 to 44 CSS px.
3. `Field.Control` (except checkbox and radio) takes the width of its container instead of its intrinsic width. You see a difference in these cases:
   - Placed directly, outside `Field.Root`: in a block or a horizontal row it grows from its intrinsic width to the container width.
   - A container narrower than the intrinsic width: it shrinks instead of overflowing.

   Inside the standard grid `Field.Root` it already stretched in v1, so many screens look the same. Check every screen that places it in a horizontal row.

The `Button` inside `ConfirmDialog`, `TitledDialog`, `Carousel` and `DatePicker`, plus `InputGroup.Button`, `Sidebar.Trigger` and `ButtonGroup`, follow the same sizes. `Input`, `TextField`, `Textarea`, `NativeSelect`, `Select`, `Combobox`, `Toggle`, `Pagination`, `Calendar` and others do not change, so a screen that mixes 44px icon actions with 40px controls may look uneven.

## v1 to v2.0 [#mapping]

| v1                                           | v2.0                                              | What to do                                                                                                   |
| -------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `<Button size="md">`                         | Same                                              | Nothing                                                                                                      |
| `<Button w="100%">`                          | Still works; `<Button width="fill">` is preferred | Optional; do not set both                                                                                    |
| `Button` with its own width                  | Keep `w`                                          | Nothing                                                                                                      |
| `<IconButton>`                               | Same                                              | Check layouts at 44px; override the token to go back                                                         |
| `<Field.Control>`                            | `controlSize="md"` by default, width 100%         | Use `w` or local CSS for its own width                                                                       |
| `<Field.Control size={20}>`                  | Same HTML attribute; the CSS width 100% wins      | For a character width, set `inline-size: auto` in local CSS (also `justify-self: start` inside `Field.Root`) |
| Input or button sizes changed with local CSS | `controlSize` / `size`, or the public tokens      | Later layers and unlayered CSS still win; check rendered sizes                                               |
| `g` on `Stack` / `Flex`                      | Same                                              | Nothing                                                                                                      |

## New props and tokens [#new-api]

### `Button` `width`

`width="hug"` (default) adds no width CSS and follows the content and the parent layout. A parent that stretches children, such as a column flex or grid, still widens it as in v1. `width="fill"` takes the container width and wraps long text.

With `width` set, the Lism props `w`, `min-w`, `max-w`, `sz`, `min-sz` and `max-sz` are type errors, also through spreads. `fx`, `fxg` and `fxb` place the button in its parent and stay available. `IconButton`, `LinkButton`, `ActionButton` and `isSquare` buttons have no `width`. Types cannot detect `any` values, `className` or `style`.

### `Field.Control` `controlSize`

`sm`, `md` (default) or `lg`. Minimum height, text and padding match the `Input` step of the same name (standard heights 38, 46 and 50 CSS px). The native numeric `size` stays the HTML attribute.

### Size tokens [#tokens]

| Variable              | Default   | Applies to                       |
| --------------------- | --------- | -------------------------------- |
| `--ui-control-min-sm` | `2rem`    | `size="sm"` / `controlSize="sm"` |
| `--ui-control-min-md` | `2.75rem` | The default size                 |
| `--ui-control-min-lg` | `3rem`    | `size="lg"` / `controlSize="lg"` |

The `Button` family (including `IconButton`) and `Field.Control` use them. Whatever the value, enabled targets never go below 24×24 CSS px. The components do not redeclare them, so override them on `:root` or a theme boundary. Portals inherit from their DOM ancestors, so mount the Portal inside a partial theme.

## Restore the v1 `md` size [#restore-v1]

Add this to your CSS. `Button`, `IconButton`, `Field.Control` at `md` and the components that use them return to a 40 CSS px minimum. The `Field.Control` width is not restored.

```css
:root {
  --ui-control-min-md: 2.5rem;
}
```

## Extend locally [#extend]

Try these in order for a screen-specific change, and stop at the first one that is enough.

1. Component Props: `size`, `controlSize`, `width`, `variant`, and `g` on `Stack` / `Flex` for spacing.
2. Public tokens: for a change shared by several screens, override `--ui-*` variables on `:root` or a theme boundary.
3. Local CSS: for one screen, add your own class with `className` and style it. Do not depend on internal library selectors or on the order of the generated CSS.

```tsx
<Field.Root>
  <Field.Label>Verification code</Field.Label>
  <Field.Control className="code-field" size={8} />
</Field.Root>
<IconButton className="toolbar-action" icon={<SaveIcon />} label="Save" />
```

```css
/* Character-based width (unlayered CSS wins over the library) */
.code-field {
  inline-size: auto;
  justify-self: start;
}

/* Set both axes to keep the square */
.toolbar-action {
  inline-size: 3.5rem;
  block-size: 3.5rem;
}
```

### Using `style` [#style]

Use `style` for values that belong to one element, such as values computed at run time. Pass an object as the default. Components whose types also accept a function of their state let you use one.

```tsx
<Button style={{ marginBlockStart: offset }}>Save</Button>;
```

An inline `style` wins over normal declarations from themes and local CSS, so later CSS cannot override the same property. Keep values that a theme should control out of `style`. Do not make `!important` your standard way to extend.

Native HTML and third-party components can share the screen. Their names, keyboard behavior and focus are their own responsibility.

### What is not detected automatically [#limits]

- Types check combinations of public Props, such as an unnamed icon action or `width` with a Lism width. They do not check the contents of `className`, `style` or CSS, or values passed through `any`.
- Development warnings report problems such as a missing name or reference on library components. They do not run in production builds. They do not check rendered size, spacing between targets, contrast or how focus looks. Native HTML and third-party components are not diagnosed.
- Utakata UI does not distribute lint rules for sizing or `style` usage. Even with lint in your app, static checks cannot guarantee the rendered size or focus indicator.

Check a locally adjusted screen in the browser with [What to check again](#recheck). Local adjustments do not waive accessibility requirements.

## Misuse [#misuse]

```tsx
// Type error: width cannot be combined with a Lism width
<Button width="fill" w="10rem">Save</Button>
// Type error: isSquare buttons take no width
<Button isIconOnly isSquare width="fill" aria-label="Add">+</Button>
// Type error: IconButton has no width
<IconButton width="fill" icon="+" label="Add" />
// Type error: the semantic size is controlSize
<Field.Control size="lg" />
```

Types cannot catch the following. Avoid it.

```css
/* Defeats the 24px floor and makes the button hard to use */
.ui-button {
  min-height: 0;
  block-size: 1rem;
}
```

## Update steps [#update]

Commit your work first, whichever way you installed.

### npm package

```sh
npm install @utakata-ui/react@^2.0.0
```

Run the typecheck (`tsc --noEmit`) and the build. The stylesheet import (`@utakata-ui/react/styles.css`) does not change.

### Source copy (CLI)

Copied source does not receive npm updates. The shared files (`styles/styles.css`, types and helpers) are used by all components, so take **every component you added** again in one go. Preview the overwritten files with `--dry-run`, then re-apply local edits from the diff.

```sh
npx -y @utakata-ui/cli add button iconbutton field --overwrite --dry-run
npx -y @utakata-ui/cli add button iconbutton field --overwrite
```

The registry may serve content from a different point in time than the published npm version. Review what you copied in the diff.

## What to check again [#recheck]

- No old Props are left, especially for error text, the current location and icon-only buttons.
- No horizontal overflow or hidden controls at 320 CSS px and at 200% and 400% browser zoom.
- `Field.Control` placed in horizontal rows, and `Button` inside flex and grid.
- Overlaps where icon actions grew to 44px, toolbars, table row heights and joined `ButtonGroup` shapes.
- Wrapping of long and translated text.
- Focus indicators in light, dark and forced colors, and themes inside Portals.
- Keyboard operation and announcements of names, descriptions and errors.

The library's automated checks do not verify your local CSS, translations or page composition. Check screen reader output and real devices on the finished screens.
