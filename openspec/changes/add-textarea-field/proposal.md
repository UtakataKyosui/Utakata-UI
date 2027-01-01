## Why

#174 の [AI DX] 方針の続きとして、複数行の入力欄もラベルなしで書けないようにする。`TextField` は 1 行入力に限っており、複数行では引き続き `Field` + `Textarea` を組み立てる必要があった。管理者の判断（TextField の複数行入力は別部品にする）に沿って、同じ書き方の入口を追加する。

## What Changes

- 公開 export に `TextareaField` コンポーネントと `TextareaFieldProps` 型を追加する（ルートと `/components` サブパス）。
- 文字列の `label` を必須にし、`description`・`errorMessage`・`rows`・`maxLength`・`size`・`value` または `defaultValue` を任意で受け取る。
- `aria-label`・`aria-labelledby`・`aria-describedby`・`aria-errormessage`・`aria-invalid`・`children`・`render` を型で拒否する。
- manifest、品質ルール、テスト、日英の作例とドキュメント、AEL の所有を同時に更新する。

## Capabilities

### New Capabilities

- `textarea-field` — ラベル必須の複数行テキスト入力。名前・説明・エラーの関連付けをコンポーネントが生成する。

### Modified Capabilities

なし。

## Impact

公開 export の追加のみで、破壊的変更はない。`TextField`・`Field`・`Textarea` は変更しない。

アクセシビリティでは、WCAG 2.2 の 1.3.1、2.5.3、3.3.1、3.3.2、4.1.2 に関わる構造（可視ラベルによる名前、説明文とエラー文の関連付け、`aria-invalid`）をコンポーネントが生成する。ラベル・必須表示・文字数の上限・エラー文の文言、翻訳、拡大表示やスクリーンリーダーでの出力確認は利用者が担う。
