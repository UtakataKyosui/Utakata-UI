---

title: MCP
description: HTTP MCP でドキュメントとコンポーネント仕様を参照する
---

Utakata UI の MCP は、Blume がドキュメントサイト上で提供する読み取り専用の Streamable HTTP サーバーです。UI 本体の公開 manifest から生成したコンポーネント仕様・Props・構成方法・アクセシビリティ要件を、日本語と英語で検索・取得できます。

## 接続する [#setup]

デプロイ後、各ページの **Connect to MCP** メニューから、クライアント用の設定またはサーバー URL をコピーしてください。接続先は公開サイトのオリジンに `/api/mcp` を付けた URL です。HTTP MCP に対応するクライアントが必要です。

`/mcp` はこの解説ページ、`/api/mcp` が MCP エンドポイントです。サイトのトップページや `/registry/v1/` は接続先ではありません。クライアントの既存の設定を上書きせず、HTTP サーバーを1件追加してください。

MCP 専用の npm パッケージをインストールする必要はありません。以前のローカル stdio 設定を使用している場合は、そのエントリーを HTTP 接続に置き換えて再接続してください。

## ツールを使う [#tools]

| ツール           | 用途                                                                |
| ---------------- | ------------------------------------------------------------------- |
| `search_docs`    | `query` でコンポーネント名・Props・構成・アクセシビリティを検索する |
| `get_page`       | `route` で指定したページを Markdown として取得する                  |
| `list_pages`     | 参照できるページを一覧する                                          |
| `get_navigation` | サイトのナビゲーションを取得する                                    |

ページは MCP リソースとしても参照できます。例えば Button を使う場合は、次の順に取得します。

1. `search_docs` に `{"query":"Button"}` を渡してページを探します。
2. `get_page` に `{"route":"/components/button"}` を渡して Props・構成・アクセシビリティ上の注意点を読みます。

英語ページは `/en/components/button` です。

公開サイトはデプロイされた版の仕様を提供します。別バージョンの UI を使う場合は、インストール済みの `@utakata-ui/react/manifest` と型定義も確認してください。コピーして編集した実装や独自テーマの検証結果は読み取りません。MCP ツールは仕様の参照用で、ファイルの書き換えやインストールは行いません。

## 仕様の対象版を確認する [#spec-version]

各コンポーネントページ（HTML・Markdown・MCP の `get_page` で共通）の冒頭に、対象のパッケージ版、manifest の形式版、生成元コミットが書かれています。同じ内容を `/version.json` でも取得できます。

```json
{
  "name": "@utakata-ui/react",
  "version": "2.0.0",
  "formatVersion": 1,
  "commit": "<12 桁のコミット>"
}
```

- インストール済みの版と `version` が異なる場合は、公開ドキュメントよりインストール済みの `@utakata-ui/react/manifest` と型定義を優先してください。
- 公開サイトは最新版の仕様のみを提供します。過去の版の仕様が必要な場合は、その版を公開したリリースのコミットのソースを参照してください。
- ページを取得できない場合や検索に該当がない場合は、存在しない API を推測せず、インストール済みの型と manifest を確認してください。
- MCP に接続できない場合は、ページの URL に `.md` を付けた Markdown から同じ内容を取得できます。ページの一覧は `/llms.txt` にあります。どちらも取得できない場合は、インストール済みの型と manifest だけを根拠にしてください。
- manifest は `package.name`、`package.version` を持ち、既存の `version`（形式版）・`framework` は変わりません。これらの項目は追加のみです。

## 利用先の版と参照順を確認する [#installed-version]

公開サイトの版と、アプリで実際に使っている版は一致しない場合があります。AI エージェントは次の順に参照してください。

1. アプリのディレクトリで `pnpm exec utakata-ui info --json`（npm では `npm exec --no -- utakata-ui info --json`）を実行し、導入方式（`npm` / `source` / `mixed` / `none` / `unknown`）、実際に解決した版、manifest と型の場所を取得します。読み取り専用で、ネットワーク接続・依存の導入・ファイルの書き込みは行いません。利用先のコードや manifest も実行しません。
2. npm 版は、インストール済みの `@utakata-ui/react/manifest` と型定義を読みます。コピー版は `utakata.json` が指すローカルのソースを読みます。併用している場合は、画面ごとの import に合わせて判断します。
3. 公開 MCP とドキュメントは補助として使います。`info` はネットワークに接続せず公開サイトの版を検証しないため、`references.public.versionMatch` は常に `unknown` です。公開側の対象版は前の節の `/version.json` やページ冒頭の `version` で確認し、`npm.resolvedVersion` と比べてください。ローカルにない API を公開ドキュメントだけを根拠に使わないでください。

   たとえば次のように比べます。`DOCS_URL` は、このページを開いている公開サイトの URL です。

   ```bash
   pnpm exec utakata-ui info --json | jq -r '.npm.resolvedVersion'
   curl -fsS "$DOCS_URL/version.json" | jq -r '.version'
   ```

   `@utakata-ui/react` 1.2.1 以前と、npm 版をインストールしていないアプリでは、[CLI を一時実行](/registry#commands)し、`--cwd` でアプリを指定します。`npm.resolvedVersion` は、実行した CLI の版ではなく、アプリで解決された版です。

   2 つの版が違うときは、インストール済みの manifest と型定義を優先します。

`info` の出力は `schemaVersion: 1` で、`diagnostics` の `code` は安定した識別子です。依存の宣言のみ・未導入・壊れた `utakata.json`・manifest のない旧版も JSON で返し、終了コードは 0（調査完了）、1（一部または全部の調査に失敗）、2（引数の誤り）です。コピー版の来歴やローカル変更は記録されていないため、`originVersion` と `revision` は `null`、`localChanges` は `unknown` になります。出力には絶対パスが含まれるため、公開する場合は加工してください。出力形式と出力例は `node_modules/@utakata-ui/react/dist/cli/info.schema.json`（出力例は `examples`）で確認できます。参照先は `references.order` の順に使います。`per-import` は、各 import が指す npm 版またはコピー版を参照するという意味です。


## Markdown で読む [#markdown]

各ページの URL に `.md` を付けると、カスタムコンポーネントを変換した Markdown を取得できます。`.mdx` では元のコンポーネント記法を保持します。`Accept: text/markdown` ヘッダーでも Markdown を取得できます。MCP の `get_page` とページリソースも同じ変換を使います。

## ローカル開発 [#local-development]

```sh
pnpm install
pnpm dev
```

起動ログのローカル URL に `/api/mcp` を付けて接続します（既定は `http://localhost:4321/api/mcp`）。本番用には `pnpm build:docs` で Vercel のサーバー出力を生成してデプロイします。静的ホスティングだけでは HTTP MCP を実行できません。

パッケージの導入は[導入方法](/getting-started)、配色の変更は[テーマカラー](/theming)を参照してください。
