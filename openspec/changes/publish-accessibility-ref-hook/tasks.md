## 1. 実装

- [x] `hooks.ts` に `useAccessibilityRef` と `AccessibilityRefTarget` を追加し、JSDoc を書く。
- [x] 内部の診断で、ref の付け直しによる警告の重複をなくす。
- [x] `metadata/hooks.ts` を追加し、`dist/USAGE.md` に公開フックを載せる。
- [x] 日英の「フック」ページと使用例、はじめに、README、Skill を更新する。
- [x] JSDoc の棚卸しと配布型の検証を `/components`・`/hooks` に広げる。

## 2. 検証

- [x] 単体テスト `packages/react/src/tests/hooks.test.tsx`（診断、ref の合成・差し替え・解放、StrictMode、本番、SSR、一覧と文書の一致）を追加する。
- [x] `scripts/verify-react-package.mjs` に、型の正例・負例、SSR、本番と開発のフックだけのビルドを React 18 と 19 で追加する。
- [ ] AEL の `react_entry` の説明の修正案を人が確認する（`.ael/` は変更していない）。
- [ ] 独自コントロールでの実際のスクリーンリーダーの読み上げを確認する。
