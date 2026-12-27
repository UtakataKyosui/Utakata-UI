## 1. 実装

- [x] 1.1 Chromium の分割と統合判定を `browser.yml`、範囲選択、集約に実装する。
- [x] 1.2 `pnpm test:local`、コミットトレーラー、PR での照合を実装する。

## 2. 検証

- [x] 2.1 正常系と負の対照を追加し、`pnpm test:ci`、`pnpm lint`、`pnpm typecheck`、`pnpm spec:validate`、`actionlint` を実行する。
- [x] 2.2 GitHub Actions で分割・統合の成功と所要時間を確認する。
