## Why

#174 の [AI DX] 方針として、ラベルのない入力欄を型で書けないようにする。`Field` + `Input` の組み合わせでは `Field.Label` の存在や説明文・エラー文の関連付けを型で要求できないため、ラベルを Props で受け取り構造を自動生成する入口を追加する。

## What Changes

- 公開 export に `TextField` コンポーネントと `TextFieldProps`・`TextFieldType` 型を追加する。
- 文字列の `label` を必須にし、`description`・`errorMessage`・`type`・`size`・`value` または `defaultValue` を任意で受け取る。
- `aria-label`・`aria-labelledby`・`aria-describedby`・`aria-errormessage`・`aria-invalid`・`children`・`render` を型で拒否する。
- manifest、品質ルール、テスト、日英の作例とドキュメント、AEL の所有を同時に更新する。

## Capabilities

### New Capabilities

- `text-field` — ラベル必須の 1 行テキスト入力。名前・説明・エラーの関連付けをコンポーネントが生成する。

### Modified Capabilities

なし。

## Impact

公開 export の追加のみで、破壊的変更はない。`Field`・`Input`・`Textarea` は変更しない。

アクセシビリティでは、WCAG 2.2 の 1.3.1 情報及び関係性、2.5.3 ラベルを含む名前、3.3.1 エラーの特定、3.3.2 ラベル又は説明、4.1.2 名前・役割・値に関わる構造（可視ラベルによる名前、説明文とエラー文の関連付け、`aria-invalid`）をコンポーネントが生成する。ラベル・必須表示・エラー文の文言、翻訳、`autoComplete` の指定、拡大表示やスクリーンリーダーでの出力確認は利用者が担い、完成した画面で検証する。
