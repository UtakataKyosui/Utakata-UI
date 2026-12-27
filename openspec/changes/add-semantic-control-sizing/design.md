## Context

[ADR](../../../design/v2/adoption-adr.md) が拘束する契約。寸法は `styles.css` の `utakata.components` レイヤー、型は各部品の Props、公開仕様は manifest と品質ルールが持つ。試作（`tests/browser/v2-candidate-controls.tsx`）は `data-*` 属性で候補を表していた。

## Goals / Non-Goals

**Goals:** ADR の移行単位 1〜4。CSS で寸法を決め、JS の計測や新しい依存を追加しない。
**Non-Goals:** 版の更新・公開（単位 5）、対象外部品への展開、`density`・`gap` Props、既存の Field.Control のフォーカス表示や検査の不具合修正（別の PR）。

## Decisions

- **トークン**は `utakata.tokens` の `:root` に置き、部品の規則で `max(24px, var(--ui-control-min-*))` を使う。部品内で公開トークンを再宣言しないため、利用者の `:root` やテーマ境界の上書きが届く。
- **Button の型**は `{ width?: never } | { width: ButtonWidth; w?: never; … }` の判別共用体にする。`?: never` により spread 経由の衝突も拒否できる。`fill` は `ui-button--fill` クラスで表し、`hug` はクラスも CSS も追加しない。
- **isSquare と width** の併用は型で拒否する（`width` 側の分岐で `isSquare?: false`）。ADR は併用を定めていないが、正方形の契約と `fill` は両立せず、黙って無視する値を公開しないため。メンテナーの確認対象。
- **正方形**は `inline-size` と `block-size` を同じトークン値にする。`min-height` だけでは、トークンが行高より小さいときに正方形が崩れる。
- **Field.Control** は `ui-field__control--sm|md|lg` を追加し、文字と余白を `.ui-input--*` と同じ値にする。幅は `:not([type="checkbox"], [type="radio"])` で指定する。Lism の `w` は後段のレイヤーなので引き続き優先する。
- **Carousel の操作ボタン**の `min-block-size: 24px` は `md` のトークンを打ち消すため削除する。下限は `Button` 側の `max(24px, …)` が保つ。
- **開発時診断**は追加しない。
- 代替案（`size` の流用、意味的 `gap`、別名の v2 部品）は ADR の「採用しなかった案」のとおり不採用。

## Risks / Trade-offs

- [flex の行内の `Field.Control` が広がる] → 移行ガイドの再検証項目に入れ、`w` と局所 CSS の例を示す。
- [44 と 40 の部品が並ぶ画面の不揃い] → 移行ガイドに記載し、md を v1 に戻す 1 行を示す。
- [`main` へ入れるとソースコピー利用者に v2 が届く] → 統合ブランチに置き、`2.0.0` への版更新と同じマージで入れる。
- [Firefox・WebKit、支援技術、実機は未確認] → 未検証として記録する。

## Migration Plan

利用側の手順は Docs の移行ガイド。取り消しは v1.x の依存または以前のソースコピーへ戻す。
