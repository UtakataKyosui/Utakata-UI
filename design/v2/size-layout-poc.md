# CSS サイズとレイアウトの試作

[#180](https://github.com/UtakataKyosui/Utakata-UI/issues/180)・[#185](https://github.com/UtakataKyosui/Utakata-UI/issues/185)。両版の画面要件・計測方法・閾値は [#202 の比較基準](current-api-benchmark.md)。

| 試作箇所 | 現行 | 候補 |
| --- | --- | --- |
| Button / IconButton | 現行の `size`、標準の CSS | 同じ部品に段階トークンを適用。標準は 44 CSS px 相当、テキストは高さ自動、アイコン操作は両軸の最小領域を確保 |
| Field.Control | 通常の Field の API と寸法 | `controlSize` を候補とし、CSS で入力欄の最小寸法を設定。名前・説明・エラーは同じ Field の仕組み |
| 検索結果 | 名前と行の編集ボタン | 名前付きのコンテナーが広い場合だけ 2 列。ネストした別名コンテナーやコンテナー未指定時のケースを検証 |
| 外部部品・局所 CSS | アプリ所有の通知チェックボックス、ネイティブリンク、Portal 内の編集 | 同じ通知部品とリンク、同じ局所クラス・CSS。他の外部ライブラリとの統合は未検証 |

[候補のコード](../../tests/browser/v2-candidate-controls.tsx) · [候補の CSS](../../tests/browser/v2-candidate.css) · [両版のブラウザー操作](../../tests/browser/v2-reference.spec.ts) · [候補版の寸法検証](../../tests/browser/v2-candidate.spec.ts)

現行と候補で処理・DOM の意味・利用者向け文言を共有する。同じレイアウト要件で寸法の API と CSS だけを比較できる。サイズを決める処理は CSS を使い、React は選択されたサイズ・幅を属性へ変換する。ライブラリからは候補 Props を公開していない。

## 測定結果

| 項目 | 観測 |
| --- | --- |
| 現行・候補で共通のブラウザー操作 | Linux / Chromium 158.0.8127.0 light/dark で 8 件通過。320 CSS px、入力とエラーの関連、検索、Portal の取消と保存、フォーカス復帰、閉じた状態の axe と横はみ出しを確認 |
| 候補の寸法・配置 | 同環境で 6 件通過。標準の実寸、広い・狭い・未指定・ネストのコンテナー、RTL と長文、CSS による 200% 文字拡大、強制カラー環境での Portal の操作を確認 |
| 画面固有 CSS・回避 | 両版で基準の局所 CSS 10 宣言、契約例外 0、回避用ラッパー 0。候補の共有 CSS に段階トークンとレイアウトが追加された。画面固有の宣言数が減った証拠は得ていない |
| 人間の初回実装、仕様変更、AI 生成後の人間による修正 | 全て未計測。候補の使い方を知った人と初見の人を区別し、#202 の手順で測る |
| 採用前の残り | Firefox / WebKit、実ブラウザーズーム、フォーカス輪郭の実視認、実機・支援技術、配布候補の型・SSR/hydration、ref と制御／非制御の互換、Blume と第三者部品との組み合わせは未検証 |

今回の結果では、配置幅と標準寸法を CSS に委ねる経路が試作で動作した。#202 の採用閾値に対して、時間・負担の改善と未検証項目が残るため API 採用は保留。

```sh
pnpm exec playwright test 'v2-(reference|candidate).spec.ts' --reporter=list
```

既存 Vite fixture を起動した場合、`/?v2-reference=current` と `/?v2-reference=candidate` で比較できる。
