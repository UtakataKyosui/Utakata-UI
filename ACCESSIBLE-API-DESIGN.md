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

| Use                  | Candidate                                                              | Required information                                                                                                                | Forbidden combinations                                                                                                                           | Generated structure                                                                                   | Existing API                                                   | Status                                                                |
| -------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------- |
| Action with text     | `Button` (existing)                                                    | Visible text as children                                                                                                            | none enforced beyond Base UI                                                                                                                     | none                                                                                                  | Unchanged; visible text is a valid name                        | Existing                                                              |
| Icon-only action     | `IconButton`                                                           | `icon`, string `label`                                                                                                              | `children`, `aria-label`, `aria-labelledby` (also through spreads)                                                                               | `aria-label` from `label`; `aria-hidden` icon wrapper; square target                                  | Complements `Button iconOnly` (name from an existing element)  | **Adopted in this change**                                            |
| Action vs navigation | Link API with `href`                                                   | `href` for links                                                                                                                    | Mixing button-only and link-only Props                                                                                                           | none                                                                                                  | Navigation uses native links; `Button` stays a `button`        | Not started                                                           |
| Labeled input        | `TextField`                                                            | `label`; optional description, error, required, controlled state                                                                    | Missing label, invalid state combinations                                                                                                        | Input, label, description and error IDs and associations                                              | `Field` + `Input` remain the flexible composition              | Not started                                                           |
| Named dialog         | `ConfirmDialog` (confirm variant); general title-required Dialog entry | `title`, `description`, `cancelLabel`, `confirmLabel`, `onConfirm`, `errorMessage`; `trigger` or controlled `open` + `onOpenChange` | Missing title/description/labels/handler, no way to open, `children`, `aria-label`, `aria-labelledby`, `aria-describedby` (also through spreads) | AlertDialog Title, Description, `role="alert"` error area, Cancel (initial focus) and confirm actions | `Dialog` / `AlertDialog` parts remain the flexible composition | **Confirm variant adopted in this change**; general entry not started |

## IconButton decision

- Compared options: (a) tighten `Button` further; (b) add `IconButton`. `Button iconOnly` already requires `aria-label` or `aria-labelledby`, but it leaves the icon, the `aria-hidden` wrapper and the square sizing to the caller and accepts any `children`. A separate entry takes only the two facts that matter, so there is nothing to forget or duplicate.
- Chosen: add `IconButton` and keep `Button iconOnly` unchanged. This is additive, so no existing public API is removed or made stricter and there is no compatibility break. Removing or narrowing `Button iconOnly` belongs to the v2 decisions (#179, #203, #180, #183, #184) and is not done here.
- Bypasses considered: `children` (rejected by `children?: never`), `aria-label`/`aria-labelledby` (rejected by optional `never` members, which also reject spreads), wrappers (`IconButtonProps` carries the same constraints), and `render` (accepted; the element supplied must stay a button or link that keeps the name — type-level guarantees stop at `render`).
- Remaining dynamic checks: a blank `label` is only a development warning; label wording, translation, contrast and zoom stay with the consumer and manual checks.

## ConfirmDialog decision

- Compared options: (a) make `AlertDialog` parts stricter; (b) add a purpose-built entry. A JSX part such as `AlertDialog.Title` cannot be required by types inside free composition, so tightening the parts would not guarantee a title and would break existing code. `ConfirmDialog` takes the facts as Props and builds the structure itself.
- Chosen: add `ConfirmDialog` on top of `AlertDialog`; `Dialog` and `AlertDialog` are unchanged (additive, no compatibility break). A general title-required entry for non-confirmation dialogs is a follow-up.
- API decisions:
  - Opening: an uncontrolled `trigger` element (the common case), or controlled `open` + `onOpenChange` (the trigger is then optional). The union lists the trigger form last so a missing Prop is reported against it ("Property 'title' is missing") rather than as missing `open`/`onOpenChange`.
  - `cancelLabel` is a required string, like every other label: the library has no built-in UI text, so a default would be an untranslated English word in a Japanese UI.
  - `onConfirm` may return a Promise. While it is pending the confirm button keeps focus with `aria-disabled` (Base UI `focusableWhenDisabled`, so focus is not lost as with native `disabled`), a second call is blocked, and Cancel/Escape do not close. It closes only on resolve. On rejection (or a synchronous throw) the dialog stays open and shows `errorMessage` in a persistent `role="alert"` element; `errorMessage` is required (string or a function of the thrown value) so a failure is never silent. Optional `pendingLabel` changes the confirm text while pending.
  - `variant` is `solid | destructive` for the confirm button; the other Button variants do not fit a confirming action.
  - No Lism styling Props: the entry renders a portalled popup whose layout it owns; `className` reaches the popup. Use the AlertDialog parts for custom layouts.
- Bypasses considered: `children` and `aria-label`/`aria-labelledby`/`aria-describedby` (rejected by optional `never` members, also through spreads), wrappers (`ConfirmDialogProps` carries the same constraints), `trigger` (any element is accepted; types cannot check that it is a named button — use `Button` with visible text).
- Remaining dynamic checks: blank strings (a blank `title` is a development warning through the AlertDialog popup diagnostic), wording, translation, focus destination when confirming removes the trigger, and screen-reader output of the dialog and error (manual rule `confirm-dialog.platform-manual`).

## Verification of the type contract

`scripts/verify-react-package.mjs` installs the packed tarball into an
independent strict consumer (TypeScript 5.9.3 with React 18.3.1 / types 18.3.31
and React 19.3.1 / types 19.3.0), without source aliases. Positive fixtures
cover direct use, spread props, controlled `disabled` and a wrapper. The
negative `IconButton` fixtures are compiled separately and each one is matched
to the expected compiler diagnostic code and message on its own line, so a case
cannot pass by failing for another reason. A known-invalid control weakens the
shipped declaration (`label` made optional) and requires the negative checks to
fail. The `ConfirmDialog` negative fixtures (missing `title`, `description`,
`confirmLabel`, `onConfirm`, no trigger without controlled `open`, `children`,
`aria-label`, `aria-labelledby`, and a spread without `title`) use the same
diagnostic matching, and a second known-invalid control makes `title` optional.
Existing fixtures still use `@ts-expect-error`.

Library CI also checks the DOM that the types promise: the computed accessible
name in every variant and size, the `aria-hidden` icon, click/disabled/type/ref
behavior, and axe. Real-browser contrast/target-size/forced-colors/zoom review
and screen-reader output for `IconButton` are **unverified** (manual rule
`icon-button.rendering`).

For `ConfirmDialog`, jsdom checks cover the alertdialog name/description and
axe, initial focus on Cancel, Cancel/Escape never confirming and returning
focus, and the pending guard, failure message and retry. Real-browser rules
`confirm-dialog.initial-focus-containment` and
`confirm-dialog.dismissal-focus-return` run real Tab/Enter/Escape against the
browser fixture, with a known-invalid control that turns Escape into a
confirmation. Screen-reader output, real zoom and high-contrast modes are
**unverified** (manual rule `confirm-dialog.platform-manual`).

## Out of scope for this change

`TextField`, the general title-required Dialog entry, the link/action split,
and the `#173` recipe, `#176` skill and `#177` JSDoc updates beyond what these
components need. The existing confirm-before-delete recipe still uses the
AlertDialog parts.
