## ADDED Requirements

### Requirement: ラベルを必須とする

`TextField` は文字列の `label` を必須とし、可視ラベルとして描画して入力要素の名前に関連付けなければならない（SHALL）。

#### Scenario: ラベルを指定する

- **WHEN** 利用者が `label="Email"` を指定して `TextField` を描画する
- **THEN** 可視ラベルが入力要素に関連付けられ、入力要素のアクセシブルな名前が "Email" になる

#### Scenario: ラベルを省略する

- **WHEN** 利用者が `label` を省略するか、文字列以外の `label` を指定する
- **THEN** 型検査が失敗する

### Requirement: 説明文とエラー文を関連付ける

`TextField` は `description` を入力要素の説明として関連付け、空白以外を含む `errorMessage` を受け取ったときは入力要素を無効な状態にしてエラー文を関連付けなければならない（SHALL）。

#### Scenario: 説明文を指定する

- **WHEN** 利用者が `description` を指定する
- **THEN** 説明文が入力要素の下に表示され、`aria-describedby` で入力要素に関連付けられる

#### Scenario: エラー文を指定する

- **WHEN** 利用者が空白以外を含む `errorMessage` を指定する
- **THEN** 入力要素に `aria-invalid` が設定され、エラー文が表示されて入力要素に関連付けられる

#### Scenario: エラー文が空である

- **WHEN** `errorMessage` を省略するか、空文字または空白のみを指定する
- **THEN** エラーなしとして扱い、`required` などの Base UI の検証は引き続き機能する

### Requirement: 1 行テキストの入力値を受け付ける

`TextField` は `type` に `text`・`email`・`password`・`search`・`tel`・`url` だけを受け付け、`size` に `Input` と同じサイズを受け付け、`value` と `defaultValue` のどちらか一方だけを受け付けなければならない（SHALL）。

#### Scenario: 既定値で描画する

- **WHEN** 利用者が `type` と `size` を省略する
- **THEN** `type="text"` で `md` サイズの入力欄が描画される

#### Scenario: 制御値と初期値を同時に指定する

- **WHEN** 利用者が `value` と `defaultValue` を同時に指定するか、1 行テキスト以外の `type` を指定する
- **THEN** 型検査が失敗する

### Requirement: 生成した関連付けと競合する Props を拒否する

`TextField` の公開 Props は `aria-label`・`aria-labelledby`・`aria-describedby`・`aria-errormessage`・`aria-invalid`・`children`・`render` を型で拒否しなければならない（SHALL）。

#### Scenario: 競合する Props を直接またはスプレッドで渡す

- **WHEN** 利用者がこれらの Props を JSX で直接、スプレッドで、または `TextFieldProps` を使うラッパー経由で渡す
- **THEN** 型検査が失敗する

### Requirement: 複数行入力は対象外とする

`TextField` は 1 行入力だけを描画し、複数行入力は `Field` と `Textarea` の組み合わせに委ねなければならない（SHALL）。

#### Scenario: 複数行の入力が必要になる

- **WHEN** 利用者が複数行のテキスト入力を作る
- **THEN** `TextField` ではなく `Field` と `Textarea` を組み合わせて使う
