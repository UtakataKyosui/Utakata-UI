# 変更履歴

`@utakata-ui/react` の利用者に影響する変更を、公開した版ごとに記録します。1.1.0 以前の変更は記録していません。

## 未公開

### 追加

- CLI `utakata-ui` を同梱しました。`pnpm exec utakata-ui info`（npm では `npm exec --no -- utakata-ui info`）のように、別パッケージを追加せずに使えます。コマンド、設定形式、終了コードは `@utakata-ui/cli` 0.3.1 と同じです。
  - CLI の実行には Node.js 22 以降が必要です。コンポーネントの対応環境、依存、公開 import は変わりません。
  - `@utakata-ui/cli` を依存に追加している場合は、先に削除してください。両方が同じ `utakata-ui` コマンドを提供します。

## 1.2.1

部品の動作、見た目、型は変わりません。

### 変更

- 同梱の AI エージェント向け Skill を約40KB から約9KB に減らしました。部品の選び方と利用者の責任に絞り、部品ごとの詳細は型定義の説明と `dist/USAGE.md` を読むように案内します。
- Skill に、同梱元のパッケージの版を記載しました。エージェントが読んでいる Skill が、インストール済みの版と同じかを確認できます。
- Skill だけに書いていた注意点を、`Calendar`・`Combobox`・`NavigationMenu` など16部品の型定義の説明に移しました。

## 1.2.0

### 更新時に確認すること

型の制約を追加したため、1.1.0 で通っていたコードが型エラーになることがあります。

- `Toast.Close`、`Combobox.Trigger`、`Combobox.Clear` で `aria-label` と `aria-labelledby` を省略できるのは、`children` が文字列と数値だけのときになりました。`{name}を閉じる` のように並べた書き方も使えます。
  - アイコンなどの要素や、`ReactNode` 型の値、値がない可能性のある変数を渡す場合は、`aria-label` か `aria-labelledby` を追加してください。
- 次の指定は、spread で渡しても型エラーになり、実行時にも無視されます。部品の動作や読み上げを壊すため、1.1.0 で渡せていたものも含めて禁止しました。
  - `Select.Root` の `multiple`
  - `Combobox.Root` の `multiple`・`inline`・`grid`・`virtualized`
  - `InputOTP.Root` の `autoSubmit`、`InputOTP.Slot` の `aria-label`・`aria-labelledby`（各桁の名前は `getSlotLabel` で指定します）
  - `Tooltip.Root` の `disableHoverablePopup`
  - `Separator` の `role`・`children`・`dangerouslySetInnerHTML`・`tabIndex`・`contentEditable`
  - `Skeleton` の `role`・`children`・`dangerouslySetInnerHTML`・`tabIndex`・`contentEditable`
  - `Spinner` の `role`・`children`・`dangerouslySetInnerHTML`・`aria-hidden`・`aria-label`・`aria-labelledby`。`decorative` のときは `tabIndex`・`contentEditable` も含みます

見た目も一部変わります。画面のスクリーンショットを比較するテストでは、差分を確認してください。

- キーボードフォーカスの表示に、`--ui-color-primary` の実線の枠が加わります。
- ダークテーマでは、背景色を指定していないボタンの背景が、文字色を薄く混ぜた色になります。

### 追加

- 用途を絞った部品
  - `IconButton`：アイコンだけのボタン。名前になる `label` が必須です。
  - `ActionButton`：文字と装飾アイコンのボタン。
  - `LinkButton`：ボタンの見た目のリンク。`href` と表示する文字が必須です。
  - `TextField`・`TextareaField`：ラベル、説明、エラーを備えた入力欄。
  - `TitledDialog`：見出しを必須にしたダイアログ。
  - `ConfirmDialog`：実行中とエラーの表示を備えた確認ダイアログ。
- 読み込み元に `@utakata-ui/react/components` と `@utakata-ui/react/hooks` を追加しました。`@utakata-ui/react` からの読み込みもそのまま使えます。
- 公開 API の説明を型定義に加え、エディターで読めるようにしました。
- 利用ガイド（`dist/USAGE.md`）と AI エージェント向けの Skill（`skills/utakata-ui`）を同梱しました。
- manifest に `package.name` と `package.version` を追加しました。

### 修正

- フォーカス表示の色が薄く、背景と見分けにくい問題を修正しました。
- ダークテーマで、背景色を指定していないボタンの文字が読みにくい問題を修正しました。
- `Menubar` で、サブメニューをキーボードで素早く操作するとメニュー全体が閉じることがある問題を修正しました。
- WebKit で、`Alert`・`Card.Header`・`Empty`・`Field`・`RadioGroup` 内のボタンや選択欄の幅が縮んだときに、折り返した文字がはみ出す問題を修正しました。
- 狭い場所で `Field.Control` が親からはみ出す問題を修正しました。
- `Checkbox`・`Switch`・`RadioGroup` の `inputRef` に渡した関数が、後片付け用の関数を返しても呼ばれない問題を修正しました。
- `Resizable` と `Sidebar` をサーバーで描画したときの、React 18 の `useLayoutEffect` の警告をなくしました。
