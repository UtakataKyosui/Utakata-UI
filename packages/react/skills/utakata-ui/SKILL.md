---

name: utakata-ui
description: Build accessible React interfaces using the verified Utakata-UI components, manifest, and composition rules.
metadata: { version: "2.0.0" }
---

# Utakata-UI implementation guide

This copy ships with `@utakata-ui/react` 2.0.0 and applies to 2.x. When asked which copy you read, answer with that version. This Skill gives the decision procedure; the installed package and the published docs hold the version-specific API. If the installed major version is not 2, do not rely on the notes below without checking the installed types and manifest. The Skill is distributed only inside the npm package, at `node_modules/@utakata-ui/react/skills/utakata-ui/`. If the version above differs from the installed package version, you are reading a stale copy: say so and read the bundled one. Applications that contain only copied source, without the npm package, are out of scope.

## Decide what to read first

1. Find out how the application uses Utakata-UI. In the application directory, run the bundled CLI: `pnpm exec utakata-ui info --json`, or `npm exec --no -- utakata-ui info --json` (Node.js 22 or later). Read the JSON even when the exit code is 1. If `mode` is `none`, neither the package nor copied source is installed. Follow `references.order`: `npm` means the paths in `references.npm`, `source` the files in `references.source`, `per-import` the one of those two that each import points to, and `public` step 3. Without `references.npm.manifest`, read `references.npm.types`; `dist/USAGE.md` is under `npm.packageRoot`. Compare the version above with `npm.resolvedVersion`. When the reference an import needs is `null`, follow `diagnostics[].nextAction` and report its API as unverified; do not derive it from `npm.declarations` or the public docs. When `status` is not `complete`, say what could not be inspected. The JSON contains absolute local paths: remove them before publishing it, for example in an issue or pull request. If `info` is unavailable, read the app's `package.json`, lockfile, `utakata.json` (copied source) and actual imports. Do not install the npm package next to copied source just to investigate. When an application uses both, decide for each import in the screen you are changing: a package import follows the npm rules in step 2, a local import follows the copied-source rules.
2. npm package: read the installed `@utakata-ui/react/manifest` and the type declarations (`node_modules/@utakata-ui/react/dist/index.d.ts`), including the JSDoc on the components and Props you use. Take variants, sizes, other allowed values and defaults from there; this Skill does not list them. For composition, examples and accessibility responsibilities, read the `## <Component>` section of `node_modules/@utakata-ui/react/dist/USAGE.md` for each component you use; the file is long, so search for the heading instead of reading all of it. Copied source: read the local files under the directory named in `utakata.json`; if their origin version or local changes are unknown, say so.
3. Use the published docs and MCP as supplementary references. For the official site and its MCP, read [the documentation build version](https://utakata-ui.dev/version.json). Confirm that `name` is `@utakata-ui/react` and compare `version` with the resolved installed package version. For a different docs or MCP deployment, use the version published by that same deployment. If either version is unavailable or the copied source has unknown provenance, report the match as unknown. If versions differ or the match is unknown, verify any example against the local types, manifest or copied source before using it. Use `get_page` for `/en/components/<slug>` (Japanese: `/components/<slug>`) and `search_docs` to find a component. If the docs or MCP cannot be reached, continue with local references.
4. Do not invent props, exports or components. Use only what the installed package exports or the copied source defines. Do not add redundant ARIA attributes or a second state/focus system.
5. Run the application's own type-check, build and test scripts (look them up in its `package.json`; do not assume the library's own development scripts exist there). Report real-browser, screen reader and theme checks you did not perform as unverified.

## Move from v1 to v2

