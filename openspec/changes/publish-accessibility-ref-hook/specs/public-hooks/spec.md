## ADDED Requirements

### Requirement: 独自コントロールの名前を開発時に診断する

`@utakata-ui/react/hooks` は `useAccessibilityRef(target, ref?)` と型 `AccessibilityRefTarget` を公開しなければならない（SHALL）。`target` は `name`（必須）、`fix`、`nameFromContent` だけを受け取り、組み込み部品名の一覧を公開の型に含めてはならない（SHALL NOT）。ルートと `/components` から公開してはならない（SHALL NOT）。開発時には、名前の取得元がない要素と、存在しない要素への `aria-labelledby`・`aria-describedby` を警告しなければならない（SHALL）。同じ要素の同じ問題は、直るまで1回だけ警告しなければならない（SHALL）。

#### Scenario: 名前を付け忘れる

- **WHEN** 利用者が名前のない要素に、返された ref を渡す
- **THEN** 開発時のコンソールに `target.name` と直し方を含む警告が1回だけ出る

#### Scenario: 参照切れを直した後、再び壊す

- **WHEN** 参照先の要素を追加して参照切れを直し、その後に参照先を取り除く
- **THEN** 直した時点では警告が増えず、壊れた時点で再び警告する

#### Scenario: 本番でビルドする

- **WHEN** 利用者が `NODE_ENV` を `production` にしてビルドする
- **THEN** 警告も監視も行われず、ref は利用者に渡される

### Requirement: 利用者の ref を保持し、解放する

返された ref は、利用者のコールバック ref・オブジェクト ref・`null`・`undefined` に対応しなければならない（SHALL）。コールバック ref が cleanup を返した場合は、要素が外れるとき・ref を差し替えるときに1回だけ呼び、返さない場合は `null` で呼ばなければならない（SHALL）。`target` の値と `ref` が変わらない再レンダーで ref を付け直してはならない（SHALL NOT）。アンマウント後に timer・observer・警告を残してはならない（SHALL NOT）。

#### Scenario: インラインの target で再レンダーする

- **WHEN** 値の同じ `target` を新しいオブジェクトとして渡して再レンダーする
- **THEN** 利用者の ref は再び呼ばれない

#### Scenario: StrictMode でマウントしてアンマウントする

- **WHEN** cleanup を返すコールバック ref を StrictMode の中で使い、アンマウントする
- **THEN** 付けた回数と解放した回数が一致する

### Requirement: 公開フックの一覧と文書を一致させる

公開フックの一覧は `metadata/hooks.ts` で管理し、`/hooks` の export、日英の Docs のページ、利用者向け Skill と一致しなければならない（SHALL）。配布物の `dist/USAGE.md` は各公開フックの用途・前提・利用者の責任を含まなければならない（SHALL）。

#### Scenario: 公開フックを追加して文書を忘れる

- **WHEN** `/hooks` にフックを追加し、一覧または日英のページに書かない
- **THEN** 単体テストが失敗する
