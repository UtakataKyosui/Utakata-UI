## ADDED Requirements

### Requirement: タイトルと閉じる手段を必須にする

`TitledDialog` は必須の文字列 `title` を Dialog の Title として描画し、ダイアログの名前にしなければならない（SHALL）。必須の `closeLabel` を文言とする閉じるボタンと、必須の本文を描画しなければならない（SHALL）。`description` を渡した場合だけ Description を描画しなければならない（SHALL）。

#### Scenario: 説明付きで開く

- **WHEN** 利用者が `title`・`description`・`closeLabel`・本文を渡したダイアログを開く
- **THEN** `role="dialog"` は `title` を名前、`description` を説明として公開し、閉じるボタンは `closeLabel` の名前を持つ

#### Scenario: title を省略する

- **WHEN** 利用者が `title` を渡さずに `TitledDialog` を使う
- **THEN** TypeScript の型検査が失敗する

### Requirement: 開く手段を型で必須にする

`TitledDialogProps` は `trigger` または制御された `open` と `onOpenChange` の組を必須とし、`onOpenChange` のない `open`、`open` と `defaultOpen` の同時指定を拒否しなければならない（SHALL）。`aria-label`、`aria-labelledby`、`aria-describedby`、`role` は直接指定・spread・ラッパー経由のいずれでも拒否しなければならない（SHALL）。

#### Scenario: 開く手段がない

- **WHEN** 利用者が `trigger` も `open` も渡さない
- **THEN** TypeScript の型検査が失敗する

### Requirement: フォーカスを閉じ込め、閉じたときに戻す

キーボードで開くとフォーカスはポップアップ内に移り、Tab と Shift+Tab はポップアップ内にとどまり、Escape と閉じるボタンはダイアログを閉じてフォーカスをトリガー（または `finalFocus`）に戻さなければならない（SHALL）。

#### Scenario: Escape で閉じる

- **WHEN** 利用者が実ブラウザーで開いたダイアログで Escape を押す
- **THEN** ダイアログが閉じ、フォーカスがトリガーに戻る
