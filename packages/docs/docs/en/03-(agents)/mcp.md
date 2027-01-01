---

title: MCP
description: Read documentation and component specifications over HTTP MCP
---

Utakata UI uses Blume's read-only Streamable HTTP MCP server hosted on the documentation site. Search and read Japanese and English component specifications, Props, composition guidance and accessibility requirements generated from the UI package's public manifest.

## Connect [#setup]

After deployment, use the **Connect to MCP** menu on any page to copy your client's configuration or the server URL. The endpoint is the public site's origin followed by `/api/mcp`. Your client must support HTTP MCP.

`/mcp` is the Japanese guide and `/en/mcp` is this guide; `/api/mcp` is the MCP endpoint. The site root and `/registry/v1/` are not MCP endpoints. Add one HTTP server without overwriting your existing client configuration.

No dedicated MCP npm package is needed. If you previously used a local stdio configuration, replace that entry with the HTTP connection and reconnect.

## Use the tools [#tools]

| Tool             | Purpose                                                                         |
| ---------------- | ------------------------------------------------------------------------------- |
| `search_docs`    | Search component names, Props, composition and accessibility notes with `query` |
| `get_page`       | Read the page specified by `route` as Markdown                                  |
| `list_pages`     | List available pages                                                            |
| `get_navigation` | Read the site's navigation                                                      |

Pages are also available as MCP resources. For example, to use Button:

1. Pass `{"query":"Button"}` to `search_docs` to find the page.
2. Pass `{"route":"/en/components/button"}` to `get_page` to read Props, composition and accessibility notes.

The Japanese page is `/components/button`.

The hosted site describes the deployed version. When using another UI version, also inspect the installed `@utakata-ui/react/manifest` and type declarations. MCP does not inspect copied and edited implementations or verification results for custom themes. Its tools only read specifications; they do not rewrite files or install packages.

## Check which version a page describes [#spec-version]

Every component page (the same in HTML, Markdown and the MCP `get_page` tool) opens with the package version, the manifest format version and the source commit it was generated from. The same data is served at `/version.json`.

```json
{
  "name": "@utakata-ui/react",
  "version": "2.0.0",
  "formatVersion": 1,
  "commit": "<12-character commit>"
}
```

- If `version` differs from the version you installed, prefer the installed `@utakata-ui/react/manifest` and type declarations over the hosted docs.
- The hosted site serves only the latest specification. For an earlier version, read the source at the commit of the release that published it.
- When a page cannot be fetched or a search finds nothing, do not guess an API; check the installed types and manifest.
- When the MCP endpoint cannot be reached, fetch the same content as Markdown by adding `.md` to a page URL; `/llms.txt` lists the pages. When neither is available, rely only on the installed types and manifest.
- The manifest carries `package.name` and `package.version`. The existing `version` (format version) and `framework` are unchanged; these fields are additive.

## Check the version your app uses [#installed-version]

The hosted site and the version your app runs can differ. AI agents should read in this order:

1. In the app directory, run `pnpm exec utakata-ui info --json` (with npm, `npm exec --no -- utakata-ui info --json`) to get the installation mode (`npm`, `source`, `mixed`, `none` or `unknown`), the actually resolved version, and the manifest and type locations. It is read-only: it does not use the network, install dependencies or write files, and it never executes your app's code or manifest.
2. For the npm package, read the installed `@utakata-ui/react/manifest` and type declarations. For copied source, read the local files that `utakata.json` points to. When both exist, decide per import on each screen.
3. Use the hosted MCP and documentation as supplementary references. `info` does not connect to the network or verify the hosted site's version, so `references.public.versionMatch` is always `unknown`. Check the hosted version with `/version.json` or the `version` at the top of each page (see the previous section) and compare it with `npm.resolvedVersion`. Do not use an API that is absent locally on the strength of the hosted docs alone.

   For example, compare them like this, where `DOCS_URL` is the URL of the hosted site you are reading:

   ```bash
   pnpm exec utakata-ui info --json | jq -r '.npm.resolvedVersion'
   curl -fsS "$DOCS_URL/version.json" | jq -r '.version'
   ```

   With `@utakata-ui/react` up to 1.2.1, or in an app that does not install the npm package, [run the CLI temporarily](/en/registry#commands) and pass the app with `--cwd`. `npm.resolvedVersion` is the version resolved in your app, not the version of the CLI you ran.

   When the two versions differ, prefer the installed manifest and type declarations.

The output uses `schemaVersion: 1` and `diagnostics[].code` values are stable identifiers. Declared-only dependencies, missing installs, broken `utakata.json` and older versions without a manifest are all returned as JSON. Exit codes are 0 (inspection completed), 1 (inspection partly or fully failed) and 2 (invalid arguments). Copied source records no origin or local-change data, so `originVersion` and `revision` are `null` and `localChanges` is `unknown`. The output contains absolute paths; sanitize it before publishing. The format and a sample output (under `examples`) are in `node_modules/@utakata-ui/react/dist/cli/info.schema.json`. Consult references in the order of `references.order`; `per-import` means using the npm package or copied source that each import points to.


## Read Markdown [#markdown]

Append `.md` to a page URL to read Markdown with custom components converted to text. The `.mdx` variant preserves the original component markup. Requests with `Accept: text/markdown` also receive Markdown. MCP's `get_page` and page resources use the same conversion.

## Local development [#local-development]

```sh
pnpm install
pnpm dev
```

Append `/api/mcp` to the local URL printed on startup (by default, `http://localhost:4321/api/mcp`). For production, run `pnpm build:docs` and deploy the Vercel server output. Static hosting alone cannot run HTTP MCP.

See [Installation](/en/getting-started) to add the package and [Theme colors](/en/theming) to change colors.
