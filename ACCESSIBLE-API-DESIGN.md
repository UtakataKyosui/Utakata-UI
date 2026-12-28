# Purpose-built API design record (Refs #174)

This is a maintainer record for the "purpose-built components and public Props
that make accessibility requirements type constraints" work. It is not user
documentation: the public behavior is described in the component reference
and in the public guide on purpose-built entries.

## Scope of the guarantee

Types guarantee statically expressible required information and forbidden
combinations. They do not guarantee wording quality, translation, non-blank
dynamic strings, existence of external IDs, the meaning of arbitrary JSX, the
effect of custom CSS or whole-site accessibility. Code that bypasses type
checking (`any`, assertions, `@ts-ignore`) is out of scope. Type errors,
editor guidance (JSDoc) and development DOM diagnostics are separate things:
runtime diagnostics supplement types and are not type warnings.

## Initial targets

Every row below is **adopted** and exported from `@utakata-ui/react`. The
public guide is `packages/docs/docs/04-(advanced)/purpose-built-apis.md`
(`/purpose-built-apis`).

| Use                  | Entry           | Required information                                                                                                            | Forbidden combinations                                                                                                                | Generated structure                                                                           | Public Props                                                                                                          | Existing API                                        | Misuse caught by types                                                       | Remaining dynamic checks                                                             |
| -------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Action with text     | `ActionButton`  | string `label`                                                                                                                  | `children`, `aria-label`, `aria-labelledby`, `isIconOnly`, `isSquare`                                                                 | `label` as text (the name); `aria-hidden` wrappers for `startIcon`/`endIcon`                  | `label`, `startIcon`, `endIcon`, `variant`, `size`, Base UI button Props, Lism Props                                  | `Button` unchanged (free children)                  | missing or non-string label, icon or ARIA as the name, icon-only flags       | blank label (dev warning), wording, translation, wrapping, contrast, zoom            |
| Icon-only action     | `IconButton`    | `icon`, string `label`                                                                                                          | `children`, `aria-label`, `aria-labelledby`                                                                                           | `aria-label` from `label`; `aria-hidden` icon wrapper; square target                          | `icon`, `label`, `variant`, `size`, Base UI button Props                                                              | `Button isIconOnly` (name from an existing element) | missing name or icon, competing name sources                                 | blank label (dev warning), wording, tooltip misuse, contrast                         |
| Action vs navigation | `LinkButton`    | `href`, visible `children`                                                                                                      | `type`, `disabled`, `aria-disabled`, `form*`, `name`, `value`, `role`                                                                 | native `a` with Button classes; `noopener` for `_blank`                                       | `href`, `children`, `variant`, `size`, `target`, `rel`, `render`, anchor Props                                        | `Button` stays a `button`; plain anchors            | missing href or text, button-only Props on a link                            | missing visible text and label-in-name (dev warnings), link wording, new-tab wording |
| Labeled input        | `TextField`     | string `label`                                                                                                                  | `aria-label`/`-labelledby`/`-describedby`/`-errormessage`/`-invalid`, `children`, `render`, non-text `type`, `value` + `defaultValue` | label, input, description and error IDs and associations; `aria-invalid` from `errorMessage`  | `label`, `description`, `errorMessage`, `type`, `size`, value Props, input Props                                      | `Field` + `Input`                                   | missing label, hand-written relationships, invalid type, mixed control state | blank label (dev warning), blank error treated as valid, required/error wording      |
| Labeled multi-line   | `TextareaField` | string `label`                                                                                                                  | as `TextField`, without `type`                                                                                                        | as `TextField`, with a native textarea                                                        | as `TextField` plus `rows`, `maxLength`                                                                               | `Field` + `Textarea`                                | as `TextField`                                                               | as `TextField`, plus stating `maxLength` in visible text                             |
| Named dialog         | `TitledDialog`  | string `title`, `children`, `closeLabel`, `trigger` or `open` + `onOpenChange`                                                  | `aria-label`, `aria-labelledby`, `aria-describedby`, `role`, `open` without `onOpenChange`, `open` with `defaultOpen`                 | Dialog Title, optional Description, body, close button then `actions`                         | `title`, `description`, `children`, `closeLabel`, `actions`, opening Props, `initialFocus`, `finalFocus`, `className` | `Dialog` parts                                      | missing title, body or close text, no way to open, competing name sources    | blank title (dev warning), meaning of body and `actions`, trigger name               |
| Confirmation         | `ConfirmDialog` | `title`, `description`, `cancelLabel`, `confirmLabel`, `onConfirm`, `confirmErrorMessage`, `trigger` or `open` + `onOpenChange` | `children`, `aria-label`, `aria-labelledby`, `aria-describedby`, `open` without `onOpenChange`                                        | AlertDialog Title, Description, `role="alert"` error area, Cancel (initial focus) and confirm | the required Props plus `pendingLabel`, `variant`, opening Props                                                      | `AlertDialog` parts                                 | missing text, handler or failure message, no way to open                     | blank title (dev warning), wording, focus when confirming removes the trigger        |

