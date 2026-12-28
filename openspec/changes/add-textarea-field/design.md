## Context

`TextField` は 1 行入力の入口で、複数行は Non-Goal としていた。管理者は「TextField に複数行を足す」「`Field` + `Textarea` のまま」「別部品を追加する」から、別部品の追加を選んだ。

## Goals / Non-Goals

Goals: `TextField` と同じ Props・同じ型の制約を持つ複数行入力の入口を追加する。Base UI の ID 生成、バリデーション、無効化、フォームの挙動と、既存の `ui-textarea` の見た目を保つ。

Non-Goals: `TextField` への `multiline` の追加、自動で高さが伸びる入力、文字数カウンターの表示、既存の `Field`・`Textarea` の変更。

## Decisions

- `TextField` に `multiline` を足さない。1 つの型に 1 行用の `type` と複数行用の `rows` が混ざり、型で組み合わせを防げなくなるため。LinkButton と同じく、役割ごとに入口を分ける。
- `Field.Root`・`Field.Label`・`Field.Description`・`Field.Error` と、ネイティブの textarea を描画する Base UI の `Field.Control` を内部で組み立てる。
- `label`・`description`・`errorMessage`・`value`/`defaultValue` の扱いは `TextField` と同じにする。`rows` の既定値は `Textarea` と同じ 3、`size` は `Textarea` のサイズを再利用する。
- 同じ ARIA 属性・`children`・`render` を省略可能な `never` メンバーで拒否する。
- `ref` は textarea を指し、`className`・`style`・Lism Props はフィールドのコンテナに適用する。

## Risks / Trade-offs

- `maxLength` の上限を見える文字で伝えることは型で確認できないため、ドキュメントと manifest で求める。
- 空白のみの動的な `label` は開発時の警告にとどまる。文言・翻訳・スクリーンリーダー出力は手動確認（`textarea-field.manual-output`）に残る。
