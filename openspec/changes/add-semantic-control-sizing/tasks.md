## 1. トークンと Button（ADR 単位 1）

- [x] 1.1 3 トークンを追加し、`Button` 系の最小寸法を `max(24px, …)` にする。ブラウザー検査で寸法と下限の対照を確認する
- [x] 1.2 `width` の型・クラス・CSS を追加する。型の正例と負例（spread、`InputGroup.Button`、`Sidebar.Trigger` を含む）を `pnpm typecheck` と pack 後の fixture で確認する
- [x] 1.3 JSDoc・manifest・品質ルール・Vitest・`.ael/` を更新し、`pnpm test`、`ael check --strict` を通す

## 2. IconButton と square（ADR 単位 2）

- [x] 2.1 正方形の寸法をトークンから決め、全 size・variant の寸法、フォーカス、強制カラーを Chromium で確認する
- [x] 2.2 manifest・JSDoc・Skill・日英 Docs の寸法の記述に、トークンで変えられることを加える

## 3. Field.Control（ADR 単位 3）

- [x] 3.1 `controlSize` を実装し、ネイティブ `size`、名前・説明・エラー、checkbox / radio / textarea、400% の Dialog を確認する
- [x] 3.2 JSDoc・manifest・品質ルール・coverage・Vitest を更新する

## 4. 文書と利用側の確認（ADR 単位 4）

- [x] 4.1 日英の寸法のページと作例、利用者向け Skill、llms.txt を更新し、`pnpm build:docs` と `pnpm test:delivery-routes` を通す
- [x] 4.2 1.2 のテスト、型の fixture、Docs の作例を変更せずに実行し、互換を確認する
- [x] 4.3 pack 後の配布物で、追加した型の正例と負例を確認する（`scripts/verify-react-package.mjs`）

## 5. 全体の検証

- [x] 5.1 `pnpm check`、`pnpm spec:validate`、`pnpm test:a11y`、`pnpm lint:markup`、`ael check --strict` を通す
- [x] 5.2 Firefox・WebKit、実ブラウザーズーム以外の手動確認（スクリーンリーダー、実機、OS の強制カラー）の状態を未検証として記録する

## Workflow follow-up

- `.ael/` の変更は人間のレビューが必要。
- v2 で行う変更（`md` の 44 px 化、`Field.Control` の幅）は `claude/release-2.0.0` で扱う。