Version 2.0 renames Props without aliases and changes some control sizes. TypeScript reports the old names, but JavaScript and untyped spreads do not, so search for them. Follow [the migration guide](https://utakata-ui.dev/en/migration-v2) and update only when the user asks for it.

## Set up and style

- Import components from `@utakata-ui/react`. `@utakata-ui/react/components` and `@utakata-ui/react/hooks` export the same declarations, except that `useAccessibilityRef` is only in `/hooks`; follow the style the application already uses and never deep-import other `dist/` files.
- Import `@utakata-ui/react/styles.css` once; it includes Lism CSS. Add `lism-css` as a direct dependency when importing its primitives directly.
- Run `utakata-ui init` or `add` only when the user explicitly asks to copy component source for modification.
- Lay out with the exported Lism primitives before writing custom wrappers. Components and parts that render DOM also accept Lism styling Props and responsive values such as `w={{ base: '100%', md: 'auto' }}`; component Props and accessibility constraints take precedence. Use `ref`, not Lism's `forwardedRef`.
- Responsive Lism values use container queries: place the layout inside `Box isContainer`. The standard CSS enables sm, md and lg at 480, 800 and 1120px; xl needs custom Lism CSS.
- There is no `AspectRatio` component. Use `<Frame ar="16/9" w="100%">` around a direct `img`, `video` or `iframe`; it crops the media, so do not crop essential information.
- Customize with CSS custom properties and classes, not runtime CSS generation. Check contrast, focus, target size and reflow again after customizing.

## Choose a component

Pick here, then read the component's JSDoc and `USAGE.md` section before writing code. Prefer the entry whose Props require the accessible text; drop to the parts when its layout does not fit.

**Actions and links**

- An action with text: `Button`. Text plus decorative icons: `ActionButton`. Icon only: `IconButton`.
- Going to another page or location: `LinkButton` or a plain link, never a `Button`.
- Joining related buttons: `ButtonGroup`. A persistent pressed option: `Toggle`; a set of them: `ToggleGroup`.
- A menu of actions: `DropdownMenu`. A bar of several menus, or submenus: `Menubar`. Right click or long press: `ContextMenu`, always with a visible alternative. Searchable commands: `Command`.

**Forms**

- A labeled text box: `TextField`, or `TextareaField` for several lines. Custom label markup or other controls: `Field` with `Input` or `Textarea`. Addons beside the control: `InputGroup`. One-time code: `InputOTP`.
- One choice from a list: `NativeSelect` for the platform picker, `Select` for a styled list, `Combobox` with search, `RadioGroup` when all options should stay visible.
- `Checkbox` for a choice confirmed by submitting; `Switch` for a setting that applies immediately. A number in a range: `Slider`.
- One date in a form: `DatePicker`. A visible month grid or a date range: `Calendar`.

**Overlays**

- A confirmation: `ConfirmDialog`, or the `AlertDialog` parts for another layout. A general modal: `TitledDialog`, or the `Dialog` parts.
- A modal panel at a viewport edge: `Sheet`; also dismissible by swipe: `Drawer`.
- Small non-modal interactive content: `Popover`. A plain-text supplement: `Tooltip`. A link preview: `HoverCard`. Never put essential information only in the last two.

**Navigation and disclosure**

- Site links with panels: `NavigationMenu`. Collapsible app navigation: `Sidebar`. Current location: `Breadcrumb`. Pages of results: `Pagination`.
- Switching views in place: `Tabs`. One show/hide region: `Collapsible`; several with headings: `Accordion`.

**Status and content**

- The result of an action: `Alert.Feedback`, mounted before the action. A static message: the `Alert` parts. A temporary message: `Toast`, never as the only place for an important action. Choosing what each async state shows: `matchRequest`.
- Loading with a known layout: `Skeleton`; without one: `Spinner`; a measurable amount: `Progress`. Nothing to show: `Empty`.
- Tabular data: `Table`. Rows with a title and actions: `Item`. Grouped content: `Card`. Plotted data with a table alternative: `Chart`, with your own renderer; style series with `getChartSeries` for SVG or `readChartTheme` for canvas. One slide at a time: `Carousel`. Resizable panes: `Resizable`. Other overflowing content: `ScrollArea`.
- A status word: `Badge`. A person: `Avatar`. A key: `Kbd`. A divider: `Separator`.

**Hooks** (`@utakata-ui/react/hooks`; read their `USAGE.md` sections)

- Showing a toast: `useToastManager`, inside `Toast.Provider`. A sidebar control beyond `Sidebar.Trigger`: `useSidebar`, inside `Sidebar.Provider`.
- Your own control, only when no component fits: `useAccessibilityRef` warns in development about a missing name. It adds no role, label or keyboard behavior.

## What stays with you

- Types require many names but cannot judge them. Write labels, error text and link text that state the action, the fix or the destination, in the page's language; translate built-in default labels.
- Name inputs with a visible label, never a placeholder. Do not convey a state by color alone.
- Choose heading levels (`Card.Title`, `Empty.Title`, `Accordion.Header`) from the page outline. You own the single `h1`, landmarks and skip link.
- Leave open state, focus movement and key handling to the components; add no second system or key handlers.
- For right-to-left content set `dir` and `lang`, use logical CSS, and wrap composite controls in the exported `DirectionProvider`.
- Confirm irreversible actions. Validate on the server.
- Resolve development warnings, but do not treat their absence as proof of accessibility.

## Verification

Prefer native HTML semantics. Check keyboard operation, visible focus, labels, descriptions, reduced-motion behavior, and dark theme contrast. Run the type-check, lint and test scripts that the application defines; automated axe checks supplement rather than replace manual accessibility review.
