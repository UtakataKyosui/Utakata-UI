## Context

`@utakata-ui/cli` は 0.3.1 まで npm に公開済みで、実行時依存を持たず、Node.js 22 以降を要求する。`@utakata-ui/react` は 1.2.1 まで公開済みで、`engines` を持たない。#175 の `info` は `packages/cli` に実装済みで、対象アプリの版は `--cwd` から解決する。

## Goals / Non-Goals

Goals: 1 つの tarball で UI と CLI を提供する。CLI の実装を二重に持たない。ブラウザー・SSR・型の利用者へ Node 専用コードや Node の要件を波及させない。pack 後の実ファイルで検証する。

Non-Goals: コマンドの追加・削除、CLI の import API、旧パッケージの廃止・deprecate・公開、`release-cli.yml` の変更、ソースコピーの自動実行。

## Decisions

- **ソースは `packages/cli` に残し、build で `dist/cli` へ生成する。** `packages/cli/scripts/bundle.mjs` が `packages/cli/package.json` の `files` に従ってファイルをコピーし、TypeScript の部分をコンパイルする。旧パッケージと同じ一覧を使うため、CLI にファイルを追加しても同梱漏れが起きにくい。`packages/react/src` へ移す案は、React の `tsconfig` に Node の型が必要になるため採らない。
- **1 ファイルへのバンドルはしない。** ファイル構成が同じなので、`packages/cli/tests` を変更せずに配布物へ実行できる。
- **CLI の型宣言は配布しない。** import する API がなく、Node の型が配布型に混ざる経路をなくせる。
- **`engines` は追加しない。** Node.js 22 以降は CLI だけの要件で、`engines` に書くと React だけの利用者にも適用される。README と Docs に記載する。
- **検査は `verify-react-package.mjs` から呼び出す。** Quality と Release React の workflow を変えずに、公開前の必須検査になる。
- **npm の案内は `npm exec --no -- utakata-ui` とする。** スコープなしの `utakata-ui` は、2026-12-27 時点で npm に登録されていない。`npx utakata-ui` は、未インストールのとき第三者が登録した同名パッケージを実行しうる。

## 同梱の影響（2026-12-27、版 1.2.1 で測定）

| 項目                                      | 同梱前                   | 同梱後                      |
| ----------------------------------------- | ------------------------ | --------------------------- |
| `@utakata-ui/react` の tarball            | 551.6 kB                 | 約 577 kB                   |
| 同、展開後                                | 5,662 kB（412 ファイル） | 約 5,750 kB（428 ファイル） |
| production 依存・インストール時スクリプト | 2 件・なし               | 変更なし                    |
| CLI だけを使うときの導入量                | 1 パッケージ、約 89 kB   | 15 パッケージ、約 29 MB     |

コピー版だけのアプリや配色検査だけの CI では、一時実行で導入量が増える。頻繁に実行する場合はキャッシュを使うよう案内する。

## 旧パッケージの扱い（案、未承認・未実施）

手順と終了条件は `.github/NPM-PUBLISHING.md` に記載する。0.3.1 を動作する最終版として残し、同梱版の公開後に deprecate で移行先を示す。転送用の新版は、旧利用者の依存が増えるため作らない。

## Risks / Trade-offs

- `packages/cli/package.json` の version を上げると、今も `Release CLI` が旧パッケージを公開する。この workflow の停止は管理者の判断を待つ。
- docs は main への反映で公開されるため、同梱版を npm に公開するまでの間、Docs には 1.2.1 以前向けの実行方法も残す。テーマ画面がコピーするコマンドは、公開済みの `@utakata-ui/cli@0.2.0` のままにする。
- CLI の変更だけでも `@utakata-ui/react` の公開が必要になる。
