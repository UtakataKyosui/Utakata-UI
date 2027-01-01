## Why

`Chart.Plot` には任意の描画を置けるが、系列の色・破線・マーカーの形を描画側へ渡す手段は CSS 変数の名前だけだった。Canvas は CSS 変数を解釈できず、利用者がそれぞれ変換を書く必要がある（#187）。

## What Changes

- 公開 export に `getChartSeries` と `readChartTheme`、型 `ChartSeriesStyle` と `ChartTheme` を追加する。
- 強制カラーモードでは、`Chart.Root` の内側の系列色トークンを `CanvasText` にする。
- SVG と Canvas の例、Recharts と Chart.js の連携手順を日英のドキュメントに加える。
- 品質ルール `chart.renderer-values` と Chromium の検査を加える。

## Capabilities

### New Capabilities

- `chart-renderers` — 系列の見た目を SVG と Canvas の描画へ渡す。

### Modified Capabilities

なし。

## Impact

既存の Props は変わらず、描画ライブラリは dependencies にも peerDependencies にも加えない。強制カラーモードでは、トークンを使う線や塗りが凡例のマーカーと同じシステム色になる。WCAG 2.2 の 1.1.1 非テキストコンテンツ、1.4.1 色の使用、1.4.11 非テキストのコントラスト、2.1.1 キーボードに関わる。説明文の質、データ表と描画値の一致、描画の更新と破棄は利用者が担う。
