---

title: Developing the docs site
description: Structure of the Blume docs site and UI preview, generated pages, translation dictionary and build
---

The documentation site uses [Blume](https://useblume.dev/docs/quickstart). Content and settings live in the Markdown under `packages/docs/docs` and in `blume.config.ts`.

## Pages and languages [#pages]

The default language is Japanese, and the English version lives under `packages/docs/docs/en/` with the same structure. When you change a hand-written page, update both languages.

Component pages under `docs/components/` and `docs/en/components/` (except `preview.mdx`) are generated from the UI library's public manifest by `scripts/generate-reference.mjs` at startup and build, so do not edit them directly. The Props tables and quality requirement cards on those pages are rendered statically with the Utakata UI components in `site/`.

The manifest is written in English because it is the public specification shared with MCP. Japanese text comes from the dictionary in `packages/docs/i18n/ja/`. Keys are the first 12 characters of the SHA-256 of the English source text. When manifest text changes, the generation script and `pnpm --filter @utakata-ui/docs test:reference` report missing translations and stale keys and fail. Update the dictionary with the reported keys and delete stale keys. Wrap code fragments in backticks.

Typography of the docs is set in `packages/docs/theme.css`. Following the [ICS MEDIA article](https://ics.media/entry/240411/), it wraps long URLs and applies strict Japanese line-breaking rules.

## UI preview [#preview]

Start the Blume app with `pnpm dev` and try components under development on the "UI preview" page. The examples in `packages/docs/examples/` are shown in Blume's Preview / Code tabs. English pages show the examples with the same names in `packages/docs/examples/en/`, so update both when you add or change an example. Blume always outputs example iframes with `lang="en"`, so after the build `scripts/set-example-lang.mjs` rewrites them to `ja` or `en` by path (`pnpm dev` does not rewrite them).

Preview-only CSS is loaded from `packages/docs/examples.css` and isolated inside the iframe by Blume's `examples.css` setting. Importing global CSS from an example's TSX leaks it into the docs themselves, so keep CSS imports in this dedicated file. Applications load `@utakata-ui/react/styles.css` as usual.

## Build and deployment [#build]

`pnpm dev` starts the development server. `pnpm build:docs` builds the UI library first and generates the server output for Vercel in `packages/docs/.vercel/output/`. The example language fix and the registry generation also run on its `static/` directory. The Vercel server build does not support `blume preview`, so use `pnpm dev` for local checks.

Vercel keeps `packages/docs` as the Root Directory, and the build command is defined in `vercel.json` in that directory. Blume's `vercel()` adapter generates the server and static assets in `.vercel/output/`. If the Output Directory is overridden on Vercel, remove the override.

`pnpm build:docs` also generates the catalog and per-component JSON used by the CLI in `packages/docs/.vercel/output/static/registry/v1/`. For using the registry, see [Copying and modifying source](/en/registry).

## Delivery for agents [#agents]

Each page is also served as `.md` / `.mdx`, along with `llms.txt`, and the site answers `Accept: text/markdown`. The Markdown conversion of custom components is defined in `site/markdown.ts`. The HTTP MCP that searches and serves the documentation is published at `/api/mcp`, and how to connect is described in [MCP](/en/mcp). The public URL is detected automatically from the Vercel environment and used by the Connect to MCP menu. No MCP-specific npm package or publishing workflow is needed.

The rate limit is set explicitly to `memory({ requests: 30, window: 600 })`. It applies to Blume's assistant, the API playground proxy and Mixedbread search, not to MCP or Markdown delivery. These paid routes are not currently used. On Vercel it is counted per instance, so if a strict limit across all instances becomes necessary, configure `upstash()` from `blume/ratelimit` or similar with environment variables for a shared store.
