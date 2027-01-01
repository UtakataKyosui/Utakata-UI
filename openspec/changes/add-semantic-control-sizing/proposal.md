## Why

[ADR](../../../design/v2/adoption-adr.md) は、操作部品の寸法を意味で指定する API を v2.0 に採用した（#183）。v1 は寸法の意図を Lism の汎用指定や局所 CSS で書くしかなく、400% 相当の Dialog では `Field.Control` が内容幅より広くなる。#184 で移行単位 1〜4 を実装する。

## What Changes

- 公開トークン `--ui-control-min-sm` / `-md` / `-lg`（`2rem` / `2.75rem` / `3rem`）を追加し、部品内で 24 CSS px を下限にする。
- `Button` に `width="hug" | "fill"`（既定 `hug`）を追加する。`width` を指定したときは Lism の `w`・`min-w`・`max-w`・`sz`・`min-sz`・`max-sz` を型エラーにする。
- `IconButton` と `Button isSquare` の寸法をトークンから決める。公開 Props は変えない。
- `Field.Control` に `controlSize="sm" | "md" | "lg"`（既定 `md`）を追加し、幅を配置先に合わせる。ネイティブの数値 `size` は変えない。
- 公開型 `ButtonWidth`・`FieldControlSize` を追加する。
- 日英の移行ガイド、作例、manifest、品質ルール、利用者向け Skill を更新する。
- **BREAKING**（描画）: `IconButton` と `Button isSquare` の `md` が 40→44 px。`Button` 系と `Field.Control` の `md` の最小高さが 40→44 px。`Field.Control` が固有幅ではなく配置先の幅になる。削除・改名する公開 Props はない。
- 版の更新と公開（移行単位 5）は含めない。破壊的変更を v1.x として公開せず、`2.0.0` への版更新と同じマージで `main` に入れる。

## Capabilities

### New Capabilities

- `control-sizing` — 操作部品の最小寸法、幅の意図、入力欄のサイズ段階と、v1 からの移行の契約。

### Modified Capabilities

なし。

## Impact

- 公開 export: `Button`（`ButtonProps`）、`Field`（`Field.Control`）、`ButtonWidth`、`FieldControlSize`。`InputGroup.Button` と `Sidebar.Trigger` は `ButtonProps` を受け継ぐため `width` を使える。`LinkButton`・`ActionButton`・内部で `Button` を使う部品は CSS のみ追従する。
- アクセシビリティ: WCAG 2.2 の 2.5.8 ターゲットのサイズ（24×24 の下限）、1.4.10 リフロー（入力欄の幅と `fill` の折り返し）、1.4.4 テキストのサイズ変更（`rem` の段階）、2.4.7 フォーカスの可視。名前・説明・エラーの関連付けは Base UI の Field を変えない。
- 利用側の責任: 翻訳と長文、局所 CSS、Lism の寸法指定、Portal、隣接するターゲットを含む画面の再検証。44 のアイコン操作と 40 のままの部品が並ぶ画面の見直し。
- 対象外の部品（`Input`・`TextField`・`Toggle`・`Pagination` など）の呼び方と CSS は変えない。
