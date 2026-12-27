---

title: ソースを取り込んで改変する
description: 専用のregistryとCLIでコンポーネントのソースを取得する
---

Utakata UI の標準の導入方法は npm パッケージ `@utakata-ui/react` です（[導入方法](/getting-started)）。このページの CLI は、コンポーネントの実装自体を書き換える必要がある場合の補助手段です。

CLI は **Base UI + Lism CSS** の構成に合わせた専用 registry から、コンポーネントのソース・型・アクセシビリティ診断・共通 CSS を自分のプロジェクトへコピーします。Tailwind CSS、shadcn CLI、`components.json` のセットアップは不要です。

## npm パッケージとの違い [#comparison]

| 項目                                                | npm パッケージ               | CLI で取り込んだソース                                       |
| --------------------------------------------------- | ---------------------------- | ------------------------------------------------------------ |
| 更新・修正の反映                                    | パッケージの更新で反映される | 反映されない。利用側で差分を管理する                         |
| 型制約・開発時の診断                                | パッケージに含まれる         | 取り込んだ時点の内容。編集後は利用側で検証する               |
| import パス                                         | `@utakata-ui/react`          | 配置先のパス（例: `@/components/utakata/components/Button`） |
| コンポーネント仕様・MCP・エージェント向けガイドの例 | そのまま使える               | import パスを配置先に読み替える                              |

1つのアプリでは、どちらか一方の方式に揃えてください。

## 前提 [#requirements]

CLI は `@utakata-ui/react` に同梱しています（1.2.1 までの版には含まれません）。実行には Node.js 22 以降が必要です。これは CLI だけの要件で、コンポーネントを使うアプリの対応環境は変わりません。利用先は React 18.3.1 以降・React DOM・TypeScript と、CSS import を解決するバンドラーを使用します。

コンポーネントの取得先は、docs サイトが配信する registry です。docs の公開と npm パッケージの公開は別の作業です。リポジトリ内での試し方は後述します。

## 初期化・一覧・追加コマンド [#commands]

`REGISTRY_URL` を、この docs を公開した URL の `/registry/v1` に置き換えて実行します。example.com は例示用です。サブパスで公開する場合は、そのパスも含めてください。`UI_VERSION` には、CLI を同梱した公開済みの `@utakata-ui/react` の版を指定します。

```sh
REGISTRY_URL="https://example.com/registry/v1"
UI_VERSION="x.y.z"

npx -y "@utakata-ui/react@$UI_VERSION" init --registry "$REGISTRY_URL" --dry-run
npx -y "@utakata-ui/react@$UI_VERSION" init --registry "$REGISTRY_URL"
npx -y "@utakata-ui/react@$UI_VERSION" list
npx -y "@utakata-ui/react@$UI_VERSION" add button dialog field --dry-run
npx -y "@utakata-ui/react@$UI_VERSION" add button dialog field
```

pnpm なら `npx -y "@utakata-ui/react@$UI_VERSION"` を `pnpm dlx "@utakata-ui/react@$UI_VERSION"` に置き換えられます。この方法は CLI を一時的に実行し、アプリの依存には追加しません。初回は React などの依存も一時領域へダウンロードします。

`@utakata-ui/react` をインストール済みのアプリでは、同じ版の CLI をそのまま使えます。

```sh
pnpm exec utakata-ui list --registry "$REGISTRY_URL"
npm exec --no -- utakata-ui list --registry "$REGISTRY_URL"
```

npm では `--no` を付けてください。パッケージが見つからないときに、npm にある同名の別パッケージを実行しないためです。

`init` はプロジェクトルートの `utakata.json` に `schemaVersion: 1`・`registry`・`directory` を保存し、配置先に共有 CSS と LICENSE を用意して、Base UI と Lism CSS を自動インストールします。コンポーネントはまだ追加しません。CSS の import は後述のとおり追加してください。既存のエントリーファイルは自動編集しません。

`init` の `--dir` / `--cwd` は `add` と共通です。以後の `list` / `add` は `--cwd` のルート（省略時は実行ディレクトリ）の設定を参照し、親ディレクトリは探索しません。`--registry` / `--dir` を明示すると保存値より優先し、設定自体は変更しません。ローカル registry はプロジェクトルートからの相対パスで保存します。`init` を使わず、従来どおり毎回 `--registry` を指定する方法も利用できます。

`init` は再実行でき、同じ内容は変更しません。競合があれば書き込み前に停止し、設定や CSS の変更は `--overwrite` で明示的に許可します。`--dry-run` では設定ファイルも作成しません。

`init --palette '<JSON>'` で任意の配色も保存できます。[テーマ画面](/theming)で配色を選び、Registry URLを確認すると初期化コマンドをコピーできます。パレット指定時は配置先の `theme.css` が標準スタイルのimportと配色の上書きをまとめるため、グローバルエントリーでは `styles/styles.css` の代わりに `theme.css` を1度だけ読み込みます。保存した色は以後の `add` でも維持します。

コンポーネント名は[コンポーネント一覧](/components)の小文字です（例: `alertdialog`、`dropdownmenu`、`nativeselect`）。[専用カタログ](/registry/v1/registry.json)でも確認できます。取得先は `--registry` または保存済み設定に限定し、別の registry への暗黙のフォールバックはありません。

## 依存関係を追加する [#dependencies]

`init` は `packageManager` フィールド、lockfile の順に npm・pnpm・yarn・bun を判定し（未指定時は npm）、次の依存を自動追加します。`--package-manager pnpm` で指定できます。依存の lifecycle scripts は実行しません。`--no-install` で自動インストールを省略し、表示されたコマンドを実行できます。`--dry-run` はファイルも依存も変更しません。`add` は追加の依存インストールを行いません。

