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

| Use                  | Candidate                                    | Required information                                             | Forbidden combinations                                             | Generated structure                                                  | Existing API                                                   | Status                     |
| -------------------- | -------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------- |
| Action with text     | `Button` (existing)                          | Visible text as children                                         | none enforced beyond Base UI                                       | none                                                                 | Unchanged; visible text is a valid name                        | Existing                   |
| Icon-only action     | `IconButton`                                 | `icon`, string `label`                                           | `children`, `aria-label`, `aria-labelledby` (also through spreads) | `aria-label` from `label`; `aria-hidden` icon wrapper; square target | Complements `Button iconOnly` (name from an existing element)  | **Adopted in this change** |
| Action vs navigation | Link API with `href`                         | `href` for links                                                 | Mixing button-only and link-only Props                             | none                                                                 | Navigation uses native links; `Button` stays a `button`        | Not started                |
| Labeled input        | `TextField`                                  | `label`; optional description, error, required, controlled state | Missing label, invalid state combinations                          | Input, label, description and error IDs and associations             | `Field` + `Input` remain the flexible composition              | Not started                |
| Named dialog         | Title-required dialog entry; confirm variant | `title`; description, cancel and confirm for confirmations       | Missing title                                                      | `Dialog.Title`, description and actions                              | `Dialog` / `AlertDialog` parts remain the flexible composition | Not started                |

## IconButton decision

- Compared options: (a) tighten `Button` further; (b) add `IconButton`. `Button iconOnly` already requires `aria-label` or `aria-labelledby`, but it leaves the icon, the `aria-hidden` wrapper and the square sizing to the caller and accepts any `children`. A separate entry takes only the two facts that matter, so there is nothing to forget or duplicate.
- Chosen: add `IconButton` and keep `Button iconOnly` unchanged. This is additive, so no existing public API is removed or made stricter and there is no compatibility break. Removing or narrowing `Button iconOnly` belongs to the v2 decisions (#179, #203, #180, #183, #184) and is not done here.
- Bypasses considered: `children` (rejected by `children?: never`), `aria-label`/`aria-labelledby` (rejected by optional `never` members, which also reject spreads), wrappers (`IconButtonProps` carries the same constraints), and `render` (accepted; the element supplied must stay a button or link that keeps the name — type-level guarantees stop at `render`).
- Remaining dynamic checks: a blank `label` is only a development warning; label wording, translation, contrast and zoom stay with the consumer and manual checks.

## Verification of the type contract

`scripts/verify-react-package.mjs` installs the packed tarball into an
independent strict consumer (TypeScript 5.9.3 with React 18.3.1 / types 18.3.31
and React 19.3.1 / types 19.3.0), without source aliases. Positive fixtures
cover direct use, spread props, controlled `disabled` and a wrapper. The
negative `IconButton` fixtures are compiled separately and each one is matched
to the expected compiler diagnostic code and message on its own line, so a case
cannot pass by failing for another reason. A known-invalid control weakens the
shipped declaration (`label` made optional) and requires the negative checks to
fail. Existing fixtures still use `@ts-expect-error`.

Library CI also checks the DOM that the types promise: the computed accessible
name in every variant and size, the `aria-hidden` icon, click/disabled/type/ref
behavior, and axe. Real-browser contrast/target-size/forced-colors/zoom review
and screen-reader output for `IconButton` are **unverified** (manual rule
`icon-button.rendering`).

## Out of scope for this change

`TextField`, the dialog entries, the link/action split, and the `#173`
recipe, `#176` skill and `#177` JSDoc updates beyond what this component needs.
