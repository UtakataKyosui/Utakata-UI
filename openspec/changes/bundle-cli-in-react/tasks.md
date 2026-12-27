## 1. 実装

- [x] `packages/cli/scripts/bundle.mjs` を追加し、`@utakata-ui/react` の build から `dist/cli` を生成する。
- [x] `packages/react/package.json` に `bin` を追加する。
- [x] `packages/cli` の変更で React の配布物の検査を選ぶ。
- [x] README、日英 Docs、利用者向け Skill、変更履歴、`.github/CI.md`、`.github/NPM-PUBLISHING.md` を更新する。

## 2. 検証

- [x] `scripts/verify-bundled-cli.mjs` を追加し、欠落・参照漏れ・Node 依存の混入を検出する負例、CLI の既存テスト、npm／pnpm のローカル実行と一時実行を確認する。
- [x] `scripts/verify-cli-package.mjs` を両方の tarball に対応させ、init／list／add／a11y を同梱版でも確認する。
- [x] `pnpm lint`、`pnpm typecheck`、`pnpm test:local`、`pnpm test:cli`、`pnpm build`、`pnpm test:agents`、`pnpm test:ci`、`pnpm check:jsdoc`、`pnpm spec:validate`、`ael check --strict`、`pnpm check:fallow` を実行する。

## 3. 残り（管理者の判断・公開後）

- [ ] AEL に同梱の決定を加え、`library_independent_of_tooling` の理由を更新する。
- [ ] 同梱版の `@utakata-ui/react` を公開し、npm registry からの一時実行を確認する。
- [ ] テーマ画面がコピーするコマンドを同梱版へ更新する。
- [ ] 旧パッケージの deprecate と `release-cli.yml` の停止を決める。