```sh
pnpm add @base-ui/react@^1.9.0 lism-css@^1.1.0
```

React・React DOM とその型定義はアプリ側で用意します。ソースを取り込む場合、`@utakata-ui/react` はインストールしません。

## 配置先と読み込み [#location]

既定の配置先は `src/components/utakata/` です。`--dir` で変更でき、`--cwd` で利用先のプロジェクトルートを指定できます。配置先はプロジェクトルートの下に限定しています。

```sh
npx -y "@utakata-ui/react@$UI_VERSION" add button --registry "$REGISTRY_URL" --cwd ./my-app --dir src/components/utakata
```

`@/` が `src/` に対応するアプリでは、次のように読み込みます。別の alias や相対パスを使う場合は、実際の配置先に合わせてください。

```tsx
import { Button } from '@/components/utakata/components/Button';
import '@/components/utakata/styles/styles.css';

export function SaveButton() {
  return <Button>保存</Button>;
}
```

CSS はグローバルエントリー（Next.js ならルート layout 等）で1度だけ読み込みます。[テーマカラー](/theming)から色も変更できます。

相対 import 先の補助コード、型情報・品質メタデータ、共通 CSS、ライセンスも同じツリー構造で配置します。`KbdGroup` は `kbd` に含まれます。Lism のレイアウト部品は `lism-css/react` から直接 import できます。

## 更新と既存ファイル [#updates]

同じ内容のファイルは変更せず、内容が異なる既存ファイルがある場合は追加処理を停止します。検証・競合の確認は書き込み前に行います。複数コンポーネントが同じ補助ファイルを使う場合も、一致を確認します。

`--dry-run` は書き込みを行わず予定を表示します。ローカルの編集と取得元の内容を比較して更新する場合だけ `--overwrite` を指定してください。上書きの対象を先に確認できます。

```sh
npx -y "@utakata-ui/react@$UI_VERSION" add button --registry "$REGISTRY_URL" --overwrite --dry-run
```

コピーしたソースは npm パッケージの更新では更新されません。registry はそのビルド時点の UI バージョンを `packageVersion` に記録しています。再現可能な取得先が必要な場合は、同じビルド成果物をバージョン別の URL で保持してください。

ラベルの型制約、開発時の診断、Base UI のキーボード・フォーカス処理を編集後も維持し、[導入方法](/getting-started)のアクセシビリティ要件を確認します。独自スタイルや完成画面の適合は、利用側でも検証してください。

## 専用 registry の形式 [#format]

配布先は `/registry/v1/registry.json` と `/registry/v1/button.json` 等です。カタログは `kind: "utakata-ui/catalog"`、各コンポーネントは `kind: "utakata-ui/component"`、形式のバージョンは `schemaVersion: 1` です。

コンポーネントには `name`、`title`、`packageVersion`、依存パッケージ名とバージョンの `dependencies`、`path`・`content`・`sha256` を持つ `files` を含めます。パスは配置先からの相対パスです。外部の registry スキーマや配置 alias に依存しません。

CLI は形式・ファイルのハッシュ・パス・依存指定を検査します。ハッシュは内容の整合性を確認するもので、配布者の認証署名ではありません。リモートでは HTTPS、ローカル開発では localhost の HTTP またはディレクトリを利用できます。HTTP リダイレクトには追従しません。取得先には最終的な配信 URL を指定してください。

## ビルドと公開前の確認 [#build]

```sh
pnpm build:docs
node packages/cli/bin/utakata-ui.mjs list --registry packages/docs/.vercel/output/static/registry/v1
node packages/cli/bin/utakata-ui.mjs add button --registry packages/docs/.vercel/output/static/registry/v1 --cwd /path/to/my-app --dry-run
```

ビルドは React のソースから専用 JSON を生成し、`packages/docs/.vercel/output/static/registry/v1/` に配置します。Vercel のサーバー出力と一緒にデプロイすると、`/registry/v1/` から静的ファイルとして配信されます。追加の API サーバーは不要です。JSON の URL が HTML に書き換わらないことを確認してください。

`pnpm dev` は registry を生成しません。HTTP で試す場合はビルド後に `pnpm --filter @utakata-ui/docs preview` を使い、その URL の `/registry/v1` を指定します。

## `@utakata-ui/cli` から移行する [#migrate-cli]

以前は CLI を別パッケージ `@utakata-ui/cli` で配布していました。コマンド、オプション、`utakata.json` と配色検査の設定形式、終了コードは変わりません。設定ファイルやコピー済みのソースを変更する必要はありません。

| これまで                               | これから                                                                                |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| `npx -y @utakata-ui/cli@0.3.1 …`       | `npx -y "@utakata-ui/react@$UI_VERSION" …`                                              |
| `pnpm dlx @utakata-ui/cli@0.3.1 …`     | `pnpm dlx "@utakata-ui/react@$UI_VERSION" …`                                            |
| 依存に追加した `@utakata-ui/cli`       | `@utakata-ui/cli` を削除してから、CLI を同梱した版の `@utakata-ui/react` をインストール |
| `@utakata-ui/react` 1.2.1 以前を使用中 | 更新するまで `@utakata-ui/cli@0.3.1` を使用                                             |

2 つのパッケージは同じ `utakata-ui` コマンドを提供します。両方をインストールすると、どちらが実行されるかはパッケージマネージャーによって変わるため、片方だけにしてください。

コピー版だけを使うアプリや、配色検査だけを CI で実行する場合は、一時実行を使えます。`@utakata-ui/cli` より多くの依存（React、Base UI、Lism CSS）をダウンロードするため、CI ではパッケージマネージャーのキャッシュを使ってください。
