## Why

#174 の初期対象のうち、「文字付きの操作」と「名前付きダイアログ（確認以外）」に用途別の入口がない。`Button` は `children` を型で必須にしておらず、装飾アイコンを `children` に入れると名前が汚れたりアイコンだけになったりする。`Dialog` のパーツは `Dialog.Title` を置いたかどうかを型で確かめられない。必要な情報を Props で受け取り、構造を内部で組み立てる入口を追加する。

## What Changes

- 公開 export `ActionButton` と `ActionButtonProps` を追加する。文字列の `label` を必須にし、見える文字とアクセシブルな名前を兼ねる。`startIcon`・`endIcon` は `aria-hidden` で包む。`children`・`aria-label`・`aria-labelledby`・`isIconOnly`・`isSquare` を型で拒否する。
- 公開 export `TitledDialog`、`TitledDialogProps`、`TitledDialogOpenProps` を追加する。文字列の `title`、本文の `children`、`closeLabel` と、`trigger` または制御された `open`/`onOpenChange` を必須にし、`aria-label`・`aria-labelledby`・`aria-describedby`・`role` を型で拒否する。
- manifest・品質ルール・ブラウザー検証・日英ドキュメント・公開ガイド・Skill・配布型の検証を更新する。削除確認のレシピを `ConfirmDialog` に揃える。

破壊的変更はない。`Button`、`Dialog`、`AlertDialog`、`ConfirmDialog` は変わらない。

## Capabilities

### New Capabilities

- `action-button` — 見える文字を必須にした操作と、名前にならない装飾アイコン。
- `titled-dialog` — タイトル・本文・閉じるボタンの文言を必須にした汎用のモーダルダイアログ。

### Modified Capabilities

なし。

## Impact

影響する公開 export は追加のみ。WCAG 2.2 では 4.1.2（名前・役割・値）、2.5.3（ラベルを含む名前：見える文字が名前）、1.3.1（情報と関係性：ダイアログのタイトルと説明）、2.1.1・2.4.3（キーボードとフォーカス順序）に関わる。利用側は文言、翻訳、本文の意味、独自 CSS 後のコントラストとズームを確認する。
