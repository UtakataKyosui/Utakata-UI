---

title: Purpose-built entries and type guarantees
description: What the purpose-built components catch by type, what they cannot, and how to typecheck your app
---

Utakata UI has purpose-built entries that take the information each kind of control needs as Props. Names and labels are required Props and conflicting attributes are rejected by type, so TypeScript reports a missing name or an invalid combination. The components build the label and description relationships themselves.

## Purpose-built entries [#entries]

| Use               | Entry           | Required by type                                                                                                                   | Rejected by type                                                                                                                                     | Free composition           |
| ----------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Action with text  | `ActionButton`  | string `label`                                                                                                                     | `children`, `aria-label`, `aria-labelledby`, `isIconOnly`, `isSquare`                                                                                | `Button`                   |
| Icon-only action  | `IconButton`    | `icon`, string `label`                                                                                                             | `children`, `aria-label`, `aria-labelledby`                                                                                                          | `Button` with `isIconOnly` |
| Navigation        | `LinkButton`    | `href`, visible `children`                                                                                                         | `type`, `disabled`, `aria-disabled`, form attributes, `name`, `value`, `role`                                                                        | `<a href>`                 |
| Single-line input | `TextField`     | string `label`                                                                                                                     | `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-errormessage`, `aria-invalid`, `children`, `render`, `value` together with `defaultValue` | `Field` with `Input`       |
| Multi-line input  | `TextareaField` | string `label`                                                                                                                     | the same as `TextField`                                                                                                                              | `Field` with `Textarea`    |
| Named dialog      | `TitledDialog`  | string `title`, body, `closeLabel`, `trigger` or `open` with `onOpenChange`                                                        | `aria-label`, `aria-labelledby`, `aria-describedby`, `role`                                                                                          | `Dialog` parts             |
| Confirmation      | `ConfirmDialog` | `title`, `description`, `cancelLabel`, `confirmLabel`, `onConfirm`, `confirmErrorMessage`, `trigger` or `open` with `onOpenChange` | `children`, `aria-label`, `aria-labelledby`, `aria-describedby`                                                                                      | `AlertDialog` parts        |

Rejected attributes are type errors when written directly, when spread from an object, and when passed through a wrapper that takes the Props type, such as `ActionButtonProps`. When visible text is the name, you do not need an extra `aria-label`.

## Purpose-built entries and composed parts [#composition]

Composed parts such as `Field` with `Input` or the `Dialog` parts let you choose any layout, but types cannot check that you placed a `Field.Label` or a `Dialog.Title`. A missing part is found by development warnings and checks such as axe.

Purpose-built entries take the information as Props and build the structure themselves, so a missing part is a type error. Use a purpose-built entry when its fixed layout is enough, and the composed parts when you need your own layout. Either way, the same Base UI foundation handles keyboard use, focus and dismissal.

## What types cannot check [#limits]

Types guarantee that the required information is present and that rejected combinations are absent. They cannot check:

- Whether the wording is meaningful or translated. `label="Button"` passes the type check.
- Whether a string built at runtime is blank. A blank name triggers a development warning.
- Whether an ID passed to an attribute such as `aria-describedby` exists.
- The meaning of arbitrary JSX passed to `render`, `trigger`, `actions` or a body. A `trigger` button without a name still passes.
- Appearance, contrast and zoom after your own CSS.
- The accessibility of the whole site.

Code that bypasses type checking with `any`, type assertions (`as`) or `@ts-ignore` is not covered.

## Typechecking your app [#typecheck]

1. Set `"strict": true` in `tsconfig.json`.
2. Run `tsc --noEmit` (or your framework's typecheck) in CI and fail on type errors.
3. When your own component takes the Props of a purpose-built entry, use the public type, such as `ActionButtonProps`, as it is. A copy that makes required Props optional loses the guarantee.
4. Fix development `[Utakata-UI a11y]` warnings and check computed names with axe or similar tools. Warnings are not type errors, and a warning-free render is not proof of accessibility.

The type contract is verified with TypeScript 5.9 together with React 18 (`@types/react` 18.3) and React 19 (`@types/react` 19.3).

## What the library checks [#library-checks]

Utakata UI's CI installs the published npm package into a separate project and checks that correct usage passes the typecheck and that missing required information and rejected attributes produce the intended type errors. Unit tests and real-browser tests check that the information you pass is rendered as the right name, description and relationships, and that keyboard use and focus return work. Real screen-reader output, real browser zoom and operating-system high-contrast modes are not checked automatically and remain manual checks for each component.
