---

title: Prepare for v2
description: New prop names added in 1.3 and the changes planned for v2
---

1.3 is the transition period before v2. It adds new names for some props and keeps the old names working. **You do not have to change any code to update to 1.3.** v2 will remove the old names, so replace them when it suits you.

## Renamed props [#renamed-props]

The values you pass and the behavior are the same.

| Component                                                                      | Old name (deprecated) | New name              | What to pass                                                       |
| ------------------------------------------------------------------------------ | --------------------- | --------------------- | ------------------------------------------------------------------ |
| `TextField`, `TextareaField`                                                   | `error`               | `errorMessage`        | The text of the error shown now                                    |
| `ConfirmDialog`                                                                | `errorMessage`        | `confirmErrorMessage` | The text for a failed confirmation, or a function that builds it   |
| `Pagination.Link`                                                              | `active`              | `isCurrent`           | Whether it is the current page                                     |
| `Sidebar.MenuButton`                                                           | `current`             | `isCurrent`           | Whether it is the current location                                 |
| `Button`, `InputGroup.Button`, `Sidebar.Trigger`, `Toggle`, `ToggleGroup.Item` | `iconOnly`            | `isIconOnly`          | Whether the action shows only an icon; `true` requires a name      |
| `Button`, `InputGroup.Button`, `Sidebar.Trigger`                               | `square`              | `isSquare`            | Whether the button is square                                       |
| `Separator`, `Spinner`                                                         | `decorative`          | `isDecorative`        | Whether it is only decoration and hidden from assistive technology |

- `square` has no effect on `Toggle` and `ToggleGroup.Item`. Remove it instead of renaming it.
- `active` on `NavigationMenu.Link` is a Base UI prop and does not change.
- `errorMessage` is the old name on `ConfirmDialog` but the new name on `TextField`. Check each component instead of replacing everything at once.
- When both names are passed, the new name is used.

```tsx
// Up to 1.2 (still works in 1.3)
<TextField label="Name" error="Enter your name" />
<Button iconOnly square aria-label="Close">×</Button>

// New names
<TextField label="Name" errorMessage="Enter your name" />
<Button isIconOnly isSquare aria-label="Close">×</Button>
```

### Why the names changed [#reasons]

Names such as `active` and `error` did not tell what to pass or what it was for. Booleans now start with `is` and text ends with `Message`, so the name is enough without reading the type or comment. Names that HTML and Base UI define, such as `disabled` and `open`, do not change.

### Find the old names [#find]

TypeScript editors mark old names written in JSX as deprecated (struck through). The typecheck still passes, and there is no warning at run time. JavaScript, `any` values and spreads may not be marked, so search the whole project for the names in the table.

If an old name is still there in v2, error text or the current location may no longer be shown or announced.

## Changes planned for v2 [#planned]

There is no release date for v2, and the plan may change before it is published.

- The old names in the table are removed.
- Icon-only actions (`IconButton` and square `Button`) at `md` grow from 40×40 to 44×44 CSS px.
- The minimum height of `Button`, `LinkButton`, `ActionButton` and `Field.Control` at `md` grows from 40 to 44 CSS px.
- `Field.Control` (except checkbox and radio) takes the width of its container in every layout, such as a flex row. Directly inside `Field.Root` it already does.

You can try the new size in 1.3 with a CSS variable.

```css
:root {
  --ui-control-min-md: 2.75rem;
}
```

See [Control sizing](/en/sizing) for details.

## Update steps [#update]

### npm package

```sh
npm install @utakata-ui/react@^1.3.0
```

### Source copy (CLI)

Copied source does not receive npm updates. The shared files (`styles/styles.css`, types and helpers) are used by all components, so take **every component you added** again in one go. Preview the overwritten files with `--dry-run`, then re-apply local edits from the diff.

```sh
npx -y @utakata-ui/cli add button iconbutton field --overwrite --dry-run
npx -y @utakata-ui/cli add button iconbutton field --overwrite
```
