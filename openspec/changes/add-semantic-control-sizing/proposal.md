## Why

[ADR](../../../design/v2/adoption-adr.md) は、操作部品の寸法を意味で指定する API を 採用した（#183）。1.2 までは寸法の意図を Lism の汎用指定や局所 CSS で書くしかない。1.3.0 を v2 への移行期間の版とし、追加だけで済む部分を先に公開する（2026-12-28 の決定）。

## What Changes

- 公開トークン `--ui-control-min-sm` / `-md` / `-lg`（`2rem` / `2.5rem` / `3rem`）を追加し、部品内で 24 CSS px を下限にする。
- `Button` に `width="hug" | "fill"`（既定 `hug`）を追加する。`width` を指定したときは Lism の `w`・`min-w`・`max-w`・`sz`・`min-sz`・`max-sz` を型エラーにする。
- `IconButton` と `Button isSquare` の寸法をトークンから決める。公開 Props は変えない。
- `Field.Control` に `controlSize="sm" | "md" | "lg"`（既定 `md`）を追加する。幅は変えない。ネイティブの数値 `size` は変えない。
- 公開型 `ButtonWidth`・`FieldControlSize` を追加する。
- 日英の寸法のページ（`sizing`）、作例、manifest、品質ルール、利用者向け Skill を更新する。
- 指定しない場合の描画は 1.2 と同じ。`md` の 44 px 化と、`Field.Control` の幅を配置先に合わせる変更は v2 で行い、この change に含めない。

## Capabilities

### New Capabilities

- `control-sizing` — 操作部品の最小寸法、幅の意図、入力欄のサイズ段階の契約。

### Modified Capabilities

なし。

## Impact

- 公開 export: `Button`（`ButtonProps`）、`Field`（`Field.Control`）、`ButtonWidth`、`FieldControlSize`。`InputGroup.Button` と `Sidebar.Trigger` は `ButtonProps` を受け継ぐため `width` を使える。`LinkButton`・`ActionButton`・内部で `Button` を使う部品は CSS のみ追従する。
- アクセシビリティ: WCAG 2.2 の 2.5.8 ターゲットのサイズ（24×24 の下限）、1.4.10 リフロー（`fill` の折り返し）、1.4.4 テキストのサイズ変更（`rem` の段階）、2.4.7 フォーカスの可視。名前・説明・エラーの関連付けは Base UI の Field を変えない。
- 利用側の責任: 翻訳と長文、局所 CSS、Lism の寸法指定、Portal、隣接するターゲットを含む画面の再検証。
- 対象外の部品（`Input`・`TextField`・`Toggle`・`Pagination` など）の呼び方と CSS は変えない。
