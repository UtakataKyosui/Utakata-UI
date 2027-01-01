## ADDED Requirements

### Requirement: UI パッケージから CLI を実行できる

`@utakata-ui/react` は `bin` で `utakata-ui` コマンドを提供しなければならない（SHALL）。コマンドは `init`・`list`・`add`・`info`・`skills`・`a11y` を提供し、オプション、設定形式、終了コードは `@utakata-ui/cli` 0.3.1 との互換性を保たなければならない（SHALL）。

#### Scenario: インストール済みのアプリで実行する

- **WHEN** 利用者が `@utakata-ui/react` をインストールし、`pnpm exec utakata-ui info --json` または `npm exec --no -- utakata-ui info --json` を実行する
- **THEN** 同じ tarball に含まれる CLI が、アプリで解決された `@utakata-ui/react` の版を返す

#### Scenario: 版を指定して一時実行する

- **WHEN** 利用者が別の版をインストールしたアプリを `--cwd` に指定し、`npx -y @utakata-ui/react@<版> info --json` または `pnpm dlx @utakata-ui/react@<版> info --json` を実行する
- **THEN** `npm.resolvedVersion` は、一時実行した CLI の版ではなくアプリの版になる

### Requirement: 同梱する CLI のファイルは閉じている

CLI は、配布物の `dist/cli` にあるファイルと Node の組み込みモジュールだけで動作しなければならない（SHALL）。workspace のファイル、React、その他のパッケージを必要としてはならない（SHALL NOT）。

#### Scenario: 必要なファイルが欠けている

- **WHEN** pack 後の配布物で、bin、CLI のモジュール、schema、LICENSE、資料のいずれかが欠けている、または CLI が `dist/cli` の外を参照している
- **THEN** 配布物の検査が失敗する

### Requirement: ライブラリの利用者へ Node の要件を波及させない

`exports` の公開 entry とその型宣言は、CLI、Node の組み込みモジュール、Node の型を参照してはならない（SHALL NOT）。`package.json` は、CLI の Node 要件を `engines` としてパッケージ全体へ適用してはならず（SHALL NOT）、CLI のために production 依存やインストール時スクリプトを追加してはならない（SHALL NOT）。

#### Scenario: 公開 entry に CLI や Node のコードが混入する

- **WHEN** 公開 entry から到達できる JS または型宣言が、CLI、Node の組み込みモジュール、Node の型を参照する
- **THEN** 配布物の検査が失敗する

#### Scenario: ブラウザー向けにビルドする

- **WHEN** 利用者が公開 import、manifest、CSS を使うアプリをブラウザー向けにビルドする
- **THEN** 出力に CLI のモジュールと Node 専用モジュールが含まれない
