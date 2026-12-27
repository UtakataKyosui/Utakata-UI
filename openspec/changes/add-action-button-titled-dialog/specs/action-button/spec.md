## ADDED Requirements

### Requirement: 見える文字を名前にする

`ActionButton` は必須の文字列 `label` を見える文字として描画し、ネイティブのボタンのアクセシブルな名前にしなければならない（SHALL）。`startIcon` と `endIcon` は `aria-hidden` の要素で包み、名前に含めてはならない（SHALL NOT）。

#### Scenario: アイコン付きで描画する

- **WHEN** 利用者が `label` と `startIcon` を渡して `ActionButton` を描画する
- **THEN** ボタンの名前は `label` の文字だけであり、アイコンは支援技術から隠れる

#### Scenario: label を省略する

- **WHEN** 利用者が `label` を渡さずに `ActionButton` を使う
- **THEN** TypeScript の型検査が失敗する

### Requirement: 名前を競合させる Props を型で拒否する

`ActionButtonProps` は `children`、`aria-label`、`aria-labelledby`、`isIconOnly`、`isSquare` を、直接指定・spread・`ActionButtonProps` を受け取るラッパーのいずれでも拒否しなければならない（SHALL）。

#### Scenario: aria-label を spread する

- **WHEN** 利用者が `aria-label` を含むオブジェクトをラッパー経由で渡す
- **THEN** TypeScript の型検査が失敗する

### Requirement: 配布型で契約を検証する

Quality CI は pack 後の配布型で `ActionButton` の正例と負例を検証し、`label` を optional にした既知の不正例で負例が検出できることを確認しなければならない（SHALL）。

#### Scenario: 配布型の契約が弱まる

- **WHEN** 配布された宣言で `label` が optional になる
- **THEN** 配布物の検証が失敗する
