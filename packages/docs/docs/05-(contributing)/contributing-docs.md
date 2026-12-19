---

title: ドキュメントサイトの開発
description: Blume のドキュメントサイトと UI プレビューの構成、生成ページ、翻訳辞書、ビルド
---

ドキュメントサイトには [Blume](https://useblume.dev/docs/quickstart) を使用します。`packages/docs/docs` の Markdown と `blume.config.ts` で内容と設定を管理します。

## ページと言語 [#pages]

既定の言語は日本語で、英語版は `packages/docs/docs/en/` に同じ構成で置きます。手書きのページを変更したときは、両方の言語を更新してください。

`docs/components/` と `docs/en/components/` のコンポーネントページ（`preview.mdx` を除く）は、`scripts/generate-reference.mjs` が UI 本体の公開 manifest から起動・ビルド時に生成するため、直接編集しません。ページ内の Props の表や品質要件のカードは、`site/` にある Utakata UI のコンポーネントで静的に描画します。

manifest は英語で書かれています（MCP と共有する公開仕様のため）。日本語版の文言は `packages/docs/i18n/ja/` の辞書から取得します。キーは英語の原文の SHA-256 の先頭12文字です。manifest の文言を変更すると、生成スクリプトと `pnpm --filter @utakata-ui/docs test:reference` が未翻訳と古いキーを報告して失敗します。報告されたキーで辞書を更新し、古いキーを削除してください。コード片はバッククォートで囲みます。

Docs 本体の文字組みは `packages/docs/theme.css` で設定します。[ICS MEDIA の解説](https://ics.media/entry/240411/)に沿って、長い URL の折り返しと日本語の厳格な禁則処理を適用します。

## UI プレビュー [#preview]

`pnpm dev` で Blume アプリを起動し、「UI プレビュー」ページで開発中のコンポーネントを操作できます。`packages/docs/examples/` の実例を Blume の Preview / Code タブで表示しています。英語ページは同じ名前の `packages/docs/examples/en/` の実例を表示するため、実例を追加・変更したときは両方を更新してください。Blume は実例の iframe を常に `lang="en"` で出力するため、ビルド後に `scripts/set-example-lang.mjs` がパスに応じて `ja` と `en` に書き換えます（`pnpm dev` では書き換えません）。

プレビュー専用の CSS は `packages/docs/examples.css` から読み込み、Blume の `examples.css` 設定で iframe 内に隔離します。サンプルの TSX からグローバル CSS を import するとドキュメント本体にも混入するため、CSS の import はこの専用ファイルにまとめてください。利用側のアプリでは通常どおり `@utakata-ui/react/styles.css` を読み込みます。

## ビルドとデプロイ [#build]

`pnpm dev` で開発サーバーを起動します。`pnpm build:docs` は UI 本体を先にビルドし、Vercel 向けのサーバー出力を `packages/docs/.vercel/output/` に生成します。実例の言語補正と registry 生成も、その中の `static/` を対象に実行します。Vercel サーバービルドは `blume preview` に対応しないため、ローカル確認には `pnpm dev` を使ってください。

Vercel の Root Directory は `packages/docs` のまま使用し、ビルドコマンドは同ディレクトリの `vercel.json` に定義しています。Blume の `vercel()` アダプターが `.vercel/output/` にサーバーと静的アセットを生成します。Vercel 側で Output Directory を上書きしている場合は解除してください。

`pnpm build:docs` は `packages/docs/.vercel/output/static/registry/v1/` に、CLI が使うカタログと各コンポーネントの JSON も生成します。registry の利用方法は[ソースを取り込んで改変する](/registry)を参照してください。

## エージェント向けの配信 [#agents]

各ページの `.md` / `.mdx` と `llms.txt` を配信し、`Accept: text/markdown` にも応答します。カスタムコンポーネントの Markdown 変換は `site/markdown.ts` に定義しています。ドキュメントを検索・取得する HTTP MCP は `/api/mcp` で公開し、接続方法は [MCP](/mcp) にまとめています。公開 URL は Vercel の環境から自動検出され、Connect to MCP メニューに使用されます。MCP 専用の npm パッケージや公開ワークフローは不要です。

レート制限は `memory({ requests: 30, window: 600 })` を明示しています。対象は Blume のアシスタント、API プレイグラウンドのプロキシ、Mixedbread 検索で、MCP や Markdown 配信には適用されません。現在これらの有料ルートは使用していません。Vercel ではインスタンスごとにカウントされるため、全インスタンスを通じた厳密な制限が必要になった場合は `blume/ratelimit` の `upstash()` などと共有ストアの環境変数を設定してください。
