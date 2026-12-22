# v1 利用アプリの移行の確認

[#184](https://github.com/UtakataKyosui/Utakata-UI/issues/184)・[#186](https://github.com/UtakataKyosui/Utakata-UI/issues/186)、[ADR](adoption-adr.md) の移行単位 4。公開手順は Docs の移行ガイド。

## 手順

v1 の API だけで書いた小さいアプリ（入力欄、`w="100%"` の送信ボタン、`size={8}` の入力欄、横並びの入力欄とボタン、`IconButton` で開く Dialog）を、次の2経路で移行した。

- **npm**: コミット `e0ed183`（v1）の tarball を導入し、実装ブランチの tarball へ更新。
- **ソースコピー**: v1 の registry から `init` と `add button iconbutton field dialog`。実装ブランチの registry で、上書きなしの `add` が競合で停止すること、`--overwrite --dry-run`、`--overwrite` の順に実行。

移行後の変更は移行ガイドどおり `w="100%"` → `width="fill"` と `.code { inline-size: auto; justify-self: start; }`。各段階で `tsc`、Vite のクライアント／SSR ビルド、サーバー描画、Chromium 159 での hydration（警告・エラー 0 件）、入力エラーと保存、Dialog の起動・Esc・フォーカス復帰、320 CSS px の横はみ出しなしを確認した。版は未更新のため、v2 の tarball と registry の版表示は `1.1.0` のまま。

## 寸法（CSS px、640×800、light）

| 対象                     | v1     | v2（移行後） | `--ui-control-min-md: 2.5rem`（npm） |
| ------------------------ | ------ | ------------ | ------------------------------------ |
| `IconButton`             | 40×40  | 44×44        | 40×40                                |
| 送信ボタン               | 576×46 | 576×46       | 576×46                               |
| `size={8}` の入力欄      | 576×46 | 151×46       | 151×46                               |
| 横並びの `Field.Root` 内 | 274×46 | 274×46       | 274×46                               |

npm とソースコピーは同じ値だった。

## `Field.Control` の幅（600 px の配置先、CSS の比較）

| 配置                             | v1  | v2  |
| -------------------------------- | --- | --- |
| `Field.Root` 内（grid・通常）    | 600 | 600 |
| 横並びの `Field.Root` 内         | 274 | 274 |
| `Field.Root` 外のブロック        | 274 | 600 |
| `Field.Root` 外の横並び          | 274 | 573 |
| 200 px の配置先                  | 274 | 200 |
| `Field.Root` 内の `size={8}`     | 600 | 600 |
| `Field.Root` 内の checkbox（幅） | 600 | 600 |

v1 でも `Field.Root` の中では幅いっぱいに広がっていた。ADR の「固有幅ではなく配置先の幅になる」が当てはまるのは `Field.Root` の外と、固有幅より狭い配置先。`Field.Root` 内で文字数の幅にするには `inline-size: auto` に加えて `justify-self: start` が要る。checkbox が grid で横に引き伸ばされるのは v1 からの挙動。

## 型

利用側のラッパー 8 形（`ButtonProps`、`ComponentProps<typeof Button>`、rest 分割、条件付き `w` など）の型検査結果は v1 と v2 で一致した（`Omit<ButtonProps, …>` と `Partial<ButtonProps>` は v1 でもエラー）。

## 未検証

Firefox・Safari・製品版 Chrome、実機、スクリーンリーダー、OS の強制カラー、公開後の npm・registry からの取得。