Each forbidden attribute is an optional `never` member, so it is rejected when
written directly, through an object spread and through a wrapper that takes the
exported Props type. `render` (IconButton, LinkButton) and the elements passed
to `trigger`, `actions` and `children` are accepted; type guarantees stop at
those elements. Strings required as names are `string`, not `ReactNode`; use the
composed parts for external labels or rich JSX.

## IconButton decision

- Compared options: (a) tighten `Button` further; (b) add `IconButton`. `Button isIconOnly` already requires `aria-label` or `aria-labelledby`, but it leaves the icon, the `aria-hidden` wrapper and the square sizing to the caller and accepts any `children`. A separate entry takes only the two facts that matter, so there is nothing to forget or duplicate.
- Chosen: add `IconButton` and keep `Button isIconOnly` unchanged. This is additive, so no existing public API is removed or made stricter and there is no compatibility break. Removing or narrowing `Button isIconOnly` belongs to the v2 decisions (#179, #203, #180, #183, #184) and is not done here.
- Bypasses considered: `children` (rejected by `children?: never`), `aria-label`/`aria-labelledby` (rejected by optional `never` members, which also reject spreads), wrappers (`IconButtonProps` carries the same constraints), and `render` (accepted; the element supplied must stay a button or link that keeps the name — type-level guarantees stop at `render`).
- Remaining dynamic checks: a blank `label` is only a development warning; label wording, translation, contrast and zoom stay with the consumer and manual checks.

## LinkButton decision

- Compared options: (a) let `Button` take `href` and switch to an anchor (a polymorphic Button); (b) keep `Button` a button and add a separate `LinkButton`. Option (a) puts link-only and button-only Props on one type, so `href` together with `disabled`, `type` or `form*` stays expressible and a missing `href` silently yields a `button`. A separate entry makes the element choice a type-level fact.
- Chosen: add `LinkButton` and keep `Button` unchanged. This is additive, so there is no compatibility break. `Button variant="link"` stays a text-styled `button` for actions.
- Props: `href: string` and `children: ReactNode` are required; children are the visible text and the accessible name (`aria-label` is not rejected, matching `Button`, but visible text is the documented name; development builds warn when `aria-label` or `aria-labelledby` does not contain the visible text, WCAG 2.5.3). `variant` and `size` reuse the Button values and CSS classes. All other native anchor attributes are accepted, including `target`, `rel`, `download` and `onClick`. `onClick` stays allowed for analytics and client-side routing hooks; `href` still decides the destination, so the control remains a real link without JavaScript.
- Rejected by type (optional `never` members, so spreads and `LinkButtonProps` wrappers are rejected too): `type` (the anchor MIME `type` hint is dropped deliberately because it reads as a button type), `disabled`, `aria-disabled`, `form`, `formAction`, `formEncType`, `formMethod`, `formNoValidate`, `formTarget`, `name`, `value` and `role`. A link has no disabled state: an `aria-disabled` link stays focusable and still navigates, so the guidance is to render text or a disabled `Button` when there is no destination.
- New windows: with `target="_blank"` the component adds `noopener` to `rel` (unless a `noopener` token is already present, compared case-insensitively) and keeps the consumer's other tokens. It does not add `noreferrer`, because dropping the Referer header is an application decision. Announcing the new tab in the visible text stays with the consumer.
- `render` is accepted for router links (Base UI `useRender`, as in `Item.Link` and `Breadcrumb.Link`); the supplied element must still render an `a` that receives `href` and the other Props. Type-level guarantees stop at `render`.
- Remaining dynamic checks: missing visible text (for example an icon only) is a development warning; link text quality, translation, contrast, zoom and screen-reader output stay with the consumer and manual rule `link-button.manual-rendering`.

## TextField decision

- Compared options: (a) make `Field` + `Input` stricter; (b) add `TextField`. A composition of parts cannot require that `Field.Label` exists or that help and error text are linked, and tightening the existing parts would break valid custom layouts. A single entry that takes the label, help and error as Props builds that structure itself.
- Chosen: add `TextField` and keep `Field`, `Input` and `Textarea` unchanged. This is additive, so there is no compatibility break. `TextField` renders our `Field.Root`/`Field.Label`/`Field.Description`/`Field.Error` and the Base UI Input with the existing `ui-input` classes, so Base UI generates the IDs, `for`, `aria-labelledby` and `aria-describedby`, and keeps its validation, disabled and form behavior.
- Props: `label` is a required `string` (visible label and name). `description` is `ReactNode` (help may contain formatting or a link). `errorMessage` is a `string`, so "is there an error" has one meaning: a non-blank string sets Base UI `invalid` and renders `Field.Error match`; an omitted, empty or blank string leaves the field to Base UI's own validation, which still shows the browser message for `required` after submit. `value` and `defaultValue` are typed `string` and mutually exclusive (a discriminated union; `value` with `readOnly` or with `onChange` instead of `onValueChange` stays valid, so a change handler is not required by type). `type` is limited to `text | email | password | search | tel | url`, the types that render a single-line text box. `size` reuses `Input` sizes. `ref` targets the input; `className`, `style` and Lism Props target the field container. A consumer `id` is accepted and the label follows it (useful for error-summary links).
- Rejected by type (also through spreads and `TextFieldProps` wrappers): missing `label`, a non-string `label`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-errormessage`, `aria-invalid`, `children`, `render`, other `type` values, and `value` with `defaultValue`. `render` is rejected (unlike `IconButton`) because replacing the input would drop the generated relationships.
- Multi-line text is the separate `TextareaField` (see below). Numbers, dates, choices, OTP and input groups stay with `Field` and their own controls.
- Remaining dynamic checks: a blank `label` is only a development warning; a blank `errorMessage` is treated as no error. Required wording ("required" in label or description), error wording, translation, `autoComplete`, zoom and screen-reader output stay with the consumer and manual rule `text-field.manual-output`. In server-rendered HTML the label is already associated, while Base UI adds `aria-describedby` for the description and error after hydration.


## TextareaField decision

- Decided with the maintainer (multi-line text for TextField): (a) keep `Field` + `Textarea` only; (b) add `TextareaField`; (c) add a `multiline` option to `TextField`. Chosen: (b). A `multiline` switch would mix the single-line `type` with the multi-line `rows` in one type, and the project already prefers separate entries over polymorphic ones (see the LinkButton decision).
- `TextareaField` takes the same `label`, `description`, `errorMessage`, value and state Props as `TextField`, plus `rows` (default 3) and `maxLength`, and rejects the same attributes by type (also through spreads and `TextareaFieldProps` wrappers): missing or non-string `label`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-errormessage`, `aria-invalid`, `children`, `render`, and `value` with `defaultValue`. It renders our `Field.Root`/`Field.Label`/`Field.Description`/`Field.Error` and Base UI `Field.Control` as a native textarea with the existing `ui-textarea` classes, so Base UI generates the IDs and keeps validation, disabled and form behavior. Additive, no compatibility break.
- Types cannot check that a `maxLength` limit is stated in visible text; the documentation and manifest ask for it.
## ConfirmDialog decision

- Compared options: (a) make `AlertDialog` parts stricter; (b) add a purpose-built entry. A JSX part such as `AlertDialog.Title` cannot be required by types inside free composition, so tightening the parts would not guarantee a title and would break existing code. `ConfirmDialog` takes the facts as Props and builds the structure itself.
- Chosen: add `ConfirmDialog` on top of `AlertDialog`; `Dialog` and `AlertDialog` are unchanged (additive, no compatibility break). The general title-required entry is `TitledDialog` (see below).
- API decisions:
  - Opening: an uncontrolled `trigger` element (the common case), or controlled `open` + `onOpenChange` (the trigger is then optional). The union lists the trigger form last so a missing Prop is reported against it ("Property 'title' is missing") rather than as missing `open`/`onOpenChange`.
  - `cancelLabel` is a required string, like every other label: the library has no built-in UI text, so a default would be an untranslated English word in a Japanese UI.
  - `onConfirm` may return a Promise. While it is pending the confirm button keeps focus with `aria-disabled` (Base UI `focusableWhenDisabled`, so focus is not lost as with native `disabled`), a second call is blocked, and Cancel/Escape do not close. It closes only on resolve. On rejection (or a synchronous throw) the dialog stays open and shows `confirmErrorMessage` in a persistent `role="alert"` element; `confirmErrorMessage` is required (string or a function of the thrown value) so a failure is never silent. Optional `pendingLabel` changes the confirm text while pending.
  - `variant` is `solid | destructive` for the confirm button; the other Button variants do not fit a confirming action.
  - No Lism styling Props: the entry renders a portalled popup whose layout it owns; `className` reaches the popup. Use the AlertDialog parts for custom layouts.
- Bypasses considered: `children` and `aria-label`/`aria-labelledby`/`aria-describedby` (rejected by optional `never` members, also through spreads), wrappers (`ConfirmDialogProps` carries the same constraints), `trigger` (any element is accepted; types cannot check that it is a named button — use `Button` with visible text).
- Remaining dynamic checks: blank strings (a blank `title` is a development warning through the AlertDialog popup diagnostic), wording, translation, focus destination when confirming removes the trigger, and screen-reader output of the dialog and error (manual rule `confirm-dialog.platform-manual`).

## ActionButton decision

- Decided with the maintainer (2026-12-19, option "both"). Compared options: (a) make `Button` require text children; (b) add a text-required entry; (c) keep `Button` only and document that visible text is the name. Option (a) breaks every valid `Button` with rich children and belongs to the v2 decisions (#179, #203, #180, #183, #184). Option (c) leaves a decorative icon inside `children` able to pollute or replace the name. Chosen: (b) `ActionButton`; `Button` is unchanged, so there is no compatibility break.
- Props: `label: string` is required and rendered as text, so it is both the visible text and the name (no redundant `aria-label`). `startIcon` and `endIcon` are wrapped in `aria-hidden` spans and render nothing when omitted. `variant`, `size` and the CSS are Button's; `.ui-action-button` adds the gap between icon and text. All Base UI button Props stay, including `type`, `disabled`, `focusableWhenDisabled` and `aria-describedby` (for a disabled reason).
- Rejected by type (optional `never` members, also through spreads and `ActionButtonProps` wrappers): missing or non-string `label`, `children`, `aria-label`, `aria-labelledby`, `isIconOnly`, `isSquare`. `render` is not rejected (inherited from Base UI); the supplied element must stay a button that keeps the text.
- Remaining dynamic checks: a blank `label` is a development warning; wording, translation, wrapping of long labels, contrast and zoom stay with the consumer and manual rule `action-button.manual-rendering`.

## TitledDialog decision

- Decided with the maintainer (2026-12-19, option "both"). Compared options: (a) make the `Dialog` parts stricter; (b) add a general purpose-built entry; (c) keep only `ConfirmDialog`. A JSX part cannot be required by types inside free composition, and tightening the parts would break valid layouts; (c) leaves non-confirmation dialogs (forms, details, settings) without a title guarantee. Chosen: (b) `TitledDialog` on top of `Dialog`; the parts are unchanged.
- Props: `title: string` (Dialog Title and name), `children: ReactNode` (body), `closeLabel: string` (a visible `Dialog.Close` rendered as an outline Button; the library ships no built-in UI text) are required. `description` is optional `ReactNode` (rendered as Dialog Description only when given, so `aria-describedby` is not left dangling). `actions` are placed after the close button, matching the Cancel-then-confirm order of `ConfirmDialog`. Opening uses the same union as `ConfirmDialog`: uncontrolled `trigger` (+ `defaultOpen`) or controlled `open` + `onOpenChange` (trigger optional). `initialFocus` and `finalFocus` pass through to the popup; `className` reaches the popup.
- Rejected by type (also through spreads and `TitledDialogProps` wrappers): missing `title`, `children` or `closeLabel`, a non-string `title`, no trigger without controlled `open`, `open` without `onOpenChange`, `open` with `defaultOpen`, `aria-label`, `aria-labelledby`, `aria-describedby`, `role`.
- Bypasses considered: the elements passed to `trigger`, `actions` and `children` are accepted as any element; types cannot check that the trigger is a named button or what the body means. A second close button in the body is guidance, not a type error.
- Remaining dynamic checks: a blank `title` is a development warning through the `Dialog.Popup` diagnostic; screen-reader output, reading order, zoom and high-contrast modes stay with manual rule `titled-dialog.platform-manual`.

## Verification of the type contract

`scripts/verify-react-package.mjs` installs the packed tarball into an
independent strict consumer (TypeScript 5.9.3 with React 18.3.1 / types 18.3.31
and React 19.3.1 / types 19.3.0), without source aliases. Positive fixtures
cover direct use, spread props, controlled `disabled` and a wrapper, and for
`LinkButton` spread Props, `target`/`rel`/`download`/`onClick`, a router
`render` function and a wrapper, and for `TextField` controlled and uncontrolled values, `ref`, `id` and a wrapper. The
negative `IconButton`, `LinkButton` and `TextField` fixtures are compiled separately and each one is matched
to the expected compiler diagnostic code and message on its own line, so a case
cannot pass by failing for another reason. A known-invalid control weakens the
shipped declaration (`label` made optional for `IconButton` and `TextField`,
`aria-describedby` accepted for `TextField`, and for `LinkButton` `href` made
optional and `disabled` accepted) and requires the negative checks to
fail. Server rendering checks that the `TextField` label points at the input and that
`LinkButton` emits an `a` with `href`, Button classes and
`rel="noreferrer noopener"` for `_blank`. Existing fixtures still use `@ts-expect-error`. The `ConfirmDialog` negative fixtures (missing `title`, `description`,
`confirmLabel`, `onConfirm`, no trigger without controlled `open`, `children`,
`aria-label`, `aria-labelledby`, and a spread without `title`) use the same
diagnostic matching, and a further known-invalid control makes `title` optional.

`ActionButton` and `TitledDialog` follow the same pattern. Their negative
fixtures cover missing and non-string names, missing `closeLabel`/body, no way
to open, `open` without `onOpenChange`, each rejected attribute, a spread and a
wrapper; their known-invalid controls make `label`, `title` or `closeLabel`
optional or accept `aria-label`. Further negative fixtures close earlier gaps:
`ConfirmDialog` without `cancelLabel` or `confirmErrorMessage`, controlled `open`
without `onOpenChange`, `aria-describedby`, and an `IconButton` wrapper with
`aria-label`. Server rendering checks that `ActionButton` renders its label as
text with two `aria-hidden` icon wrappers and no `aria-label`.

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

For `LinkButton`, unit tests check the link role,
`href`, name and classes in every variant and size, the absence of button
attributes, ref and `onClick`, the `rel` merge, a router `render`, and axe; the
browser rules `link-button.target-size`, `link-button.focus-visible` and
`link-button.forced-colors-focus` measure every variant and size with
known-broken styles as controls. Contrast, real zoom, OS forced colors and
screen-reader output for `LinkButton` are **unverified** (manual rule
`link-button.manual-rendering`).

For `ConfirmDialog`, jsdom checks cover the alertdialog name/description and
axe, initial focus on Cancel, Cancel/Escape never confirming and returning
focus, and the pending guard, failure message and retry. Real-browser rules
`confirm-dialog.initial-focus-containment` and
`confirm-dialog.dismissal-focus-return` run real Tab/Enter/Escape against the
browser fixture, with a known-invalid control that turns Escape into a
confirmation. Screen-reader output, real zoom and high-contrast modes are
**unverified** (manual rule `confirm-dialog.platform-manual`).

For `ActionButton`, unit tests check the name and classes in every variant and
size, the hidden icons, click/disabled/focusableWhenDisabled/type/ref and axe;
the browser fixture renders every variant and size for the rendered axe
baseline and the public-configuration check, and the real-browser rule
`action-button.browser-keyboard` checks that Tab skips a disabled ActionButton
and that Enter and Space each activate an enabled one once. For `TitledDialog`, unit tests
check the dialog name and description, the action order, close and Escape with
focus return, controlled `open` with `initialFocus`/`finalFocus`, and axe; the
real-browser rule `titled-dialog.browser-keyboard` runs real Enter, Space, Tab,
Shift+Tab and Escape. Contrast, zoom, forced colors and screen-reader output
for both stay **unverified** (`action-button.manual-rendering`,
`titled-dialog.platform-manual`).

## Out of scope so far

Breaking changes to existing public APIs (requiring text in `Button`, removing
`Button isIconOnly`, stricter `Dialog`/`AlertDialog` parts) stay with #179, #203,
#180, #183 and #184. The `confirm-before-delete` recipe now uses
`ConfirmDialog`; recipes for `ActionButton` and `TitledDialog` are listed as
pending in `packages/docs/scripts/recipes.mjs`.
