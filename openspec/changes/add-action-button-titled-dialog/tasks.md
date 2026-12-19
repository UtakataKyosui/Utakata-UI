## 1. 実装

- [x] `ActionButton`・`TitledDialog` と公開型を追加し、`index.ts`・`components.ts` から公開する。
- [x] manifest・品質ルール・検証状態・ブラウザーの網羅登録・AEL のコンポーネント定義を追加する。
- [x] 日英の使用例・リファレンス辞書・プレビュー・はじめに・公開ガイド、Skill、`ACCESSIBILITY.md`、`ACCESSIBILITY-TOOLS.md`、`ACCESSIBLE-API-DESIGN.md` を更新する。削除確認のレシピを `ConfirmDialog` に揃える。

## 2. 検証

- [x] 単体テスト（型の否定例、品質ルール、開発時の診断）とブラウザー検証（`titled-dialog.browser-keyboard`）を追加する。
- [x] pack 後の配布型の正例・負例と、宣言を弱めた既知の不正例を `scripts/verify-react-package.mjs` に追加する。
- [ ] `pnpm test:a11y:browser`（Chromium のライト・ダーク）を CI で実行する。
- [ ] 手動ルール `action-button.manual-rendering`・`titled-dialog.platform-manual` を確認する。
- [x] AEL CLI で verifier pin を更新する（人による確認が必要）。
