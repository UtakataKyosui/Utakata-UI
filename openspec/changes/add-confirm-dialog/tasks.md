## 1. コンポーネント

- [x] AlertDialog の上に `ConfirmDialog` を実装し、`index.ts` から `ConfirmDialog`、`ConfirmDialogProps`、`ConfirmDialogOpenProps` を公開する。
- [x] 必須の props、非制御・制御モード、保留中の保護、失敗時の `role="alert"`、Cancel への初期フォーカスを実装し、JSDoc を書く。
- [x] 保留中に差し替えられた `onOpenChange` を完了時に使う。

## 2. メタデータとドキュメント

- [x] manifest と品質ルール（自動・ブラウザー・手動）を追加する。
- [x] ja/en のドキュメント、作例、AEL 契約を追加する。

## 3. 検証

- [x] 単体テスト（`pnpm exec vitest run packages/react/src/tests/ConfirmDialog.test.tsx`）、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm spec:validate` を実行する。
- [ ] ブラウザーテスト（`tests/browser/confirm-dialog.spec.ts`）と、スクリーンリーダー・200% ズーム・ハイコントラストの手動検証を記録する。
