## 1. 実装

- [x] `useToastManager` を `toastManager.ts`、`useSidebar` とコンテキストを `sidebarState.ts` に切り出し、既存ファイルから再 export する。
- [x] `src/components.ts` と `src/hooks.ts` を追加し、`package.json` の `exports` に `./components` と `./hooks` を追加する。
- [x] AEL の所有範囲を更新する。
- [x] 日英の「はじめに」、パッケージ README、利用者向け Skill を更新する。

## 2. 検証

- [x] 単体テスト `packages/react/src/tests/entrypoints.test.tsx`（export の一致・同一性・入口を混ぜた Toast と Sidebar）を追加する。
- [x] `scripts/verify-react-package.mjs` に、pack 後の `/components`・`/hooks` の型の正例と負例、SSR、フックだけの Vite ビルドにコンポーネントが含まれないこと（コンポーネントを読み込む対照ビルドで検出できることも確認）を React 18 と 19 で追加する。
- [x] `pnpm exec vitest run packages/react/src/tests/entrypoints.test.tsx`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm test:agents`、`pnpm check:jsdoc`、`pnpm spec:validate` を実行する。
- [x] Quality CI で pack 後の配布物の検証（`scripts/verify-react-package.mjs`）を実行する。
- [x] AEL CLI で `ael check --strict` を実行する（`.ael/` の変更は人による確認が必要）。

## 3. 残り（別の変更）

- [x] `useAccessibilityRef`・`useFormResetKey` の公開可否と契約を決める（`publish-accessibility-ref-hook`）。
- [x] 公開フックの metadata・MCP・Docs のページと、#177 の棚卸しを `/components`・`/hooks` に広げる（`publish-accessibility-ref-hook`）。
