## ADDED Requirements

### Requirement: ラベルを必須とする

`TextareaField` は文字列の `label` を必須とし、可視ラベルとして描画してtextareaの名前に関連付けなければならない（SHALL）。

#### Scenario: ラベルを指定する

- **WHEN** 利用者が `label="Message"` を指定して `TextareaField` を描画する
- **THEN** 可視ラベルがtextareaに関連付けられ、textareaのアクセシブルな名前が "Message" になる

#### Scenario: ラベルを省略する

- **WHEN** 利用者が `label` を省略するか、文字列以外の `label` を指定する
- **THEN** 型検査が失敗する

### Requirement: 説明文とエラー文を関連付ける

`TextareaField` は `description` をtextareaの説明として関連付け、空白以外を含む `errorMessage` を受け取ったときはtextareaを無効な状態にしてエラー文を関連付けなければならない（SHALL）。

#### Scenario: 説明文を指定する

- **WHEN** 利用者が `description` を指定する
- **THEN** 説明文がtextareaの下に表示され、`aria-describedby` でtextareaに関連付けられる

#### Scenario: エラー文を指定する

- **WHEN** 利用者が空白以外を含む `errorMessage` を指定する
- **THEN** textareaに `aria-invalid` が設定され、エラー文が表示されてtextareaに関連付けられる

#### Scenario: エラー文が空である

- **WHEN** `errorMessage` を省略するか、空文字または空白のみを指定する
- **THEN** エラーなしとして扱い、`required` などの Base UI の検証は引き続き機能する

### Requirement: 複数行の入力値を受け付ける

`TextareaField` は改行を含む値をそのまま受け渡し、`rows` と `maxLength` をネイティブの textarea に渡し、`size` に `Textarea` と同じサイズを受け付け、`value` と `defaultValue` のどちらか一方だけを受け付けなければならない（SHALL）。

#### Scenario: 既定値で描画する

- **WHEN** 利用者が `rows` と `size` を省略する
- **THEN** `rows="3"` で `md` サイズの textarea が描画される

#### Scenario: 改行を含む値を入力する

- **WHEN** 利用者が改行を含む値を入力してフォームを送信する
- **THEN** `onValueChange`・`onChange` とフォームの送信値に改行がそのまま含まれる

#### Scenario: 制御値と初期値を同時に指定する

- **WHEN** 利用者が `value` と `defaultValue` を同時に指定する
- **THEN** 型検査が失敗する

### Requirement: 生成した関連付けと競合する Props を拒否する

`TextareaField` の公開 Props は `aria-label`・`aria-labelledby`・`aria-describedby`・`aria-errormessage`・`aria-invalid`・`children`・`render` を型で拒否しなければならない（SHALL）。

#### Scenario: 競合する Props を直接またはスプレッドで渡す

- **WHEN** 利用者がこれらの Props を JSX で直接、スプレッドで、または `TextareaFieldProps` を使うラッパー経由で渡す
- **THEN** 型検査が失敗する

### Requirement: 1 行入力は対象外とする

`TextareaField` は複数行入力だけを描画し、1 行入力は `TextField` に委ねなければならない（SHALL）。

#### Scenario: 1 行の入力が必要になる

- **WHEN** 利用者が 1 行のテキスト入力を作る
- **THEN** `TextareaField` ではなく `TextField` を使う
