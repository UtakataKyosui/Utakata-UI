## Why

[#163](https://github.com/UtakataKyosui/Utakata-UI/issues/163) の v2.0 範囲は、[ADR](../../../design/v2/adoption-adr.md) と `add-semantic-control-sizing`（#184、PR #355）で実装されている。コードとテストを照合すると、エージェントが閉じられる不足が4件残る。

1. 実 API の寸法検査 `control-sizing.spec.ts` は Chromium だけで実行され、Firefox・WebKit の必須検査に含まれない。（削除済みの `v2-candidate.spec.ts` の指定は、PR #355 で同じ3テストを持つ `v2-layout.spec.ts` に置き換えて解消した。）
2. トークンに追従する `LinkButton`・`ActionButton`・`ButtonGroup` の寸法を、直接測る検査がない（ADR 移行単位 1 の「共有・間接部品の寸法と折り返し」）。
3. [拡張契約](../../../design/v2/style-extension.md) が #184 で確認するとした「正しい拡張に開発時診断が出ない」テストがない。#203・#179 との照合記録もない。
4. 公開 Docs は `className` と局所 CSS の例を示すが、`style`、解決順、静的な検査の限界（厳格 lint は配布していない）を説明していない。

## What Changes

- `control-sizing.spec.ts` と寸法の4つの rule ID を Firefox・WebKit（light/dark）の必須検査に加える。行の高さに依存する実寸の断定は、トークンとの関係に置き換える。
- 寸法 fixture と検査に `LinkButton`・`ActionButton`・`ButtonGroup` を加える。
- 正しい拡張（native の `style`、外部の入力部品、局所クラス付き Button）に診断が出ないことと、対照（空白の名前）が検出されることを Vitest で確認する。#203・#179 の項目と証拠の対応表を `design/v2/` に記録する。
- 日英の移行ガイドの「局所的に拡張する」に、解決順、`style`、型・開発時診断・lint の検出範囲と限界、利用者の再検証責務を追記する。
- 公開 API、CSS の値、依存は変えない。検査で不具合が見つかった場合だけ、ADR の契約に合わせて CSS を直す。破壊的変更はない。

含めない: 版の更新・公開、`density`・Group・全部品展開・厳格 lint の配布・Lism の置換・新しいレイアウト部品、人間の時間計測、支援技術・実機・OS の強制カラー・ブラウザー下限の手動確認。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

- `control-sizing` — 検証対象のエンジン、共有ボタン部品の追従、正しい拡張を診断しないこと、拡張契約の公開説明を追加する。`add-semantic-control-sizing` が追加する capability で、本 change はその後に archive する。

## Impact

- 公開 export: 変更なし。
- アクセシビリティ: WCAG 2.2 の 2.5.8、1.4.10、1.4.4 の検査範囲を広げる。新しい適合の主張はしない。
- 利用側の責任: 局所 CSS・`style`・翻訳・Portal を含む画面の再検証。
- 影響: ブラウザー fixture・検査設定、Vitest、日英 Docs、`design/v2/`。`.ael/` の変更は人間の承認が必要。
- 前提: PR #355 の内容と、`.ael/` の寸法契約（#184 で用意し承認待ち）。
