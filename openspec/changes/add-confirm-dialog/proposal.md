## Why

#174 の確認ダイアログを、名前・結果の説明・操作ラベル・確定処理を省略できない公開コンポーネントとして提供する。AlertDialog の部品を組み合わせる利用者が、名前の欠落、二重実行、失敗時の無言クローズを起こさないようにする。

## What Changes

- React パッケージに `ConfirmDialog` と型 `ConfirmDialogProps`、`ConfirmDialogOpenProps` を追加する。`title`、`description`、`confirmLabel`、`cancelLabel`、`confirmErrorMessage`、`onConfirm` を必須にし、`children` と `aria-label`、`aria-labelledby`、`aria-describedby` を型で拒否する。
- `trigger` による非制御モードと、`open` と `onOpenChange` による制御モードを持つ。
- `onConfirm` が Promise を返す間は再実行、Cancel、Escape を止め、解決で閉じ、拒否か同期 throw で開いたまま `role="alert"` にエラーを表示する。
- manifest、品質ルール、テスト、ja/en ドキュメント、AEL 契約を同じ変更で追加する。

## Capabilities

### New Capabilities

- `confirm-dialog` — 必須の名前・説明・操作ラベルと確定処理を持つ確認ダイアログ。

### Modified Capabilities

なし。

## Impact

公開 export を追加する（`ConfirmDialog`、`ConfirmDialogProps`、`ConfirmDialogOpenProps`）。既存 export は変えないため破壊的変更ではない。

アクセシビリティ: WCAG 2.2 の 4.1.2 名前・役割・値（`alertdialog` の名前と説明を必須の props から作る）、2.4.3 フォーカス順序（初期フォーカスを Cancel に置き、閉じたらトリガーへ戻す）、2.1.1 キーボード、3.3.1 エラーの特定と 4.1.3 ステータスメッセージ（失敗を `role="alert"` で示す）、3.3.4 エラー防止（確認の段階を設ける）に関わる。利用者は、文言の具体性と翻訳、空でない `title`、確定でトリガーが消えるときのフォーカス先（制御モードで決める）、完成画面でのスクリーンリーダー・200% ズーム・ハイコントラストの検証を担う。これらの実機検証は未実施であり、未検証として扱う。
