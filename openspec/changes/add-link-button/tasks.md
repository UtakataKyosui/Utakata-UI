## 1. 実装

- [x] `LinkButton` と `LinkButtonProps` を追加し、`index.ts` から公開する。
- [x] manifest・品質ルール・検証状態・ブラウザーの網羅登録・AEL のコンポーネント定義を追加する。
- [x] 日英の使用例・リファレンス辞書・プレビュー・はじめにのページ、Skill、`ACCESSIBILITY.md`、`ACCESSIBILITY-TOOLS.md`、`ACCESSIBLE-API-DESIGN.md` を更新する。

## 2. 検証

- [x] 単体テスト（型の否定例、品質ルール、開発時の診断）とブラウザー検証（操作領域・フォーカス・強制配色と既知の不良スタイル）を追加する。
- [x] pack 後の配布型の正例・負例と、宣言を弱めた既知の不正例を `scripts/verify-react-package.mjs` に追加する。
- [x] `pnpm exec vitest run packages/react/src/tests/LinkButton.test.tsx`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm lint:markup`、`pnpm test:a11y`、`pnpm test:agents`、`pnpm check:jsdoc`、`pnpm spec:validate` を実行する。
- [ ] `pnpm test:a11y:browser`（Chromium のライト・ダーク）を CI で実行する。
- [ ] 手動ルール `link-button.manual-rendering`（コントラスト、実際のズーム、OS の強制配色、スクリーンリーダー）を確認する。
- [ ] AEL CLI で verifier pin を更新する（人による確認が必要）。
