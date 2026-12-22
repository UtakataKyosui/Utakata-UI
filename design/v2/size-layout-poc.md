# CSS サイズとレイアウトの試作

[#180](https://github.com/UtakataKyosui/Utakata-UI/issues/180)・[#185](https://github.com/UtakataKyosui/Utakata-UI/issues/185)。両版の画面要件・計測方法・閾値は [#202 の比較基準](current-api-benchmark.md)。

**これは実装前の試作の記録**（コミット [`d021c2c`](https://github.com/UtakataKyosui/Utakata-UI/tree/d021c2c)）。以下の数値・観測・手順はそのコミットに対するもので、書き換えていない。#184 の実装で候補は公開 API に置き換わり、候補の部品と CSS は削除した。`v2-reference*` の画面は実 API を使う1版だけになり、出荷ライブラリの 400% の横スクロールは「v1 の幅指定を戻した対照」として検出を確認する。実装後の確認は [移行の確認](migration-check.md) と `tests/browser/control-sizing.spec.ts`。

| 試作箇所            | 現行                                                                | 候補                                                                                                        |
| ------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Button / IconButton | 現行の `size`、標準の CSS                                           | 同じ部品に段階トークンを適用。標準は 44 CSS px 相当、テキストは高さ自動、アイコン操作は両軸の最小領域を確保 |
| Field.Control       | 通常の Field の API と寸法                                          | `controlSize` を候補とし、CSS で入力欄の最小寸法を設定。名前・説明・エラーは同じ Field の仕組み             |
| 検索結果            | 名前と行の編集ボタン                                                | 名前付きのコンテナーが広い場合だけ 2 列。ネストした別名コンテナーやコンテナー未指定時のケースを検証         |
| 外部部品・局所 CSS  | アプリ所有の通知チェックボックス、ネイティブリンク、Portal 内の編集 | 同じ通知部品とリンク、同じ局所クラス・CSS。他の外部ライブラリとの統合は未検証                               |

[候補のコード](https://github.com/UtakataKyosui/Utakata-UI/blob/d021c2c/tests/browser/v2-candidate-controls.tsx) · [候補の CSS](https://github.com/UtakataKyosui/Utakata-UI/blob/d021c2c/tests/browser/v2-candidate.css) · [両版のブラウザー操作](https://github.com/UtakataKyosui/Utakata-UI/blob/d021c2c/tests/browser/v2-reference.spec.ts) · [候補版の寸法検証](https://github.com/UtakataKyosui/Utakata-UI/blob/d021c2c/tests/browser/v2-candidate.spec.ts) · [実ズーム](https://github.com/UtakataKyosui/Utakata-UI/blob/d021c2c/tests/browser/v2-zoom.spec.ts) · [フォーカス表示と対象寸法](https://github.com/UtakataKyosui/Utakata-UI/blob/d021c2c/tests/browser/v2-focus.spec.ts) · [配布物の検証](https://github.com/UtakataKyosui/Utakata-UI/blob/d021c2c/scripts/verify-v2-candidate.mjs)

現行と候補で処理・DOM の意味・利用者向け文言を共有する。同じレイアウト要件で寸法の API と CSS だけを比較できる。サイズを決める処理は CSS を使い、React は選択されたサイズ・幅を属性へ変換する。この試作の時点では、ライブラリから候補 Props を公開していない。

## 測定結果

2026-12-22 の観測。ブラウザーはローカルの Chrome for Testing 159.0.8154.112（Linux、ヘッドレス）で、CI の固定イメージに含まれる版ではない。v2 の 4 spec は light/dark 各 19 件、計 38 件が通過した。

| 項目                                                | 観測                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 現行・候補で共通のブラウザー操作                    | light/dark で 8 件通過。320 CSS px、入力とエラーの関連、検索、Portal の取消と保存、フォーカス復帰、閉じた状態の axe と横はみ出しを確認                                                                                                                                                                                                                                                                                             |
| 候補の寸法・配置                                    | light/dark で 6 件通過。標準の実寸、広い・狭い・未指定・ネストのコンテナー、RTL と長文、CSS による 200% 文字拡大、強制カラー環境での Portal の操作を確認                                                                                                                                                                                                                                                                           |
| 実ブラウザーズーム                                  | テスト専用の拡張から `chrome.tabs.setZoom` を呼び、200%・400% を両版・両テーマで確認（検出の対照を含め 10 件通過）。1280×800 のウィンドウで `innerWidth` は 1280→640→320、`devicePixelRatio` は 1→2→4。ページの横はみ出しはなく、Tab で 8 個の操作（入力 2、チェックボックス 1、ボタン 4、リンク 1）へ到達し、いずれも画面内にあって他の要素に覆われていない。Enter で Dialog を開くと入力にフォーカスが入り、Esc と保存で復帰する |
| 400% の現行版 Dialog                                | 現行の `Field.Label`・`Field.Control` が内容幅より広く、Dialog 内に横スクロールが生じる（観測値 12 px）。横スクロールすれば到達できるが、出荷ライブラリ側の制約として記録した。候補（`inline-size: 100%`）では生じない                                                                                                                                                                                                             |
| フォーカス表示（候補）                              | 実際の Tab キーで Control・Button・IconButton の 7 か所へ移動し、フォーカス前後の画素を比較。通常色と Chromium の強制カラー模擬で、外周の四辺に表示があり欠けないことを light/dark で確認。表示を消す対照と `overflow: hidden` で切る対照は失敗する                                                                                                                                                                                |
| 対象の寸法と間隔（候補）                            | 320 CSS px で候補の 6 操作は重ならず 24×24 CSS px 以上（編集 44×44、保存ボタンの高さ 46）。寸法トークンを 10 px にしても 24×24 を保つ。16 px にして詰めた対照は失敗する。アプリ所有のチェックボックスとリンクは候補部品ではないため対象外                                                                                                                                                                                          |
| 配布物に対する型・SSR・hydration                    | パックした `@utakata-ui/react` を React 18.3.1 と 19.3.1 の利用側へ導入して確認。型の正例と負例（`@ts-expect-error` 7 件）、サーバー描画、hydration の警告 0 件とサーバー DOM の再利用、ref の受け渡しと解除、`onClick`・送信・`onValueChange`、制御値と非制御値、Dialog の起動。不一致を起こす対照は検出する。DOM は jsdom で、イベントは合成のためキーボード操作の証拠ではない                                                   |
| 検査で見つけた候補の欠陥と修正                      | (1) 結果行が接していて、編集ボタンのフォーカス輪郭の下辺が次の行の同色ボタンと重なり見えなかった。行の間に 0.5rem を追加。同じ重なりは現行版の画面でも目視した。(2) 候補の Button・IconButton の型に `onClick` がなかったので追加                                                                                                                                                                                                  |
| 検査方法の訂正                                      | Lism の reset は `html { overflow-x: clip }` のため、以前の `documentElement.scrollWidth` による横はみ出し確認は、内容がはみ出しても失敗しなかった。[要素と文字の矩形を測る検査](../../tests/browser/v2-overflow.ts)へ置き換えた                                                                                                                                                                                                   |
| 人間の初回実装、仕様変更、AI 生成後の人間による修正 | 全て未計測。候補の使い方を知った人と初見の人を区別し、#202 の手順で測る                                                                                                                                                                                                                                                                                                                                                            |
| 未検証                                              | Firefox・Safari・Chrome の製品版と対応下限、Firefox・WebKit でのズームとフォーカス表示、今回の変更後の Firefox・WebKit の回帰（変更前のコミット `b58728d` では同梱版 Firefox 157.0 / WebKit 27.2 の light/dark 計 12 件通過）、OS の強制カラー設定、実機・支援技術、Blume、第三者 UI パッケージとの組み合わせ                                                                                                                      |

## 静的な比較

[#202 の閾値](current-api-benchmark.md)に対して、現在のコードから数えた値。

| 指標                                                      | 現行                                                                                | 候補                                                                       |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 画面コードで実際に指定する寸法 Props                      | 0 種類                                                                              | 0 種類                                                                     |
| 3 部品で選べる寸法専用の Props                            | `size`（Button・IconButton）の 1 種類。ほかに Lism の `w`・`h` などの汎用指定が可能 | `size`・`width`・`controlSize` の 3 種類。型は Lism の汎用指定を公開しない |
| 画面コードに必要な候補用の属性                            | 0                                                                                   | `data-candidate-scope` 2 か所、`data-candidate-row` 1 か所                 |
| 画面固有の CSS 宣言（`v2-reference.css`、両版で読み込む） | 10                                                                                  | 10                                                                         |
| 候補の CSS にある結果行とコンテナーの宣言                 | 0                                                                                   | 8（この画面の配置に使うため、画面固有に含めると合計 18）                   |
| 候補の CSS にある寸法の段階の宣言                         | 0                                                                                   | 13（共有 CSS の合計は 21）                                                 |
| JSX の余白・折返し指定（`g`・`fxw`）                      | 8                                                                                   | 8                                                                          |
| 契約例外 / 回避用ラッパー                                 | 0 / 0                                                                               | 0 / 0（候補の 3 ラッパーは候補 API の実装そのもの）                        |

寸法 API の種類、画面固有の CSS 宣言のどちらにも改善はない。作業時間は未計測で、改善の根拠に使えない。候補で確認できた差は、コンテナー幅に応じた行の配置と、400% の Dialog で横スクロールが生じないことであり、#202 の閾値の指標ではない。

今回の結果では、配置幅と標準寸法を CSS に委ねる経路が試作で動作した。#202 の採用閾値は満たしていない。閾値の例外として採用する判断と再評価の条件は [ADR](adoption-adr.md) に記録した。

```sh
pnpm exec playwright test 'v2-(reference|candidate|zoom|focus).spec.ts' --reporter=list
npm pack ./packages/react --pack-destination <dir>
node scripts/verify-react-package.mjs <dir>/*.tgz
```

既存 Vite fixture を起動した場合、`/?v2-reference=current` と `/?v2-reference=candidate` で比較できる。
