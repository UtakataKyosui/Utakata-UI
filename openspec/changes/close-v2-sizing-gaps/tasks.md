前提: PR #355（`add-semantic-control-sizing` の実装）の上で作業する。

## 1. 3エンジンの寸法検査

- [x] 1.1 `playwright.cross-browser.config.ts` の `testMatch` に `control-sizing.spec.ts` を、`crossBrowserRuleIds` に寸法の4つの rule ID を加える（削除済み spec の指定は PR #355 で解消済み。`v2-layout.spec.ts` は残す）
- [ ] 1.2 `pnpm test:a11y:cross-browser` を Firefox・WebKit の light/dark で実行し、版と観測値を記録する。ローカルで実行できない場合は CI の結果を記録し、それまでは未検証とする

## 2. 共有ボタン部品

- [x] 2.1 寸法 fixture と `control-sizing.spec.ts` に `LinkButton`・`ActionButton`・`ButtonGroup` の3段階、v1 への戻し、下限、320px の確認を加える。失敗する対照を含める

## 3. 診断と照合

- [x] 3.1 正しい拡張に警告が出ず、空白の名前だけ警告する Vitest を `diagnostics.test.tsx` に加える
- [x] 3.2 #203（`style-extension.md`）と #179（`control-accessibility.md`）の項目を、型・テスト・手動（未検証）へ対応付ける表を `design/v2/migration-check.md` に記録する

## 4. 公開説明

- [x] 4.1 日英の移行ガイドの局所拡張の節を追記し、`theming` からリンクする。例の型を `pnpm typecheck` 対象の fixture で確認する
- [x] 4.2 利用者向け Skill の記述と矛盾がないか確認し、`pnpm build:docs` と `pnpm test:delivery-routes` を通す

## 5. AEL と全体の検証

- [ ] 5.1 人間の承認後、#184 の `.ael/` を適用してから本 change の `.ael/` を適用し、追加したテストを束縛して `ael pin` の差分を確認する
- [x] 5.2 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm lint:markup`、`pnpm test:a11y`、`pnpm test:a11y:browser`、`pnpm test:ci`、`pnpm spec:validate`、`ael check --strict` を通す
- [ ] 5.3 実機、スクリーンリーダー、OS の強制カラー、Firefox 128・Safari 17.2・Chrome 120 の製品版は未検証として記録する

## Workflow follow-up

- 1.2: Firefox・WebKit はローカルにないため未検証。CI の結果を記録する。
- 5.1: `.ael/` は人間の承認待ち。worktree には適用していない。
- 5.2: ブラウザー検査はローカルの Chromium 一時設定で実行した。CI の固定イメージでは未実行。
