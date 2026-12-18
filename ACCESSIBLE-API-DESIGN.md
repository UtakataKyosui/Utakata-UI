# Purpose-built API design record (Refs #174)

This is a maintainer record for the "purpose-built components and public Props
that make accessibility requirements type constraints" work. It is not user
documentation: the public behavior is described in the component reference.
Candidate names below are design candidates; only the rows marked **adopted**
exist in the public API.

## Scope of the guarantee

Types guarantee statically expressible required information and forbidden
combinations. They do not guarantee wording quality, translation, non-blank
dynamic strings, existence of external IDs, the meaning of arbitrary JSX, the
effect of custom CSS or whole-site accessibility. Code that bypasses type
checking (`any`, assertions, `@ts-ignore`) is out of scope. Type errors,
editor guidance (JSDoc) and development DOM diagnostics are separate things:
runtime diagnostics supplement types and are not type warnings.

## Initial targets

| Use                  | Candidate                                    | Required information                                         | Forbidden combinations                                                                                                                | Generated structure                                                                   | Existing API                                                   | Status      |
| -------------------- | -------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------- |
| Action with text     | `Button` (existing)                          | Visible text as children                                     | none enforced beyond Base UI                                                                                                          | none                                                                                  | Unchanged; visible text is a valid name                        | Existing    |
| Icon-only action     | `IconButton`                                 | `icon`, string `label`                                       | `children`, `aria-label`, `aria-labelledby` (also through spreads)                                                                    | `aria-label` from `label`; `aria-hidden` icon wrapper; square target                  | Complements `Button iconOnly` (name from an existing element)  | **Adopted** |
| Action vs navigation | Link API with `href`                         | `href` for links                                             | Mixing button-only and link-only Props                                                                                                | none                                                                                  | Navigation uses native links; `Button` stays a `button`        | Not started |
| Labeled input        | `TextField`                                  | string `label`; optional description, error, required, value | `aria-label`/`-labelledby`/`-describedby`/`-errormessage`/`-invalid`, `children`, `render`, non-text `type`, `value` + `defaultValue` | Label, input, description and error IDs and associations; `aria-invalid` from `error` | `Field` + `Input` remain the flexible composition              | **Adopted** |
| Named dialog         | Title-required dialog entry; confirm variant | `title`; description, cancel and confirm for confirmations   | Missing title                                                                                                                         | `Dialog.Title`, description and actions                                               | `Dialog` / `AlertDialog` parts remain the flexible composition | Not started |

## IconButton decision

- Compared options: (a) tighten `Button` further; (b) add `IconButton`. `Button iconOnly` already requires `aria-label` or `aria-labelledby`, but it leaves the icon, the `aria-hidden` wrapper and the square sizing to the caller and accepts any `children`. A separate entry takes only the two facts that matter, so there is nothing to forget or duplicate.
- Chosen: add `IconButton` and keep `Button iconOnly` unchanged. This is additive, so no existing public API is removed or made stricter and there is no compatibility break. Removing or narrowing `Button iconOnly` belongs to the v2 decisions (#179, #203, #180, #183, #184) and is not done here.
- Bypasses considered: `children` (rejected by `children?: never`), `aria-label`/`aria-labelledby` (rejected by optional `never` members, which also reject spreads), wrappers (`IconButtonProps` carries the same constraints), and `render` (accepted; the element supplied must stay a button or link that keeps the name — type-level guarantees stop at `render`).
- Remaining dynamic checks: a blank `label` is only a development warning; label wording, translation, contrast and zoom stay with the consumer and manual checks.

## TextField decision

- Compared options: (a) make `Field` + `Input` stricter; (b) add `TextField`. A composition of parts cannot require that `Field.Label` exists or that help and error text are linked, and tightening the existing parts would break valid custom layouts. A single entry that takes the label, help and error as Props builds that structure itself.
- Chosen: add `TextField` and keep `Field`, `Input` and `Textarea` unchanged. This is additive, so there is no compatibility break. `TextField` renders our `Field.Root`/`Field.Label`/`Field.Description`/`Field.Error` and the Base UI Input with the existing `ui-input` classes, so Base UI generates the IDs, `for`, `aria-labelledby` and `aria-describedby`, and keeps its validation, disabled and form behavior.
- Props: `label` is a required `string` (visible label and name). `description` is `ReactNode` (help may contain formatting or a link). `error` is a `string`, so "is there an error" has one meaning: a non-blank string sets Base UI `invalid` and renders `Field.Error match`; an omitted, empty or blank string leaves the field to Base UI's own validation, which still shows the browser message for `required` after submit. `value` and `defaultValue` are typed `string` and mutually exclusive (a discriminated union; `value` with `readOnly` or with `onChange` instead of `onValueChange` stays valid, so a change handler is not required by type). `type` is limited to `text | email | password | search | tel | url`, the types that render a single-line text box. `size` reuses `Input` sizes. `ref` targets the input; `className`, `style` and Lism Props target the field container. A consumer `id` is accepted and the label follows it (useful for error-summary links).
- Rejected by type (also through spreads and `TextFieldProps` wrappers): missing `label`, a non-string `label`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-errormessage`, `aria-invalid`, `children`, `render`, other `type` values, and `value` with `defaultValue`. `render` is rejected (unlike `IconButton`) because replacing the input would drop the generated relationships.
- Multi-line text is out of scope for this entry: `Textarea` has different sizing and limit guidance, so a separate multiline entry (or a `TextArea`-style sibling) is a later decision. Numbers, dates, choices, OTP and input groups also stay with `Field` and their own controls.
- Remaining dynamic checks: a blank `label` is only a development warning; a blank `error` is treated as no error. Required wording ("required" in label or description), error wording, translation, `autoComplete`, zoom and screen-reader output stay with the consumer and manual rule `text-field.manual-output`. In server-rendered HTML the label is already associated, while Base UI adds `aria-describedby` for the description and error after hydration.

## Verification of the type contract

`scripts/verify-react-package.mjs` installs the packed tarball into an
independent strict consumer (TypeScript 5.9.3 with React 18.3.1 / types 18.3.31
and React 19.3.1 / types 19.3.0), without source aliases. Positive fixtures
cover direct use, spread props, controlled `disabled` and a wrapper, and for
`TextField` controlled and uncontrolled values, `ref`, `id` and a wrapper. The
negative `IconButton` and `TextField` fixtures are compiled separately and each one is matched
to the expected compiler diagnostic code and message on its own line, so a case
cannot pass by failing for another reason. A known-invalid control weakens the
shipped declaration (`label` made optional for both components, and
`aria-describedby` accepted for `TextField`) and requires the negative checks to
fail. Server rendering checks that the `TextField` label points at the input. Existing fixtures still use `@ts-expect-error`.

Library CI also checks the DOM that the types promise: the computed accessible
name in every variant and size, the `aria-hidden` icon, click/disabled/type/ref
behavior, and axe. Real-browser contrast/target-size/forced-colors/zoom review
and screen-reader output for `IconButton` are **unverified** (manual rule
`icon-button.rendering`). For `TextField`, unit tests check the computed name,
label `for`, `aria-describedby` for description and error, `aria-invalid`,
required/disabled/read-only, controlled and uncontrolled values and form
submission, plus axe; the browser fixture renders every size and is covered by
the rendered axe baseline. Screen-reader output, real zoom and OS forced colors
for `TextField` are **unverified** (manual rule `text-field.manual-output`).

## Out of scope so far

A multiline text entry, the dialog entries, the link/action split, and the `#173`
recipe, `#176` skill and `#177` JSDoc updates beyond what this component needs.
