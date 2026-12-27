## 1. トークンと Button（ADR 単位 1）

- [x] 1.1 3 トークンを追加し、`Button` 系の最小寸法を `max(24px, …)` にする。ブラウザー検査で寸法と下限の対照を確認する
- [x] 1.2 `width` の型・クラス・CSS を追加する。型の正例と負例（spread、`InputGroup.Button`、`Sidebar.Trigger` を含む）を `pnpm typecheck` と pack 後の fixture で確認する
- [x] 1.3 JSDoc・manifest・品質ルール・Vitest・`.ael/` を更新し、`pnpm test`、`ael check --strict` を通す

## 2. IconButton と square（ADR 単位 2）

- [x] 2.1 正方形の両軸をトークンから決め、全 size・variant の寸法、フォーカス、強制カラーを Chromium で確認する
- [x] 2.2 「32/40/48px」の記述を manifest・JSDoc・Skill・日英 Docs で更新する

## 3. Field.Control（ADR 単位 3）

- [x] 3.1 `controlSize` と幅を実装し、ネイティブ `size`、名前・説明・エラー、checkbox / radio / textarea、400% の Dialog を確認する
- [x] 3.2 JSDoc・manifest・品質ルール・coverage・Vitest を更新する

## 4. 移行ガイドと利用側の確認（ADR 単位 4）

- [x] 4.1 日英の移行ガイドと作例、利用者向け Skill、llms.txt を更新し、`pnpm build:docs` と `pnpm test:delivery-routes` を通す
- [x] 4.2 試作の候補を実 API に置き換え、`pnpm test:a11y:browser` を light/dark で通す
- [x] 4.3 pack 後の配布物で型・SSR・hydration を React 18/19 で確認する（`scripts/verify-react-package.mjs`）
- [x] 4.4 v1 アプリの fixture を npm とソースコピーで移行し、型検査・ビルド・SSR/hydration・操作を確認する

## 5. 全体の検証

- [x] 5.1 `pnpm check`、`pnpm spec:validate`、`pnpm test:a11y`、`pnpm lint:markup`、`ael check --strict` を通す
- [x] 5.2 Firefox・WebKit、実ブラウザーズーム以外の手動確認（スクリーンリーダー、実機、OS の強制カラー）の状態を未検証として記録する

## Workflow follow-up

- 4.2 と 5.1: Chromium light/dark の全件は一時 Playwright 設定で実行した。`confirm-dialog.dismissal-focus-return` は v1 でも再現する不安定な失敗。CI の固定イメージでの `required-browser-checks` は PR の CI で確認する。

- 単位 5（版の更新と公開）は本 change に含めない。
- `.ael/` の変更は人間のレビューが必要。
