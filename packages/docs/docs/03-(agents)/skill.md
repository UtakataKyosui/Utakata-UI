---

title: 利用者向け Skill
description: アプリで Utakata-UI の利用者向け Skill を使う
---

利用者向け Skill（`utakata-ui`）は、AI エージェントがアプリの導入方式を確認し、インストール済みの manifest・型・ドキュメントを順に参照して UI を実装するための手順書です。部品の選び方と利用者の責任だけを載せ、部品ごとの詳しい使い方や、variant・size などの値の一覧は含みません。版によって変わる仕様は、アプリにインストールされた `@utakata-ui/react` の manifest・型・利用ガイド（`dist/USAGE.md`）を読ませます。

## 対象 [#scope]

- 対応するのは `@utakata-ui/react` 1.x です。Skill の冒頭に、対応範囲と同梱元のパッケージの版を記載しています。エージェントに Skill の版を尋ね、インストール済みの版と違えば古いコピーを読んでいます。1.2.0 に同梱の Skill には版の記載がありません。
- 対象は npm 版を使うアプリです。コピー版（CLI で配置したソース）だけを使うアプリは対象外です。両方を使うアプリでは、コピー元から import している箇所はローカルのソースを参照します。
- Skill は `@utakata-ui/react` のパッケージに同梱されています。`node_modules` から入るものだけを配布し、GitHub から個別に導入する方法は案内しません。パッケージを更新すると Skill も同じ版になります。
- 同梱されるのは利用者向けの `utakata-ui` Skill だけです。このリポジトリの開発用 Skill は含みません。

## pnpm で導入する [#pnpm]

pnpm 12.11.0 以降では、`@utakata-ui/react` を直接依存に追加すると、同梱された `utakata-ui` Skill をエージェントの Skill ディレクトリへ連携できます。コピー版だけを使うアプリでは使えません。

```sh
pnpm add @utakata-ui/react
pnpm approve
```

- Skill は指示として毎回エージェントに読み込まれるため、承認するまで何も連携されません。承認前の `pnpm install` は失敗しません。承認すると `pnpm-workspace.yaml` の `permissions` に記録されます。
- 連携先は、プロジェクトルートに既にある `.claude/skills`、`.agents/skills` などです。該当するディレクトリが無い場合は連携されません。`pnpm approve` の案内に従って連携先を選んでください。
- 連携されるのは直接依存だけです。間接依存、`pnpm dlx`、`pnpm deploy` は対象外で、`pnpm install --prod` では devDependencies の Skill も対象外です。
- 連携はシンボリックリンクです。pnpm が各ディレクトリの `.gitignore` に追記するため、リンク自体は commit されません。
- `skills: true` で承認すると、以後のバージョンで同梱される Skill もすべて連携されます。更新後は差分を確認してください。`skills: [utakata-ui]` のように名前を指定することもできます。
- 以前に `npx skills` / `gh skill` で GitHub から入れた `utakata-ui` が残っていると、エージェントがそちらを読むことがあります。承認する前に[古いコピーを消す](#remove-github)手順で消してください。残したまま承認すると、同梱の Skill は `pnpm-@utakata-ui+react-utakata-ui` という別名で連携されます。その場合は、古いコピーを消してから `pnpm install --force` を実行すると `utakata-ui` に戻ります。

## pnpm 以外で使う [#other-package-managers]

npm や yarn など、Skill を連携しない package manager では、エージェントの Skill ディレクトリから同梱の Skill をシンボリックリンクで参照できます。次は macOS・Linux で、プロジェクトルートに `.claude/skills` を使う例です。

```sh
mkdir -p .claude/skills
ln -s ../../node_modules/@utakata-ui/react/skills/utakata-ui .claude/skills/utakata-ui
```

Codex では `.agents/skills` を使います。リンクは `node_modules` を指すため、パッケージを更新すると Skill も同じ版になります。依存を入れ直す前はリンク先がないことがあります。

## 古いコピーを消す [#remove-github]

以前は `npx skills` や `gh skill` で GitHub から Skill を導入する手順を案内していました。そのコピーは `node_modules` の Skill とは別に残り、パッケージを更新しても古いままです。次の場所に `utakata-ui` があれば確認してください。monorepo では git のルートも確認します。

- プロジェクト: `.claude/skills/utakata-ui`、`.agents/skills/utakata-ui`、`.codex/skills/utakata-ui`
- ホームディレクトリ: `~/.claude/skills/utakata-ui`、`~/.agents/skills/utakata-ui`、`~/.codex/skills/utakata-ui`、`~/.config/agents/skills/utakata-ui`

`@utakata-ui/react` に同梱の CLI の `skills clean` で上の場所を探し、GitHub から入れたコピーを一覧にして、確認してから消せます（1.2.1 までの版には CLI が含まれないため、`npx -y @utakata-ui/cli@0.3.1 skills clean` を使います）。`node_modules` の同梱の Skill と、記録のないコピーは消しません。ホームディレクトリのコピーは `--global` を付けたときだけ消します。

```sh
pnpm exec utakata-ui skills clean --dry-run
pnpm exec utakata-ui skills clean
```

npm では `pnpm exec` を `npm exec --no --` に置き換えます。

`npx skills add` で入れたコピーを消した後は、`skills-lock.json` に記録が残ります。`npx skills remove utakata-ui` を実行するか、その記録を削除してください。

手作業で確認する場合の見分け方と消し方は次のとおりです。

- `node_modules/@utakata-ui/react/skills/utakata-ui` を指すシンボリックリンクは同梱の Skill です。消さないでください。
- `npx skills add` で入れたものは、`npx skills remove utakata-ui` で消します。ホームディレクトリに入れた場合は `-g` を付けます。
- `gh skill install` で入れたものは、`SKILL.md` の `metadata` に `github-repo` が記録されています。`gh skill` に削除コマンドはないため、その `utakata-ui` ディレクトリを削除します。
- どちらの記録もないコピーは手動でコピーしたものです。中身を確認してから削除してください。
- `utakata-ui` 以外の Skill、AGENTS.md、CLAUDE.md には触れないでください。

消した後に同梱の Skill を連携していなければ、[pnpm で導入する](#pnpm)か、[pnpm 以外で使う](#other-package-managers)手順で参照させてください。

## 参照の順序 [#order]

Skill は次の順に参照するよう案内します。詳しくは [MCP](/mcp) を参照してください。

1. 同梱の CLI の `info --json`（利用できる場合）、または `package.json`・`utakata.json`・実際の import で導入方式を確認する。
2. npm 版はインストール済みの manifest と型、同梱の利用ガイド（`dist/USAGE.md`）を読む。コピー版はローカルのソースを読む。両方を使うアプリでは、変更する画面の import ごとに判断する。
3. 公開ドキュメントと MCP は補助とする。取得できない場合や版が異なる場合は、存在しない API を推測せず、アプリ内の型とソースを優先する。

## 限界 [#limits]

Skill は手順の案内であり、生成された UI のアクセシビリティを保証しません。キーボード操作、スクリーンリーダー、テーマ、拡大表示の確認は、アプリ側で行ってください。
