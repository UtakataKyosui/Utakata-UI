## Purpose

操作部品の寸法を、任意の CSS 値ではなく意味のある段階と幅の意図で指定できるようにし、テーマを変えても操作できる大きさを保つための契約。

## ADDED Requirements

### Requirement: 公開する寸法トークンと 24px の下限

ライブラリは `--ui-control-min-sm`・`--ui-control-min-md`・`--ui-control-min-lg` を `2rem`・`2.75rem`・`3rem` で公開しなければならない（SHALL）。移行対象の部品は、トークンをどんなに小さく上書きしても、有効な操作領域を 24×24 CSS px 以上にしなければならない（SHALL）。部品は公開トークンを自分の要素で再宣言してはならない（MUST NOT）。

#### Scenario: テーマがトークンを小さくする

- **WHEN** 利用側が `:root` で寸法トークンを `10px` にする
- **THEN** `Button isSquare`・`IconButton` は 24×24 CSS px 以上、`Button` と `Field.Control` の高さは 24 CSS px 以上になる

#### Scenario: md を v1 の寸法に戻す

- **WHEN** 利用側が `:root { --ui-control-min-md: 2.5rem; }` を指定する
- **THEN** `md` のアイコン操作は 40×40 CSS px になる

### Requirement: Button の幅の意図

`Button` は `width` に `hug`（既定）と `fill` を受け付けなければならない（SHALL）。`hug` は幅の CSS を追加してはならない（MUST NOT）。`fill` は配置先の幅になり、長い文言を折り返さなければならない（SHALL）。`width` を指定した `Button` は Lism の `w`・`min-w`・`max-w`・`sz`・`min-sz`・`max-sz` を型で拒否し、変数や spread を経由しても拒否しなければならない（SHALL）。`width` を省略した場合、これらは使えなければならない（SHALL）。正方形（`isSquare`）の `Button` は `width` を型で拒否しなければならない（SHALL）。

#### Scenario: 狭い配置先で fill を使う

- **WHEN** 320 CSS px の配置先に、長い文言の `width="fill"` の Button を置く
- **THEN** 横にはみ出さず、文言が折り返して高さが伸びる

#### Scenario: spread で任意の幅を混ぜる

- **WHEN** `{ w: '20rem' }` を spread し、`width="fill"` を指定する
- **THEN** 型検査が失敗する

#### Scenario: v1 の書き方を続ける

- **WHEN** `width` を指定せず `w="100%"` を指定する
- **THEN** 型検査が通り、v1 と同じ幅になる

### Requirement: アイコン操作の正方形

`IconButton` と `Button isSquare` は、両軸の最小寸法を寸法トークンから決め、正方形でなければならない（SHALL）。`IconButton` は `width` を受け付けてはならない（MUST NOT）。

#### Scenario: 全サイズの寸法

- **WHEN** 標準の CSS で `sm`・`md`・`lg` の `IconButton` を描画する
- **THEN** 1 辺がそれぞれ 32・44・48 CSS px になる

### Requirement: 入力欄のサイズ段階と幅

`Field.Control` は `controlSize` に `sm`・`md`（既定）・`lg` を受け付け、最小寸法・文字・余白を同じ段階の `Input` に合わせなければならない（SHALL）。ネイティブの数値 `size` 属性は要素へそのまま渡さなければならない（SHALL）。`type="checkbox"` と `"radio"` 以外は配置先の幅になり、固有幅ではみ出してはならない（MUST NOT）。名前・説明・エラーの関連付けは変えてはならない（MUST NOT）。

#### Scenario: ネイティブの size を併用する

- **WHEN** `<Field.Control size={20} controlSize="lg" />` を描画する
- **THEN** 要素の `size` 属性は `20` で、寸法は `lg`、幅は配置先の幅になる

#### Scenario: 固有幅が必要な場合

- **WHEN** `w` または後段の局所 CSS で幅を指定する
- **THEN** 指定した幅が優先する

#### Scenario: チェックボックス

- **WHEN** `<Field.Control type="checkbox" />` を描画する
- **THEN** 配置先の幅へ引き伸ばさない

### Requirement: v1 からの移行ガイド

日英の Docs は、v1→v2 の対応表、トークン、v1 の見た目への戻し方、局所拡張の例、誤用例、利用者が再検証する項目、npm とソースコピーそれぞれの更新手順を公開しなければならない（SHALL）。公開前の版を公開済みとして案内してはならない（MUST NOT）。

#### Scenario: v1 利用アプリを移行する

- **WHEN** v1 向けに書いたアプリを移行ガイドのとおりに npm またはソースコピーで更新する
- **THEN** 型検査、ビルド、SSR と hydration、基本操作が通る
