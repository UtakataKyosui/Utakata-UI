# Effect UI の v2.0 採用判断

[保存フォーム #204](https://github.com/UtakataKyosui/Utakata-UI/issues/204) と [Effect UI の比較 #206](https://github.com/UtakataKyosui/Utakata-UI/issues/206) の検証記録。

v2.0 では、アプリが所有する Effect を React のイベントハンドラーから実行する方式を、日英の保存・検索レシピとして提供する。公式ランタイムは比較した保存・検索の挙動で同じ結果を得た。React 側の既存部品との共存には、別の DOM 部分木とライフサイクルの管理が必要だった。この範囲で安定性の改善を示せなかったため、公式ランタイムのライブラリ統合は見送る。Router、汎用キャッシュ、DevTools は次のリリースで再評価する。

## 固定したバージョン

| パッケージまたは export                                         | バージョン     | 確認した範囲                                                                                                                                     |
| --------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `effect`                                                        | `4.1.0`        | [PR #205](https://github.com/UtakataKyosui/Utakata-UI/pull/205) が利用した Effect、Context と React の接続。公式 UI の `effect/ui` は 4.2 から。 |
| `effect`                                                        | `4.2.0`        | 保存・検索レシピで型付き失敗、中断と Layer によるサービス提供を検証。                                                                            |
| `effect/ui`                                                     | `effect@4.2.0` | Schema の Model・Message、`update`、Command・中断を実行。Subscription、Query と無効化、UiAtom、Router は同梱 API を確認。                        |
| `effect/ui/html`、`effect/ui/html/testing`、`effect/ui/testing` | `effect@4.2.0` | BrowserHost、SSR と hydration のテストハーネスを実行。                                                                                           |
| `effect/ui/kit`                                                 | `effect@4.2.0` | ヘッドレス部品の export を確認。                                                                                                                 |
| `@effect/ui-devtools`、`@effect/ui-opentui`                     | `4.2.0`        | npm 上の公開版を確認。                                                                                                                           |

旧 `@effect/ui` リポジトリはアーカイブ済み。4.2 の UI API は unstable とされているため、比較は完全固定版で実行し、更新時にシナリオを再実行する。 [Effect 4.2 リリースノート](https://effect.website/blog/releases/effect/42) · [公式プレビュー](https://effect.website/blog/effect-ui) · [旧実装](https://github.com/Effect-TS/ui)

## 同じサービスでの比較

両案に同じサービスを Layer で提供し、再送信と検索の順序逆転を再現するため、キャンセル後も到着を制御できる通信を模した。件数は各テスト内での観測値。短時間の処理の性能や実通信の信頼性は測定していない。

| シナリオ                                        | React + Effect                                                                                                         | Effect UI の HTML host                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Enter を連続で押す                              | 1 回開始。送信ハンドラーが実行中の要求を同期的に確認                                                                   | 1 回開始。`update` が処理中の Model を確認                                           |
| 中断直後に再送信し、古い成功応答を後から返す    | 古い成功による上書き 0 回。新しい業務エラーを入力欄に関連付け、入力とフォーカスを保持                                  | 同じ結果。Command を中断し、完了メッセージは要求 ID で照合                           |
| 遅い検索の直後に速い検索を送る                  | 2 応答が逆順で到着。古い検索による上書き 0 回                                                                          | 同じ結果。Command の `switch` が古い実行を中断                                       |
| 型付きの検索失敗後に同じ条件で再試行            | 開始 1 回追加で成功し、フォーカスは再試行ボタンに残る。成功後の再試行操作では開始 0 回                                 | 同じ結果。`Retried` を `update` が再試行可能な失敗のときだけ受理                     |
| 検索中にキャンセル、再実行して再マウント        | 各操作後に実行中 Fiber 0 件。遅れて届いた結果で初期状態が変わらない                                                    | 同じ結果。中断または host の Scope 終了で処理を解放                                  |
| Portal で開いた Dialog を Esc で閉じる          | 入力へ初期フォーカス、トリガーへ復帰。閉じた後の実行中 Fiber 0 件                                                      | 同じ結果。外側の Portal とフォーカス制御は React / Base UI が所有                    |
| Dialog を開き直して保存に失敗し、修正して再送信 | 入力・エラー・フォーカスを保持。前回の応答では閉じず、修正後の保存成功で閉じてトリガーへ復帰。成功を Dialog の外に表示 | 同じ結果。`update` が現在の要求の成功を受理したときにだけ、Command が React 側へ通知 |
| 初期 HTML の hydration                          | React が保存フォームの既存 DOM を再利用。復旧エラー 0 件                                                               | 公式 `ssr` が保存・検索モデルをテスト環境で adopt                                    |

両レシピとも常駐の Subscription は作らない。実行中 Fiber は各要求の開始と Effect の finalizer で計測し、通信応答の到着とは別に確認した。開発ビルドでは StrictMode の初回セットアップが 2 回、再マウント後の累計が 4 回になることも確認した。

2026-12-03 に、基点 `a541992ec2c3b053b497e4c207cad6245d617f91` と検索の再試行を加えた作業ツリーで `effect-recipes.spec.ts` を再実行した。Playwright 1.64.1 / macOS 27.0 arm64 で、Chromium 156 のライト・ダークは通常ビルド 22 件、開発ビルド 22 件が通過した。WebKit 27.2 のライト・ダークは 22 件が通過した。再試行の guard を外した fixture では、成功後の再試行操作で開始回数が 2 から 4 に増えて失敗することを確認した。Firefox 157 は起動時に `Could not find profile folder` が出たため未検証。

以下の 2 段落は基点 `91dc8fe5d0a7b8265f3d43a2e77bcf306b84936b` の作業ツリーでの記録で、再試行の追加後は再実行していない。再試行ボタンを加えた検索例の幅 320 CSS px での表示は未検証。ビルド済みの日英ドキュメントからは、保存・Dialog 編集・検索の 6 例を幅 320 CSS px の Chromium で操作し、横方向にはみ出さないことを確認した。

Chromium 全体テストは 578 件通過し、Context Menu のキー操作 8 件と Drawer のタッチ操作 2 件は同じ環境で基点のコードでも失敗した。全体テストのローカル成果物は `playwright-report/index.html` と `test-results/browser-evidence.json` にあり、後者が記録した実行時のソースハッシュは `8fc9a42926c7b74b2734a9dc059ba68d49f60befe170a999ce89da2557deef51`。配布物は、Effect を含まない依存ツリーで React 18・19 の型チェック、SSR、Vite ビルドを通過した。

公式ランタイムでは React が空の DOM 境界を描画し、その中にマウントごとのコンテナーを作る。Effect UI は内側だけを所有し、React の破棄時にスコープを閉じる。Base UI の Dialog は React の Portal として動作する。SSR の検査は描画系ごとに独立した初期 HTML で行った。1 本の SSR レスポンスで 2 つの描画系を統合する構成とリクエスト間の分離、購読・キャッシュ共有、支援技術の発話、実バックエンドは未検証。 [Renderer のホスト契約](https://effect.website/docs/v4/api/effect/ui/Renderer) · [公式 SSR 検証 API](https://effect.website/docs/v4/api/effect/ui/html/testing/Ssr)

## 再実行

```sh
pnpm exec playwright test effect-recipes.spec.ts --reporter=list
NODE_ENV=development pnpm exec playwright test effect-recipes.spec.ts --reporter=list
pnpm exec playwright test -c playwright.cross-browser.config.ts effect-recipes.spec.ts --reporter=list
```

`tests/browser/effect-recipes.spec.ts` が保存、検索、Dialog、hydration の期待値を確認する。配布物の検証は `scripts/verify-react-package.mjs` を使い、隔離した npm インストールで Effect が依存ツリーに入らないことと、React 18・19 の型チェック、SSR、Vite ビルドを確認する。
