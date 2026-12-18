## Why

#177 の公開 API コメントを、利用者がインストールするパッケージと PR の Quality CI で検証する。配布物から構成、作例、アクセシビリティ上の責任を確認できるようにする。

## What Changes

- manifest の構成、作例、アクセシビリティ情報から Markdown を生成し、React パッケージに同梱する。
- パッケージの公開型を使って JSDoc と作例を検証し、Quality CI に組み込む。

## Capabilities

### New Capabilities

- `public-api-documentation` — 公開 API の説明を配布物から参照・検証できる。

### Modified Capabilities

なし。

## Impact

公開 export と既存の実行時契約に変更はなく、配布ファイルを追加する。WCAG 2.2 A/AA の適合範囲に変更はなく、利用者は名前・説明などの要件を実装で満たし、完成した画面で検証する。
