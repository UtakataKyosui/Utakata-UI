## Context

ブラウザー検査の必須判定は `scripts/required-browser-checks.mjs` が行う。Chromium は `playwright.config.ts`、Firefox・WebKit は `playwright.cross-browser.config.ts` の `testMatch` と `crossBrowserRuleIds` が対象を決める。寸法の fixture は `tests/browser/control-sizing-fixture.tsx`。

## Goals / Non-Goals

**Goals:** 既存の契約の証拠と説明の不足を埋める。
**Non-Goals:** 公開 API の追加、ADR の決定の変更、人間の確認の代替。

## Decisions

- Firefox・WebKit には `control-sizing.spec.ts` を追加し、`button.control-size`・`button.width-fill`・`field.control-size`・`icon-button.control-size` を `crossBrowserRuleIds` に加える。未実行は失敗になる。
- `v2-zoom`・`v2-focus` は追加しない。実ズーム用の拡張機能と画素比較は Chromium を前提にする。
- `v2-layout` は PR #355 で Firefox・WebKit の実行対象に戻っており、そのまま残す。強制カラーの模擬を含むが、他エンジンの強制カラー対応の証拠にはしない。
- エンジン間で実寸が異なる場合は、観測値と理由を記録する。契約（トークンの最小値、24px の下限、配置先の幅）の断定は緩めない。高さのような文字の行送りに依存する値は、実寸を固定せず「トークンの最小値以上」として観測値を添付する。行より高いトークンを与えた場合は実寸が一致することを確認し、トークンが描画を決めることを保つ。
- 追従の検査は `LinkButton`・`ActionButton`・`ButtonGroup` に限る。`Carousel`・`DatePicker`・`ConfirmDialog`・`TitledDialog`・`Sidebar` は同じ `Button` を描画し、既存の 24px 検査と `InputGroup.Button` の確認があるため追加しない。
- 診断は変えない。テストが誤検出を示した場合は診断側を直す。
- 公開説明は移行ガイドの既存の節に追記し、`theming` からリンクする。新しいページは作らない。設計判断や CI の詳細は `design/v2/` に残す。

## Risks / Trade-offs

- [Firefox・WebKit で実寸や折り返しが異なる] → 不具合なら CSS を直し、ADR の値を変える必要があればメンテナーに確認する。
- [検査時間が増える] → 1 spec のみ追加し、既存のジョブの制限時間内かを CI で確認する。
- [Playwright の WebKit は Safari 製品版ではない] → 下限の製品版は未検証のまま記録する。
