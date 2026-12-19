## Context

`Button` は Base UI のボタンで、`variant="link"` も `button` のまま描画する。`Item.Link`・`Breadcrumb.Link` は Base UI の `useRender` でアンカーを描画し、ルーターのリンクを `render` で受け付けている。`IconButton` は「必要な情報を必須の Props にし、競合する Props を optional の `never` で拒否する」型の作り方を確立している。

## Goals / Non-Goals

Goals: ページ移動の操作を、型の上でボタンと取り違えられないようにする。Button と同じ見た目・サイズ・フォーカス表示を共有する。配布型と実ブラウザーで契約を検証する。

Non-Goals: `Button` に `href` を足す多態化、無効状態のリンク、アイコンだけのリンク専用の入口、新しいタブを開くことの自動告知。

## Decisions

- `Button` を多態化せず、別の `LinkButton` を追加する。1 つの型にリンク用とボタン用の Props を混在させると、`href` と `disabled` の組み合わせや `href` の付け忘れを型で防げないため。
- 描画は `useRender`（既定は `a`）にし、`render` でルーターのリンクを受け付ける。`render` で渡す要素がアンカーを描画することは型では保証できないため、文書化する。
- `onClick` は計測などのために許可する。移動先は常に `href` が決める。
- ボタン専用の Props は optional の `never` で拒否する。アンカーの MIME の `type` も、ボタンの `type` と取り違えやすいため拒否する。
- `target="_blank"` では `rel` に `noopener` を追加し（大文字小文字を区別せず既存の `noopener` を検出）、利用側の値は保つ。`noreferrer` は Referer の扱いがアプリの判断であるため追加しない。
- 開発時の診断は Button と同じ名前の取得元の確認を使い、表示文字がないリンクを警告する。

## Risks / Trade-offs

`aria-label` は Button と同様に拒否しないため、表示文字と異なる名前を付けることは型では防げない（2.5.3）。そのため開発時の診断で、`aria-label`・`aria-labelledby` による名前が表示文字を含まない場合に警告する（大文字小文字と空白の違いは無視）。表示文字を補う名前（例：「料金を見る（チーム向け）」）は残せる。文言の適切さ、翻訳、コントラスト、実際のズーム、スクリーンリーダーの読み上げは手動ルール `link-button.manual-rendering` に未検証として残る。manifest の公開コンポーネント一覧のテスト本体が変わるため、AEL の verifier pin の更新が必要になる。
