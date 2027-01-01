# Public API JSDoc guide

Applies to every public export of `@utakata-ui/react` that Utakata-UI declares
itself: components, parts of compound components, public types, functions and
own Props. Re-exports of Lism CSS or Base UI declarations are documented
upstream; describe only what Utakata-UI adds or changes.

## Rules

- Put a `/** ... */` comment on the declaration in source. Add or update it in
  the same PR that adds or changes the API.
- State what the type system cannot: meaning, behavior when omitted, controlled
  vs uncontrolled use, combinations that are required or forbidden, what the
  consumer must provide (names, labels, descriptions, error text, focus and
  async handling), and what the library already handles. Do not repeat the type.
- Use TSDoc-compatible tags: a one-sentence summary, `@remarks` for conditions
  and accessibility responsibilities, `@defaultValue` for defaults, `@example`
  for a minimal valid usage in a `tsx` fenced block, and `@deprecated` (with the
  migration target) only for genuinely deprecated APIs. Use `@see` for related
  parts. Comments are written in English, like the manifest.
- A comment that is empty or only repeats the symbol name counts as missing.
- Do not invent defaults, constraints or accessibility guarantees. A statement
  must come from the implementation, public types, manifest, quality rules,
  existing examples or tests. Where those disagree, resolve the contract
  first (do not pick one silently) and report the mismatch in the PR.
- Visible text is a valid accessible name; do not require redundant ARIA.
- Documentation does not enforce anything. Mandatory conditions that types can
  express belong in the public Props; comments only explain them.

## Where each fact lives

| Fact                                                            | Source of truth                   |
| --------------------------------------------------------------- | --------------------------------- |
| Names, types, public surface                                    | TypeScript declarations           |
| Meaning, conditions, notes per API                              | the reviewed JSDoc in source      |
| Defaults, composition, accessibility, examples used by the site | `metadata/` manifest (kept as is) |

The manifest and the comments are not synchronized automatically. When a
comment repeats a manifest fact (for example a default), a test compares them;
Button's `size` and `variant` defaults are checked this way.

Use the inventory's source file, summary, and tags to review which parts of
the contract apply to each export:

| Information                    | Where to check                                                  | When it applies                                                                                          |
| ------------------------------ | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Meaning and defaults           | Declaration and own Props; manifest for shared defaults         | Explain omitted behavior for optional Props. Required Props have no default.                             |
| Usage and combinations         | Public Props and declaration remarks; manifest composition      | Record required parts, controlled and uncontrolled usage, and incompatible Props where applicable.       |
| Accessibility responsibilities | Declaration remarks, Props, and manifest accessibility guidance | State what the consumer supplies and what the component handles.                                         |
| Usage examples                 | Declaration `@example` and manifest examples                    | Demonstrate consumer-facing composition and constraints. Supporting types can point to their owning API. |

For example, `IconButton` requires `icon` and `label`, rejects competing name
Props, and supplies the native accessible name internally. `Dialog.Popup`
accepts a title or another name source that the consumer provides. The
runtime diagnostic checks that composition in development. The packed
examples use the same public Props as application code.

## Writing or updating comments with an agent

1. Run `node scripts/public-api-jsdoc.mjs` to list own exports without a summary
   (`--json` for details, including source files).
2. For each target read the implementation, public types, manifest entry,
   `metadata/quality.ts` rules, docs example and tests.
3. Draft the comment from those sources only. Do not overwrite a valid
   existing comment without a reason. Note anything unclear in the PR.
4. A person reviews the diff and the claims. AI output is not adopted as-is.
5. Remove the documented exports from `scripts/public-api-jsdoc-baseline.json`
   and run
   `pnpm exec vitest run packages/react/src/tests/public-api-jsdoc.test.tsx`.
   The test rejects both stale entries and additions compared with the PR base
   (the merge base with `origin/main` when running locally). Checkouts without
   that base use the initial exception list. Keep the initial list fixed.
6. After `pnpm build`, run `node scripts/verify-jsdoc-dist.mjs`. It packs the
   package, reads hover documentation from the packed declarations without
   source aliases, and type-checks `@example` blocks (plus a known-invalid control).

The inventory covers the package root, `/components` and `/hooks`; a declaration
re-exported from several entries is listed once.

The React build generates `dist/USAGE.md` from the manifest and
`metadata/hooks.ts`. In an installed
package, read `node_modules/@utakata-ui/react/dist/USAGE.md` alongside the
declarations reached through the package's public exports. Quality CI verifies
that the packed guide matches the manifest and that the declarations retain
the source summaries.

CI does not call an LLM to write or rewrite comments.

## Limits

Automated checks verify that a summary exists, is not just the name, survives in
the packed declarations, and that examples type-check. They do not verify that
the text is correct or sufficient, nor operation or accessibility of an example.
Dynamic strings, JSX composition and custom CSS remain outside type checking.
