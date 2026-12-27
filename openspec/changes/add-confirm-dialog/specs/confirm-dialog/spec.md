## ADDED Requirements

### Requirement: 名前・説明・操作ラベルを必須にする

ConfirmDialog は `title`、`description`、`confirmLabel`、`cancelLabel`、`confirmErrorMessage`、`onConfirm` を必須の props としなければならない（SHALL）。`children`、`aria-label`、`aria-labelledby`、`aria-describedby` は型で拒否しなければならない（SHALL）。開いたダイアログは `role="alertdialog"` として `title` で名前付けられ、`description` で説明されなければならない（SHALL）。

#### Scenario: 必須の props が欠ける

- **WHEN** 利用者が `title`、`description`、`confirmLabel`、`cancelLabel`、`confirmErrorMessage`、`onConfirm` のいずれかを省くか、`children` や名前付け ARIA 属性を渡す
- **THEN** 型検査が失敗する

#### Scenario: ダイアログが開く

- **WHEN** 必須の props を渡した ConfirmDialog が開く
- **THEN** `title` を名前、`description` を説明とする `alertdialog` が表示され、Cancel と確定ボタンにそれぞれ `cancelLabel` と `confirmLabel` が表示される

### Requirement: 非制御モードと制御モード

ConfirmDialog は `trigger` で開く非制御モードと、`open` と `onOpenChange` による制御モードを提供しなければならない（SHALL）。`trigger` も `open` もない組み合わせ、`onOpenChange` のない `open`、制御モードでの `defaultOpen` は型で拒否しなければならない（SHALL）。

#### Scenario: 非制御で開く

- **WHEN** 利用者が `trigger` を押す
- **THEN** ダイアログが開き、閉じた後はフォーカスがトリガーに戻る

#### Scenario: 制御モードで閉じる

- **WHEN** 制御モードで Cancel、Escape、または確定の成功によりダイアログが閉じようとする
- **THEN** ConfirmDialog は自分で閉じず、最新の `onOpenChange` を `false` で呼び、`open` の更新を待つ

### Requirement: 開閉で確定しない

ダイアログを開いたときフォーカスは Cancel に移らなければならない（SHALL）。開く操作、Cancel、Escape は `onConfirm` を呼んではならない（SHALL NOT）。外側の押下でダイアログを閉じてはならない（SHALL NOT）。

#### Scenario: Cancel または Escape で閉じる

- **WHEN** 利用者が Cancel を押すか Escape を押す
- **THEN** `onConfirm` は呼ばれずにダイアログが閉じ、フォーカスがトリガーに戻る

### Requirement: 保留中の確定を守る

`onConfirm` が Promise を返したとき、ConfirmDialog はそれが決着するまで再実行を止め、確定ボタンを `aria-disabled` のままフォーカス可能に保ち、Cancel と Escape で閉じてはならない（SHALL）。`pendingLabel` があれば確定ボタンにその文言を表示しなければならない（SHALL）。

#### Scenario: 保留中に再度押す

- **WHEN** Promise の保留中に利用者が確定ボタンを再度押すか、Cancel か Escape を押す
- **THEN** `onConfirm` は再び呼ばれず、ダイアログは開いたままでフォーカスは確定ボタンに残る

#### Scenario: 保留中に所有者が onOpenChange を差し替える

- **WHEN** 制御モードの所有者が保留中に新しい `onOpenChange` で再描画し、その後 Promise が解決する
- **THEN** 新しい `onOpenChange` が `false` で呼ばれ、古いハンドラーは呼ばれない

### Requirement: 成功で閉じ、失敗で開いたままにする

Promise が解決するか `onConfirm` が同期的に正常終了したら、ダイアログは閉じなければならない（SHALL）。Promise が拒否されるか `onConfirm` が同期的に throw したら、ダイアログは開いたまま `confirmErrorMessage` を `role="alert"` 要素に表示しなければならない（SHALL）。

#### Scenario: 確定が失敗する

- **WHEN** `onConfirm` の Promise が拒否される
- **THEN** ダイアログは開いたまま `role="alert"` に `confirmErrorMessage`（関数なら投げられた値から生成した文言）が表示され、確定ボタンは再び操作可能になる

#### Scenario: 失敗後に再確定して成功する

- **WHEN** 利用者が失敗後に確定ボタンを押し、Promise が解決する
- **THEN** エラー表示が消えてダイアログが閉じ、フォーカスがトリガーに戻る

#### Scenario: 再び開く

- **WHEN** 失敗を表示したまま閉じたダイアログを再び開く
- **THEN** 以前のエラーメッセージは表示されない

### Requirement: 確定ボタンの見た目

ConfirmDialog は `variant` で確定ボタンの見た目を `solid`（既定）か `destructive` に切り替えなければならない（SHALL）。

#### Scenario: 破壊的な操作

- **WHEN** 利用者が `variant="destructive"` を渡す
- **THEN** 確定ボタンが destructive の見た目で描画され、それ以外の値は型で拒否される
