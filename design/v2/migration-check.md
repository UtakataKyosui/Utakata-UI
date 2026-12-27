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

## 改名を含めた再確認（2026-12-27、コミット `ddff2a6`）

改名した Props をすべて使う v1 のアプリを新しく作り、移行ガイドの表どおりに置き換えた。型のある画面と、型検査を受けない JavaScript の両方を含む。

- **npm**: 公開済みの `1.2.1` から、`2.0.0` の tarball へ更新。
- **ソースコピー**: `1.2.1` のリリースコミットから作った registry で導入し、`2.0.0` の registry で上書き。上書きなしの `add` は、差分のあるファイルで停止した。

`tsc`、Vite のクライアント／SSR ビルド、Chromium での hydration と操作を、React 19.3 で確かめた。2経路の結果は同じだった。

| 確認                                      | v1             | 2.0.0（置き換え前）                  | 2.0.0（移行後） |
| ----------------------------------------- | -------------- | ------------------------------------ | --------------- |
| 型検査                                    | エラーなし     | 古い名前を使う 12 要素すべてでエラー | エラーなし      |
| 入力エラーの表示と関連付け                | あり           | なし                                 | あり            |
| `Pagination`・`Sidebar` の `aria-current` | あり           | なし                                 | あり            |
| `ConfirmDialog` の失敗の文言              | あり           | 空                                   | あり            |
| 装飾の `Spinner`                          | 読み上げ対象外 | `role="status"` になる               | 読み上げ対象外  |
| JavaScript の `error`・`active`           | 動作           | 型検査では見つからず、消える         | 動作            |
| `Button isSquare`・`IconButton`           | 40×40          | 50×44・44×44                         | 44×44           |
| Dialog の起動・Esc・フォーカス復帰        | 成功           | 成功                                 | 成功            |
| 320 CSS px の横はみ出し                   | なし           | なし                                 | なし            |

`--ui-control-min-md: 2.5rem` とガイドの局所 CSS で、アイコン操作は 40×40、`size={8}` の入力欄は 151×46 になった（npm）。

見つかった点: `Toggle` と `ToggleGroup.Item` は、型が `isSquare`（v1 の `square`）を受け付けるが、使っていない。値は DOM に渡り、React が開発時に警告する。v1 からの挙動だった。確認後、`2.0.0` の型から外し、移行ガイドでは削除を案内する。

## 拡張契約と操作対象の基準の照合

[拡張契約](style-extension.md)（#203）と[操作対象の基準](control-accessibility.md)（#179）の項目を、現在の証拠に対応付ける。「型」は `pnpm typecheck` と pack 後の fixture、「自動」は Vitest または Playwright、「未検証」は記録のある確認がないことを示す。`control-sizing`・`v2-reference`・`v2-layout` は Firefox・WebKit でも実行する設定で、`v2-focus`・`v2-zoom` は Chromium だけを対象にする。Firefox・WebKit の `control-sizing` は CI の結果が出るまで未検証。`v2-layout` の強制カラーの結果は Chromium の模擬としてだけ扱う。

| 項目                                                                                                               | 由来       | 区分             | 証拠                                                                   |
| ------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------- | ---------------------------------------------------------------------- |
| 名前のないアイコン操作、禁止した ARIA Props（spread を含む）                                                       | #203       | 型               | `verify-react-package.mjs`、`diagnostics.test.tsx` の型 fixture        |
| `width` と Lism の寸法指定の衝突（変数・spread を含む）                                                            | #203       | 型               | `control-sizing.test.tsx`、`verify-v2-sizing.mjs`                      |
| 空の名前、解決できない参照の開発時診断                                                                             | #203       | 自動             | `diagnostics.test.tsx`、`IconButton.test.tsx`                          |
| 素の HTML の `style`、外部の入力、局所クラス付き Button を診断しない（空の名前の対照あり）                         | #203       | 自動             | `diagnostics.test.tsx`                                                 |
| 寸法の下限を割る CSS の検出                                                                                        | #203・#179 | 自動             | `control-sizing.spec.ts`、`v2-focus.spec.ts` の対照                    |
| 解決順、`style`、検出範囲、利用者の再検証の公開                                                                    | #203       | 文書             | 日英の移行ガイド「局所的に拡張する」                                   |
| 利用者向けの厳格 lint                                                                                              | #203       | 対象外           | 次のリリースで再評価                                                   |
| 24×24 の下限と、トークンに追従する寸法                                                                             | #179       | 自動             | `control-sizing.spec.ts`（共有ボタン部品を含む）                       |
| 小さいターゲットの間隔                                                                                             | #179       | 自動             | `v2-focus.spec.ts`（重なる配置の対照あり）。アプリの画面は利用側が確認 |
| 320 CSS px、狭い配置先、長文、RTL                                                                                  | #179       | 自動             | `control-sizing.spec.ts`、`v2-layout.spec.ts`                          |
| 文字 200%                                                                                                          | #179       | 自動             | `v2-layout.spec.ts`、`control-sizing.spec.ts`（IconButton）            |
| キーボード操作とフォーカス表示、強制カラーの模擬                                                                   | #179       | 自動             | `v2-reference.spec.ts`、`v2-focus.spec.ts`                             |
| 名前・説明・エラーの関連付け                                                                                       | #179       | 自動             | `control-sizing.spec.ts`、`v2-reference.spec.ts`                       |
| Button の hover・keyboard focus の文字コントラスト                                                                 | #179       | 自動             | `layout.spec.ts` の `theme.interaction-contrast`                       |
| error 表示と v2 の画面固有の CSS のコントラスト                                                                    | #179       | 未検証           | axe は閉じた状態の `v2-reference.spec.ts` のみ                         |
| 実ブラウザーズーム 200%・400%                                                                                      | #179       | 自動（Chromium） | `v2-zoom.spec.ts`。他のブラウザーと手動操作は未検証                    |
| 支援技術の出力、文言の適切さ、実機、OS の強制カラー、対応下限の製品版（Chrome 120・Firefox 128・Safari 17.2 など） | #179       | 未検証           | —                                                                      |
