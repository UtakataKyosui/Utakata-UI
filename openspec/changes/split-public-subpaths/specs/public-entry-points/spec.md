## ADDED Requirements

### Requirement: コンポーネントとフックを別の入口から公開する

`@utakata-ui/react` は `exports` に `./components` と `./hooks` を持ち、それぞれ実行用 JS と型宣言を指定しなければならない（SHALL）。`/components` はコンポーネント・パーツ・その Props などの型を公開し、フックを公開してはならない（SHALL NOT）。`/hooks` は公開フックだけを公開しなければならない（SHALL）。ワイルドカードの subpath で内部モジュールを公開してはならない（SHALL NOT）。

#### Scenario: 利用者がサブパスから読み込む

- **WHEN** 利用者が `@utakata-ui/react/components` から `Button` と `Toast` を、`@utakata-ui/react/hooks` から `useToastManager` を読み込む
- **THEN** 型検査とビルドが成功する

#### Scenario: 入口を取り違える

- **WHEN** 利用者が `/components` からフックを、`/hooks` からコンポーネントを、または `exports` にない内部ファイルを読み込む
- **THEN** TypeScript の型検査が失敗する

### Requirement: ルートの互換性を保ち、入口をまたいで同じ実体を使う

ルートの `@utakata-ui/react` は従来の export をすべて保たなければならず（SHALL）、新しい入口のために export を増やしてはならない（SHALL NOT）。同じ名前の export は、どの入口から読み込んでも同じ実体でなければならない（SHALL）。`/manifest` と `/styles.css` を維持しなければならない（SHALL）。

#### Scenario: 入口を混ぜて Toast を使う

- **WHEN** 利用者が `/components` またはルートの `Toast.Provider` の内側で、`/hooks` の `useToastManager` から通知を追加する
- **THEN** 同じ Provider の通知として表示される

#### Scenario: 入口を混ぜて Sidebar を使う

- **WHEN** 利用者が `/components` の `Sidebar.Provider` の内側で、`/hooks` の `useSidebar` を呼び出す
- **THEN** Provider の開閉状態を読み取れ、Provider の外では例外になる

### Requirement: フックだけの読み込みでコンポーネントを含めない

`/hooks` はコンポーネントのモジュールを読み込んではならない（SHALL NOT）。Quality CI は pack 後の配布物で、フックだけを読み込むブラウザービルドにコンポーネントのコードが含まれないことを、コンポーネントを読み込む対照ビルドとともに検証しなければならない（SHALL）。

#### Scenario: フックだけを読み込んでビルドする

- **WHEN** 利用者が `/hooks` だけを読み込んでブラウザー向けにビルドする
- **THEN** 出力にコンポーネントのクラス名などのコードが含まれない
