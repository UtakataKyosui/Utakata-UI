## Context

`@utakata-ui/react` は `tsc` でファイルごとに `dist/` へ出力し、`exports` は `.`・`./styles.css`・`./manifest` だけだった。ルートの `index.ts` は各コンポーネントのファイルから直接再 export しており、docs の registry・リファレンス生成と公開 API の JSDoc 棚卸しは `index.ts` の文面や型情報を読む。#326・#329・#330 などのコンポーネント追加 PR も `index.ts` に export を足している。

## Goals / Non-Goals

Goals: `/components` と `/hooks` の入口を追加する。ルートとの互換性を保ち、どの入口から読み込んでも同じ宣言・同じコンテキストにする。フックだけの読み込みでコンポーネントをバンドルしない。pack 後の配布物で検証する。

Non-Goals: ルートからの export の削除や移動、`useAccessibilityRef`・`useFormResetKey` の新規公開、公開フック用の metadata・MCP・Docs の専用ページ、別 npm パッケージへの分割。

## Decisions

- ルートの `index.ts` は書き換えず、2 つの barrel はそれぞれ実装ファイルから直接再 export する。ルートを barrel 経由にすると docs の registry と `index.ts` を読む生成処理の前提が変わり、他の PR とも衝突するため。barrel 同士の相互 import はしない。
- 3 つの入口の一致はテストで守る。単体テストは「ルートの export ＝ `/components` ∪ `/hooks` ∪ ルート専用（manifest・品質ルール・`matchRequest`）」「同名の export は同じ実体」「manifest の全コンポーネントが `/components` にある」を確認する。コンポーネントを追加した PR が `/components` への追加を忘れると、このテストが失敗する。
- `useToastManager` は Base UI の `Toast.useToastManager` をそのまま再公開する（Utakata-UI 独自の引数・戻り値は持たない）。`toastManager.ts` に切り出し、`Toast.tsx` からも再 export する。Base UI のコンテキストは `@base-ui/react` 側にあるため、入口を混ぜても分裂しない。
- `useSidebar` は既にルートから公開されているフックなので `/hooks` にも含める。コンテキストと一緒に `sidebarState.ts` へ切り出し、`Sidebar.tsx` と `/hooks` が同じコンテキストのオブジェクトを使う。戻り値の型名は新たに公開しない（`ReturnType<typeof useSidebar>` で参照できる）。
- `/components` には Lism CSS のレイアウト用コンポーネント（`Box` など）とスタイル用の型、各 variant・size の型も含める。Props の一部として利用者が使うため。
- 2 つの barrel には `'use client'` を付けない。ルートの `index.ts` と同じく、`'use client'` は各実装モジュールが持つ。

## フックの分類（#195 の棚卸し）

| フック                                                             | 分類                         | 理由                                                                                                     |
| ------------------------------------------------------------------ | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `useToastManager`                                                  | 公開済み → `/hooks` とルート | 既存の公開 API。Base UI の再公開で、`Toast.Provider` の内側で使う                                        |
| `useSidebar`                                                       | 公開済み → `/hooks` とルート | 既存の公開 API。`Sidebar.Provider` の内側で使い、外では例外を投げる                                      |
| `useAccessibilityRef`                                              | 内部のまま（公開候補）       | 入力に内部コンポーネント名が含まれ、公開契約（引数名・既定値・本番での挙動）の決定が要る。別の変更で扱う |
| `useFormResetKey`                                                  | 内部のまま（公開候補）       | Base UI の form.reset 補正専用で、外部で有効な契約かの調査が要る。別の変更で扱う                         |
| Calendar・DatePicker・Resizable・Chart・Item・Sidebar の内部フック | 内部のまま                   | 各コンポーネントの内部状態に結び付いており、単独で使う用途がない                                         |

## Risks / Trade-offs

`/components` の export 一覧はルートと二重に書くため、追加忘れが起こりうる。単体テストと配布物の検証で検出する。`#326`・`#329`・`#330` が先にマージされた場合、この PR を更新して `/components` に追加する（逆の順なら各 PR 側で追加する）。

AEL の所有範囲（`.ael/`）を変えるため、人による確認が必要。公開 API の JSDoc 棚卸し（#177）はルートだけを対象にしており、`/components`・`/hooks` は同じ宣言なので現時点では漏れはないが、棚卸しの対象をサブパスへ広げる作業は残る。
