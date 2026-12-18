## Why

#174 の「操作（action）とページ移動（navigation）の分離」を型で守る。今は Button の見た目でページ移動したい場合、利用側が `<a>` に Button のクラスを手で付けるか、`<button onClick={navigate}>` で代用するしかない。前者は variant・size の対応が崩れやすく、後者はリンクの意味（新しいタブで開く、リンク用メニュー、支援技術でのリンク一覧）を失う。`href` を必須にした専用の入口を用意し、ボタン専用の Props を型で拒否する。

## What Changes

- 公開 export `LinkButton` と `LinkButtonProps` を追加する。Button と同じ `variant`・`size`・CSS を使い、ネイティブの `a` を描画する。
- `href: string` と表示文字の `children` を必須にする。`type`・`disabled`・`aria-disabled`・`form`・`formAction`・`formEncType`・`formMethod`・`formNoValidate`・`formTarget`・`name`・`value`・`role` を型で拒否する（spread とラッパー経由も含む）。
- `target="_blank"` のとき `rel` に `noopener` を追加し、利用側の値は保つ。
- manifest・品質ルール・ブラウザー検証・日英ドキュメント・Skill・配布型の検証を更新する。

破壊的変更はない。既存の `Button`（`variant="link"` を含む）はボタンのまま変わらない。

## Capabilities

### New Capabilities

- `link-button` — Button の見た目のリンクを、リンクの意味と操作を保ったまま提供する。

### Modified Capabilities

なし。

## Impact

影響する公開 export は `LinkButton`（コンポーネント）と `LinkButtonProps`（型）の追加のみ。WCAG 2.2 では 4.1.2（名前・役割・値：常に link の役割）、2.4.4（リンクの目的：表示文字が名前）、2.1.1（キーボード：ネイティブのリンク操作）、2.4.7（フォーカスの可視化）、2.5.8（ターゲットのサイズ）、3.2.5 に関連する新しいタブの扱いに関わる。利用側は、移動先を表す文言、新しいタブで開くことの明示、翻訳、独自 CSS 後のコントラストとズームを確認する。
