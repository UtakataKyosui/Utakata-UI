# v2 の対応ブラウザーと CSS フォールバック

[#201](https://github.com/UtakataKyosui/Utakata-UI/issues/201) の設計基準。互換性データの確認日: 2026-12-04。対象は React パッケージと、その CSS が読み込む Lism 1.1.0。利用アプリのビルド設定がさらに新しいブラウザーを要求する場合は、その下限が優先される。

## 対応下限

| ブラウザー                     | 下限 | 下限を決める条件                                                                 |
| ------------------------------ | ---- | -------------------------------------------------------------------------------- |
| Chrome デスクトップ / Android  | 120  | 現行スタイルのネイティブ CSS ネストを含む構文                                    |
| Edge デスクトップ              | 120  | 同世代の Chromium と同じ CSS 構文                                                |
| Firefox デスクトップ / Android | 128  | Lism の `@property`。ネストと `:has()` は 121 から                               |
| Safari macOS / iOS・iPadOS     | 17.2 | CSS ネストの完全対応。Lism の `oklch()`、`color-mix()`、`@property` は 16.4 から |

コンテナークエリーだけを基準にすると Chromium 105、Firefox 110、Safari 16 まで下げられる。現行の配布 CSS と Lism の構文まで含めて上記の下限を採用する。埋め込み WebView と上表にないブラウザーはサポート範囲外。依存関係の更新で新しい構文が追加された場合は、ビルド後の CSS と配布 CSS を確認し、この表とフォールバックを再評価する。

根拠: [CSS nesting](https://caniuse.com/css-nesting) · [CSS :has()](https://caniuse.com/css-has) · [@property](https://caniuse.com/mdn-css_at-rules_property) · [oklch()](https://caniuse.com/mdn-css_types_color_oklch) · [color-mix()](https://caniuse.com/mdn-css_types_color_color-mix) · [配布 CSS](../../packages/react/src/styles/styles.css)

## 機能ごとの採否

| 機能                                                                           | 対応・用途                                                                                                      | 未対応時の表示                                                                                                                                                                              |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`rem`](https://caniuse.com/rem)                                               | 全対象で対応。文字、余白、段階的な寸法に採用                                                                    | 対象外の環境ではブラウザー既定の文字を許容する。文字の固定 px への置換は行わない                                                                                                            |
| [論理プロパティ](https://caniuse.com/css-logical-props)                        | 全対象で対応。`inline-size`、`min-block-size`、`padding-inline` などに採用                                      | 自然な文書フローを基準とする。物理方向の指定を互換レイヤーとして一律に追加しない                                                                                                            |
| [メディアクエリー](https://caniuse.com/css-mediaqueries)                       | 全対象で対応。ページ全体の幅とユーザー設定に採用                                                                | 条件なしのレイアウトを先に置く。フォーカス表示や情報伝達をクエリーの成立に依存させない                                                                                                      |
| [サイズ `@container`](https://caniuse.com/css-container-queries)               | 全対象で対応。部品の配置領域を基準に並びを変更する箇所で採用                                                    | 折り返し可能な 1 列を先に定義する。未対応、コンテナー未指定、Portal 外のいずれも基本レイアウトに戻る                                                                                        |
| [`cqi`](https://caniuse.com/mdn-css_types_length_container_query_length_units) | 全対象で対応。余白・見出しなどの限定的な流体補間に採用                                                          | 段階的な `rem` 値を基準にし、`@supports` と適格なコンテナーの双方を満たす箇所でだけ上書きする。単位の参照先は最も近い適格な祖先で、未指定時の small viewport への暗黙の切り替えは利用しない |
| [`clamp()`](https://caniuse.com/css-math-functions)                            | 全対象で対応。余白・見出しで `rem` の上下限を設ける場合に採用。操作部品の最小ターゲットは段階トークンで保持する | 固定段階の `rem` 宣言を先に置く。流体値をカスタムプロパティに格納するときは `@supports` 内で変数を更新する                                                                                  |

CSS 全体が無効、読み込み失敗、またはレイヤー非対応の場合は、文書順の見出し、ラベル、フォーム、リンクとボタンの標準表示を基本とする。装飾にだけ操作名・エラー・状態を置かない。アプリの重要操作には、カスタムオーバーレイを使えないときに到達できる通常ページやネイティブフォームを用意する。旧ブラウザー向け CSS ポリフィルは導入しない。JavaScript が起動しない環境での代替経路はアプリ側の責務。

補足: [CSS コンテナークエリーと単位の参照規則](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries)

## 現行の検証範囲

| 構成                                                           | 実行対象                                                                                   | 下限の実行状況                                                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| [通常の Playwright](../../playwright.config.ts)                | Chromium light/dark、Playwright 1.64.1 同梱の 156.0.8078.4                                 | Chrome 120 / Edge 120 実機は未検証。Edge ブランド版と Android は実行対象外                 |
| [クロスブラウザー](../../playwright.cross-browser.config.ts)   | Firefox 157.0 / WebKit 27.2 light/dark の抽出テスト。WebKit は OS によるリビジョン差がある | Firefox 128 と Safari 17.2 は未検証。WebKit は Safari 製品版の代わりにエンジンの回帰を見る |
| [スクリーンリーダー](../../playwright.screen-reader.config.ts) | Windows の NVDA + Firefox と macOS の VoiceOver + WebKit。対象ケースのみ                   | iOS Safari と各下限の製品版・支援技術の組み合わせは未検証                                  |

同梱バージョンは固定した Playwright の `playwright-core/browsers.json` を参照する。下限の検証には対象製品・バージョンで代表画面を開き、CSS の読み込み、操作・フォーカス、狭い領域、Portal とフォールバックを確認して OS・バージョン・結果を記録する。現行 CI は設定されたエンジンの回帰証拠として扱う。 [Playwright のブラウザー構成](https://playwright.dev/docs/browsers)
