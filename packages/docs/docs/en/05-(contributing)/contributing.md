---

title: Contributing
description: Repository layout, development environment, commands and pre-commit checks for Utakata-UI
---

This section is for people working on Utakata-UI itself or its documentation. To use Utakata-UI in an application, see [Installation](/en/getting-started).

Development, questions and proposals happen in the Issues, Discussions and Pull Requests of the [GitHub repository](https://github.com/UtakataKyosui/Utakata-UI).

## What we aim for [#goals]

**A framework where people and AI grow interfaces from a shared specification, with the necessary accessibility built in by default.**

Beyond the first implementation, we care that people can read, fix and keep growing the generated code. The following principles guide how we design the API, specifications and verification.

- **Grow specification, implementation and verification together:** Purpose, API, composition examples, required parts and accessibility requirements are available to both people and AI. A change updates the implementation, the public specification and the related tests together.
- **Standard usage includes the necessary care:** Keyboard operation, focus management and associating labels with descriptions are built into components. Missing parts or settings should be noticeable through the method that suits them best, such as types, development warnings or tests.
- **Let products develop their own character:** On a consistent foundation of spacing, type, color and size, design tokens and themes adjust the look. Operability and component semantics are kept after the adjustments.
- **Make the guaranteed scope clear:** The framework verifies component semantics, operation and state relationships. For what the application decides, such as label wording, page heading structure and contrast after theme changes, we document the requirements and how to check them.

We start by establishing the format of specification and verification with Button, Field and Dialog. For Dialog, for example, the specification and verification cover not only Props but also the conditions for giving it an accessible name and returning focus to the trigger when it closes. This format then extends to further components. Detecting missing composition through types or development warnings is added step by step.

## Design principles [#design]

- **Foundation:** Uses Lism CSS Box, Stack, Flex, Grid, Container, Text, Heading and CSS custom properties.
- **Behavior:** Focus, keyboard and ARIA behavior of interactive components is delegated to Base UI.
- **Composition:** Field and Dialog expose Base UI compound parts, preferring meaningful HTML and flexible composition.
- **AI Interface:** The manifest is the machine-readable public specification, available to the Agent Skill and to the `search_docs` and `get_page` tools of the Blume MCP, which searches and serves documentation generated from the manifest. `llms.txt` points to the entry points.
- **Quality:** Vitest, Testing Library and axe-core verify representative components. Automated checks do not replace manual accessibility checks.

Colors and sizes can be overridden with CSS custom properties, and no runtime CSS-in-JS is used. The manifest is the contract of the public API; when adding Props or composition, update it together with the implementation and tests.

## Repository layout [#packages]

`packages` is split into the following workspaces.

| Directory        | Package                      | Role                                                                 |
| ---------------- | ---------------------------- | -------------------------------------------------------------------- |
| `packages/docs`  | `@utakata-ui/docs` (private) | Public documentation site                                            |
| `packages/react` | `@utakata-ui/react`          | UI library and public manifest (the standard install method)         |
| `packages/cli`   | `@utakata-ui/cli`            | CLI for fetching source and checking color contracts (contrast etc.) |

The docs reference the UI library as a workspace dependency and serve documentation through Blume's HTTP MCP. The UI library does not depend on the docs.

The public specification lives in `componentManifest` and `packages/react/src/metadata/manifest.ts`. `packages/react/skills/utakata-ui/SKILL.md` is the implementation guide for AI agents. Development skills for this repository live in `skills/` (see [Developing with agents](/en/contributing-agents)).

## Development environment [#setup]

Development uses Node.js 24.x at 24.16.0 or later, or 26.3.0 or later, and pnpm 10.18.3. `engines.node` in the root `package.json` follows the requirements of the development dependencies, including Markuplint's optional Astro parser. It is a requirement of the repository's development tools.

```sh
pnpm install
pnpm test
pnpm build
pnpm typecheck
pnpm lint
pnpm check
```

`pnpm build` builds each package in dependency order. Use `pnpm --filter @utakata-ui/react build` for the UI library only and `pnpm build:docs` for the docs including MCP.

## Pre-commit checks [#pre-commit]

The repository uses the Vite+ commit hook. `prepare` in `pnpm install` sets up the hook, and a commit runs `pnpm check` once through `vp staged`. It runs lint, type checks, all tests (including a11y), the build and Fallow against the staged content, and stops the commit on failure. For partially staged files, `vp staged` stashes the unstaged parts and restores them after verification. Nothing is fixed automatically.

Fallow uses 3.38.1, the same as CI, and checks the diff against `origin/main`. Run `git fetch origin main` the first time and after main changes to update the comparison base. Check manually with `pnpm check`, check the hook state with `pnpm exec vp hooks status`, and set up an existing clone with `pnpm run prepare`. Do not commit the generated `.vite-hooks/_` or the `.fallow` cache.

## Changing components [#components]

Parts that render DOM accept Lism `p`, `g`, `w`, `fz`, `bgc` and `layout`. Use responsive values inside `Box isContainer`. `LismProps`, `LismStyleProps` and `WithLismProps` are also re-exported. Roots, Providers, Portals and Collections that only manage state are not styling targets, and the existing part Props and name type constraints take precedence.

When changing a public component, update `index.ts`, `manifest.ts`, the related quality rules, tests and documentation together. See [Quality checks](/en/contributing-quality) for the steps and checks.

## CI and releases [#ci-release]

The CI execution policy is in [.github/CI.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/CI.md), and the npm publishing steps for `@utakata-ui/react` and `@utakata-ui/cli` are in [.github/NPM-PUBLISHING.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/NPM-PUBLISHING.md). Publishing runs automatically when the `version` in the target `package.json` is raised and merged to main.

## Documents in the repository [#repository-docs]

Detailed policies and records are kept in the repository.

- [AGENTS.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/AGENTS.md): shared development guidelines
- [ACCESSIBILITY.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY.md): accessibility requirements
- [ACCESSIBILITY-VERIFICATION.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY-VERIFICATION.md): verification design
- [JSDOC-GUIDE.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/JSDOC-GUIDE.md): JSDoc for the public API
- [.github/CI.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/CI.md): CI execution policy and guarantees
- [.github/NPM-PUBLISHING.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/NPM-PUBLISHING.md): npm publishing setup
