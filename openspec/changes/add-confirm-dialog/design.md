## Context

AlertDialog（Base UI の AlertDialog）は外側クリックで閉じず、フォーカスをポップアップ内に保つ。ConfirmDialog はこの振る舞いを保ったまま、構造と文言の受け口を固定する。

## Goals / Non-Goals

名前・説明・操作ラベル・失敗メッセージ・確定処理を型で必須にし、非同期の確定を安全に扱う。レイアウトの自由度は対象外とし、必要なら AlertDialog の部品を使う。

## Decisions

- props から `AlertDialog.Title`、`AlertDialog.Description`、空の `role="alert"` 要素、Cancel、確定ボタンの順に描画する。`children` と名前付け ARIA 属性は optional `never` で拒否し、スプレッド経由でも型エラーにする。
- 開閉の props は判別共用体にする。`trigger` があれば非制御（`defaultOpen` 可）、`open` を渡すなら `onOpenChange` を必須にし `defaultOpen` を禁止する。制御モードでも `trigger` を任意で渡せる。
- 初期フォーカスは Cancel。`onConfirm` が thenable を返したときだけ保留状態に入り、ref で二度目の実行を描画前から止める。保留中は両ボタンを `aria-disabled` のままフォーカス可能にし、閉じる要求（Cancel、Escape）を無視する。制御モードでは保留中に `onOpenChange(false)` を呼ばない。
- 確定処理の完了時は、最新の描画で受け取った close と `confirmErrorMessage` を使う。保留中に所有者が `onOpenChange` を差し替えても、古いハンドラーは呼ばない。アンマウント後は状態を更新しない。
- 失敗時は `confirmErrorMessage`（関数なら投げられた値から生成）を `role="alert"` に表示し、再確定でメッセージを消して再実行する。閉じたらメッセージを消す。
- `variant` は確定ボタンの見た目だけを `solid`（既定）か `destructive` に切り替える。

## Risks / Trade-offs

型は文言の質、翻訳、空白だけの文字列を検査できない。空白だけの `title` は AlertDialog の開発時警告で知らせる。確定でトリガーが消える場合のフォーカス先は利用者が制御モードで決める。
