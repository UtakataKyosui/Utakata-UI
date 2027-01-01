## ADDED Requirements

### Requirement: 系列の見た目を SVG へ渡す

`getChartSeries` は、系列番号に対応する色と破線の CSS 変数の参照と、凡例と同じマーカーの形の名前を、DOM を読まずに返さなければならない（SHALL）。

#### Scenario: SVG の線に使う

- **WHEN** `Chart.Root` の内側の SVG の線に、返された `color` と `dash` を指定する
- **THEN** 線は同じ系列番号の凡例と同じ色になり、テーマの変更に追従する

#### Scenario: 未定義の系列を指定する

- **WHEN** 1 から 6 以外の系列番号を渡す
- **THEN** 型検査が失敗する

### Requirement: 系列の見た目を Canvas へ渡す

`readChartTheme` は、渡された要素の位置での各系列の実際の色、破線の長さ、マーカーの形の名前、文字色、アニメーションの時間（ミリ秒）を返し、DOM に要素を残してはならない（SHALL NOT）。

#### Scenario: 設定の変更後に呼び直す

- **WHEN** 配色、強制配色または reduced motion の設定が変わった後に呼び直す
- **THEN** 変更後の色が返り、reduced motion では時間が 0 になる

### Requirement: 強制配色で系列の色を揃える

強制配色では、`Chart.Root` の内側の系列色トークンがシステム色にならなければならない（SHALL）。

#### Scenario: SVG と Canvas を描画する

- **WHEN** 強制配色が有効な状態で、SVG または Canvas が系列の色を参照する
- **THEN** 凡例のマーカーと同じシステム色で描画され、破線と形で系列を区別できる

### Requirement: 描画ライブラリに依存しない

`@utakata-ui/react` は、描画ライブラリを dependencies と peerDependencies に含めてはならない（SHALL NOT）。

#### Scenario: パッケージを導入する

- **WHEN** 利用者が `@utakata-ui/react` だけを導入する
- **THEN** 描画ライブラリは導入されず、SVG と Canvas のどちらでも `Chart` を使える
