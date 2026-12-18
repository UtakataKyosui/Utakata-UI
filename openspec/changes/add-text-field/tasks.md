## 1. 実装

- [x] `TextField` を追加し、`index.ts`・manifest・品質ルール・検証状態を更新する。
- [x] 単体テスト、品質チェック、ブラウザー fixture、日英の作例とドキュメント、ja 翻訳、consumer Skill、AEL の所有を更新する。
- [x] pack 後の配布型で正例・負例と既知の不正宣言を検証する処理を `verify-react-package` に追加する。
- [x] 判断を `ACCESSIBLE-API-DESIGN.md` に記録する。

## 2. 検証

- [x] `TextField` の vitest、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm test:a11y`、`pnpm lint:markup`、`pnpm test:agents`、`pnpm build`、`pnpm check:jsdoc`、`pnpm spec:validate` を実行する。
- [x] `npm pack` した tarball を `scripts/verify-react-package.mjs` で検証する。
- [ ] `pnpm test:a11y:browser` と `ael check --strict` を CI で確認する。
- [ ] スクリーンリーダーの読み上げ、200% ズーム、強制配色、文言を手動で確認する（`text-field.manual-output`）。
