## Context

[ADR](../../../design/v2/adoption-adr.md) が拘束する契約。寸法は `styles.css` の `utakata.components` レイヤー、型は各部品の Props、公開仕様は manifest と品質ルールが持つ。試作（`tests/browser/v2-candidate-controls.tsx`）は `data-*` 属性で候補を表していた。

## Goals / Non-Goals

**Goals:** ADR の移行単位 1〜4 のうち、1.2 の描画を変えない部分。CSS で寸法を決め、JS の計測や新しい依存を追加しない。
**Non-Goals:** `md` の 44 px 化と `Field.Control` の幅の変更（v2）、対象外部品への展開、`density`・`gap` Props、既存の Field.Control のフォーカス表示や検査の不具合修正（別の PR）。

## Decisions

- **トークン**は `utakata.tokens` の `:root` に置き、部品の規則で `max(24px, var(--ui-control-min-*))` を使う。部品内で公開トークンを再宣言しないため、利用者の `:root` やテーマ境界の上書きが届く。
- **Button の型**は `{ width?: never } | { width: ButtonWidth; w?: never; … }` の判別共用体にする。`?: never` により spread 経由の衝突も拒否できる。`fill` は `ui-button--fill` クラスで表し、`hug` はクラスも CSS も追加しない。
- **isSquare と width** の併用は型で拒否する（`width` 側の分岐で `isSquare?: false`）。ADR は併用を定めていないが、正方形の契約と `fill` は両立せず、黙って無視する値を公開しないため。メンテナーの確認対象。
- **正方形**は `--ui-button-square-size` をトークンから決める。この変数は 1.2 から上書きできるため残し、`block-size` は固定しない。トークンを行高より小さくすると、内容の高さが残って縦長になることがある。
- **Field.Control** は `ui-field__control--sm|md|lg` を追加し、`sm` と `lg` の文字と余白を `.ui-input--*` と同じ値にする。`md` と幅は変えない。
- **開発時診断**は追加しない。
- 代替案（`size` の流用、意味的 `gap`、別名の v2 部品）は ADR の「採用しなかった案」のとおり不採用。

## Risks / Trade-offs

- [`md` が 44 px の推奨に届かない] → 24 px の下限は保つ。`--ui-control-min-md: 2.75rem` で先に 44 px にできることを寸法のページに書く。
- [Firefox・WebKit、支援技術、実機は未確認] → 未検証として記録する。

## Migration Plan

既存のコードは変更不要。v2 で変わる予定の内容は Docs の「v2 に備える」に書く。
