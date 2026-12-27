## Context

`Field` は Base UI の Field を部品として公開しており、ラベルや説明の有無は利用者の組み立てに任されている。部品の型を厳しくすると、正しい独自レイアウトを壊す。

## Goals / Non-Goals

Goals: ラベルの欠落と、生成した関連付けと競合する指定を型で拒否する 1 行入力の入口を追加する。Base UI の ID 生成、バリデーション、無効化、フォームの挙動を保つ。

Non-Goals: 複数行入力（引き続き `Field` + `Textarea` を使う）。数値・日付・選択肢・ファイルなど 1 行テキスト以外の入力。既存の `Field`・`Input`・`Textarea` の変更。

## Decisions

- `Field.Root`・`Field.Label`・`Field.Description`・`Field.Error` と Base UI の Input を内部で組み立てる。ID、`for`、`aria-labelledby`、`aria-describedby` は Base UI が生成する。
- `label` は必須の `string` とし、可視ラベルと名前を兼ねる。`description` は書式やリンクを含められるよう `ReactNode` とする。
- `errorMessage` は `string` とする。空白以外を含む文字列のときだけ `invalid` を設定し、`Field.Error` に表示する。省略・空文字・空白のみはエラーなしとして扱い、`required` など Base UI 自身の検証は維持する。
- `type` は 1 行テキストを描画する `text`・`email`・`password`・`search`・`tel`・`url` に限る。既定値は `text`。`size` は `Input` のサイズを再利用し、既定値は `md`。
- `value` と `defaultValue` は判別共用体で同時指定を拒否する。
- `aria-label`・`aria-labelledby`・`aria-describedby`・`aria-errormessage`・`aria-invalid`・`children`・`render` は省略可能な `never` メンバーとし、スプレッドやラッパー型経由の指定も拒否する。`render` は入力要素を置き換えると生成した関連付けが失われるため拒否する。
- `ref` は入力要素を指し、`className`・`style`・Lism Props はフィールドのコンテナに適用する。

## Risks / Trade-offs

- 空白のみの動的な `label` は型で防げないため、開発時の警告にとどまる。
- サーバー描画の HTML ではラベルの関連付けは済んでいるが、説明文とエラー文の `aria-describedby` はハイドレーション後に Base UI が付与する。
- 型の契約は pack 後の配布型で検証するが、文言・翻訳・スクリーンリーダー出力は手動確認（`text-field.manual-output`）に残る。
