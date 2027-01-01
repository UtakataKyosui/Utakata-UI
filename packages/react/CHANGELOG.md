# 変更履歴

`@utakata-ui/react` の利用者に影響する変更を、公開した版ごとに記録します。1.1.0 以前の変更は記録していません。

## 未公開

### 更新時に確認すること

- 強制カラーモードでは、`Chart.Root` の内側の `--ui-chart-series-N` がシステム色 `CanvasText` になります。このトークンで描いている系列は 1 色になるため、破線と形で区別できるか確認してください。

### 追加

- `getChartSeries(series)` と `readChartTheme(element)`：`Chart` の系列の色、破線、マーカーの形を、SVG と Canvas の描画へ渡せます。型 `ChartSeriesStyle` と `ChartTheme` も公開しました。
- `useAccessibilityRef`：独自コントロールの名前の付け忘れを、開発時に警告します。`@utakata-ui/react/hooks` だけから読み込めます。
- CLI `utakata-ui` を同梱しました。`pnpm exec utakata-ui info`（npm では `npm exec --no -- utakata-ui info`）のように、別パッケージを追加せずに使えます。コマンド、設定形式、終了コードは `@utakata-ui/cli` 0.3.1 と同じです。
  - CLI の実行には Node.js 22 以降が必要です。コンポーネントの対応環境、依存、公開 import は変わりません。
  - `@utakata-ui/cli` を依存に追加している場合は、先に削除してください。両方が同じ `utakata-ui` コマンドを提供します。

## 2.0.0

### 更新時に確認すること

互換性のない変更があります。手順は[移行ガイド](https://utakata-ui.dev/migration-v2)にまとめています。

次の Props の古い名前を削除しました（1.3.0 で非推奨にした名前です）。値と動作は同じですが、古い名前は使えません。1.3.0 で新しい名前に置き換えていれば、この変更で直す箇所はありません。JavaScript や spread では型エラーにならないことがあるため、検索して置き換えてください。

- `TextField`・`TextareaField`：`error` → `errorMessage`
- `ConfirmDialog`：`errorMessage` → `confirmErrorMessage`
- `Pagination.Link`：`active` → `isCurrent`
- `Sidebar.MenuButton`：`current` → `isCurrent`
- `Button`・`InputGroup.Button`・`Sidebar.Trigger`・`Toggle`・`ToggleGroup.Item`：`iconOnly` → `isIconOnly`
- `Button`・`InputGroup.Button`・`Sidebar.Trigger`：`square` → `isSquare`（`Toggle`・`ToggleGroup.Item` の `square` は以前から効果がなかったため、型でも受け付けなくしました。削除してください）
- `Separator`・`Spinner`：`decorative` → `isDecorative`

寸法と幅も一部変わります。

- `IconButton` と正方形の `Button` の `md` が 40×40 から 44×44 CSS px になります。
- `Button`・`LinkButton`・`ActionButton`・`Field.Control` の `md` の最小高さが 40 から 44 CSS px になります。標準の行高では、文字のあるボタンと入力欄の実際の高さは変わりません。`:root { --ui-control-min-md: 2.5rem; }` で元の最小寸法に戻せます。
- `Field.Control`（チェックボックスとラジオを除く）が、配置先の幅いっぱいに広がります。`Field.Root` の外や、横並びの行に置いた画面を確認してください。
- 公開文書にない CSS 変数 `--ui-button-square-size` の上書きは効かなくなります。`--ui-control-min-*` を使ってください。

`@utakata-ui/react/manifest` の Props 名も、上の新しい名前に変わります。

1.3.0 で追加した型 `ConfirmDialogErrorProps` は、古い名前との両立のためのものだったので削除しました。`ConfirmDialogProps` を使ってください。

`Button` の `width`、`Field.Control` の `controlSize`、`--ui-control-min-*` は 1.3.0 で追加したものです。2.0.0 では `--ui-control-min-md` の既定が `2.75rem` になります。

## 1.3.0

v2 への移行期間の版です。1.2 のコードはそのまま動き、標準の見た目も変わりません。

### 非推奨

次の Props に新しい名前を加えました。古い名前も同じように動きますが、v2 で削除します。両方を渡すと新しい名前の値を使います。手順は [移行ガイド](https://utakata-ui.dev/migration-v2#renamed-props) にまとめています。

- `TextField`・`TextareaField`：`error` → `errorMessage`
- `ConfirmDialog`：`errorMessage` → `confirmErrorMessage`
- `Pagination.Link`：`active` → `isCurrent`
- `Sidebar.MenuButton`：`current` → `isCurrent`
- `Button`・`InputGroup.Button`・`Sidebar.Trigger`・`Toggle`・`ToggleGroup.Item`：`iconOnly` → `isIconOnly`
- `Button`・`InputGroup.Button`・`Sidebar.Trigger`：`square` → `isSquare`
- `Separator`・`Spinner`：`decorative` → `isDecorative`
- `Toggle`・`ToggleGroup.Item` の `square` は、以前から効果がありません。新しい名前はないので、削除してください。

### 追加

- `Button` の `width`：`hug`（既定）は内容に合わせ、`fill` は配置先の幅に広がって長い文言を折り返します。`width` と Lism の幅の指定は併用できません。
- `Field.Control` の `controlSize`：`sm`・`md`（既定）・`lg`。HTML の数値 `size` もそのまま使えます。
- CSS 変数 `--ui-control-min-sm`・`--ui-control-min-md`・`--ui-control-min-lg`：`Button` 系と `Field.Control` の最小寸法をまとめて変えられます。24 CSS px を下回りません。
- 型 `ButtonWidthProps`・`ButtonWidth`・`FieldControlProps`・`FieldControlSize`・`ConfirmDialogErrorProps`。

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
