## Context

`IconButton`・`TextField`・`ConfirmDialog` は「必要な情報を必須の Props にし、競合する Props を optional の `never` で拒否する」型の作り方を確立している。`ConfirmDialog` は `trigger` と制御された `open` の判別可能な union で開く手段を必須にしている。

## Goals / Non-Goals

Goals: 文字付きの操作で、文字の付け忘れと装飾アイコンが名前になることを型で防ぐ。確認以外のダイアログで、タイトルと閉じる手段の付け忘れを型で防ぐ。配布型と実ブラウザーで契約を検証する。

Non-Goals: `Button` の `children` の必須化（v2 の判断）、`Dialog` パーツの厳格化、ダイアログの多段の配置やサイズの variant。

## Decisions

- `Button` を変えず `ActionButton` を追加する（メンテナーと 2026-12-19 に決定）。`label` は `string` とし、テキストとして描画する。`aria-label` は付けない（見える文字が名前）。アイコンは前後の 2 つの枠に分け、指定がないときは枠を描画しない。
- `Dialog` パーツを変えず `TitledDialog` を追加する（同日に決定）。閉じるボタンは必須の `closeLabel` で描画し、`actions` はその後ろに並べる（`ConfirmDialog` のキャンセル→確定の順と揃える）。`description` は指定したときだけ Description を描画し、参照切れの `aria-describedby` を作らない。
- 開く手段は `ConfirmDialog` と同じ union とし、`open` と `defaultOpen` の同時指定、`onOpenChange` のない `open` を型で拒否する。
- 開発時の診断は既存のものを使う（`ActionButton` は名前の取得元の確認、`TitledDialog` は `Dialog.Popup` の名前の確認）。

## Risks / Trade-offs

`trigger`・`actions`・本文に渡す要素の意味は型で保証できない。ブラウザーの見た目は Button と同じ CSS に依存するため、専用の操作領域・フォーカスの実測ルールは追加しない。manifest の公開コンポーネント一覧のテスト本体が変わるため、AEL の verifier pin の更新に人による確認が要る。
