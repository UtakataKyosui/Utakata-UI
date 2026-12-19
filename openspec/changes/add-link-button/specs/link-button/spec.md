## ADDED Requirements

### Requirement: ページ移動はネイティブのリンクとして描画する

`LinkButton` は必須の `href` を持つネイティブの `a` 要素を描画し、Button と同じ `variant` と `size` の見た目を適用しなければならない（SHALL）。表示文字の `children` は必須とし、アクセシブルな名前にしなければならない（SHALL）。

#### Scenario: 利用者が LinkButton を描画する

- **WHEN** 利用者が `href` と表示文字を渡して `LinkButton` を描画する
- **THEN** 要素は link の役割を持つ `a` であり、`href` と表示文字の名前を持ち、指定した variant と size のクラスを持つ

#### Scenario: href または表示文字を省略する

- **WHEN** 利用者が `href` または `children` を渡さずに `LinkButton` を使う
- **THEN** TypeScript の型検査が失敗する

#### Scenario: aria-label が表示文字を含まない

- **WHEN** 開発時に、`aria-label` または `aria-labelledby` による名前が表示文字を含まない `LinkButton` を描画する（大文字小文字と空白の違いは無視する）
- **THEN** 名前と表示文字を示し、表示文字で始めるよう案内する警告をコンソールに出す（WCAG 2.5.3）

#### Scenario: aria-label が表示文字で始まる

- **WHEN** 開発時に、表示文字を含む `aria-label` を付けた `LinkButton` を描画する
- **THEN** 警告を出さない

### Requirement: ボタン専用の Props を型で拒否する

`LinkButtonProps` は `type`、`disabled`、`aria-disabled`、`form`、`formAction`、`formEncType`、`formMethod`、`formNoValidate`、`formTarget`、`name`、`value`、`role` を、直接指定・spread・`LinkButtonProps` を受け取るラッパーのいずれでも拒否しなければならない（SHALL）。描画された要素は button の役割やボタンの属性を持ってはならない（SHALL NOT）。

#### Scenario: 無効状態を付けようとする

- **WHEN** 利用者が `disabled` または `aria-disabled` を `LinkButton` に渡す
- **THEN** TypeScript の型検査が失敗する

#### Scenario: spread でボタンの Props を渡す

- **WHEN** 利用者が `type` や `disabled` を含むオブジェクトを `LinkButton` に spread する
- **THEN** TypeScript の型検査が失敗する

#### Scenario: 計測のためにクリックを扱う

- **WHEN** 利用者が `href` とともに `onClick` を渡してリンクをクリックする
- **THEN** `onClick` が実行され、要素はリンクのまま `href` を保つ

### Requirement: 新しいタブで開くリンクに noopener を付ける

`target="_blank"` のとき、`LinkButton` は `rel` に `noopener` を含めなければならず（SHALL）、利用側が渡したほかの `rel` の値を保たなければならない（SHALL）。

#### Scenario: rel を指定して新しいタブで開く

- **WHEN** 利用者が `target="_blank"` と `rel="noreferrer"` を渡す
- **THEN** 描画された `rel` は `noreferrer noopener` になる

#### Scenario: 同じタブで開く

- **WHEN** 利用者が `target` を指定せずに `rel="next"` を渡す
- **THEN** 描画された `rel` は `next` のまま変わらない

### Requirement: 配布型と実ブラウザーで契約を検証する

Quality CI は pack 後の配布型で `LinkButton` の正例と負例を検証し、宣言を弱めた既知の不正例で負例が検出できることを確認しなければならない（SHALL）。Chromium のライト・ダークで、全 variant と size の操作領域、フォーカスリング、強制配色のアウトラインを検証しなければならない（SHALL）。

#### Scenario: 配布型の契約が弱まる

- **WHEN** 配布された宣言で `href` が optional になるか `disabled` が受け付けられる
- **THEN** 配布物の検証が失敗する

#### Scenario: フォーカス表示が失われる

- **WHEN** CSS が `LinkButton` のフォーカスリングを消す
- **THEN** ブラウザー検証の `link-button.focus-visible` が失敗する
