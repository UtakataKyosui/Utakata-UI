---

title: Control sizing
description: Button width, input size steps, minimum size tokens and adjustments for one screen
---

Set the size of buttons and inputs with `size`, `width`, `controlSize` and CSS variables. The options on this page were added in `@utakata-ui/react` 1.3.0. Without them, sizes stay the same as in 1.2.

## `width` on `Button` [#width]

- `hug` (default) adds no width CSS and follows the content and the parent layout. A parent that stretches its children, such as a column flex or a grid, still widens it.
- `fill` takes the width of its container and wraps long text.

With `width`, the Lism props `w`, `min-w`, `max-w`, `sz`, `min-sz` and `max-sz` are type errors, also through a spread. `fx`, `fxg` and `fxb` stay available for the parent layout. `IconButton`, `LinkButton`, `ActionButton` and `isSquare` buttons have no `width`.

## `controlSize` on `Field.Control` [#control-size]

Pass `sm`, `md` (default) or `lg`. The minimum height, text and padding match the same step of `Input`. The width does not change. The numeric HTML `size` still works.

## Minimum size tokens [#tokens]

| Variable              | Default  | Applies to                       |
| --------------------- | -------- | -------------------------------- |
| `--ui-control-min-sm` | `2rem`   | `size="sm"` / `controlSize="sm"` |
| `--ui-control-min-md` | `2.5rem` | the default size                 |
| `--ui-control-min-lg` | `3rem`   | `size="lg"` / `controlSize="lg"` |

The `Button` family (including `IconButton`) and `Field.Control` use them. Whatever the value, they never go below 24 CSS px. Override them on `:root` or a theme boundary. Portals inherit from their DOM ancestors, so mount the Portal inside a partial theme.

To make icon-only actions easier to press, set `md` to 44 CSS px.

```css
:root {
  --ui-control-min-md: 2.75rem;
}
```

`Input`, `TextField`, `Select`, `Toggle`, `Pagination` and others do not use these variables. Check for different heights where you place them side by side.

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
/* Keep the width of `size` characters instead of stretching in Field.Root */
.code-field {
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

Check a locally adjusted screen in the browser with [What to check after changing sizes](#recheck). Local adjustments do not waive accessibility requirements.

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

## What to check after changing sizes [#recheck]

- No horizontal overflow or hidden controls at 320 CSS px and at 200% and 400% browser zoom.
- Toolbars, table row heights, joined `ButtonGroup` shapes and overlaps with neighboring actions.
- Wrapping of long and translated text.
- Focus indicators in light, dark and forced colors.
