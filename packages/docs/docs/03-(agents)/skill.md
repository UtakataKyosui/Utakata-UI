---

title: 利用者向け Skill
description: アプリに Utakata-UI の利用者向け Skill を導入、更新、削除する
---

利用者向け Skill（`utakata-ui`）は、AI エージェントがアプリの導入方式を確認し、インストール済みの manifest・型・ドキュメントを順に参照して UI を実装するための手順書です。API の一覧は含みません。版によって変わる仕様は、アプリにインストールされた `@utakata-ui/react` の manifest と型を読ませます。

## 対象 [#scope]

- 対応するのは `@utakata-ui/react` 1.x です。Skill の冒頭に同じ範囲を記載しています。
- Skill は npm 版とコピー版（`@utakata-ui/cli` で配置したソース）の両方を対象にします。
- 配布するのは `packages/react/skills/utakata-ui/` だけです。このリポジトリの開発用 Skill は含みません。全 Skill を一括で導入しないでください。

## pnpm で導入する [#pnpm]

pnpm 12.11.0 以降では、`@utakata-ui/react` を直接依存に追加すると、同梱された `utakata-ui` Skill をエージェントの Skill ディレクトリへ連携できます。npm 版を使うアプリが対象で、コピー版（`@utakata-ui/cli` で配置したソース）には使えません。

```sh
pnpm add @utakata-ui/react
pnpm approve
```

- Skill は指示として毎回エージェントに読み込まれるため、承認するまで何も連携されません。承認前の `pnpm install` は失敗しません。承認すると `pnpm-workspace.yaml` の `permissions` に記録されます。
- 連携先は、プロジェクトルートに既にある `.claude/skills`、`.agents/skills` などです。該当するディレクトリが無い場合は連携されません。`pnpm approve` の案内に従って連携先を選んでください。
- 連携されるのは直接依存だけです。間接依存、`pnpm dlx`、`pnpm deploy` は対象外で、`pnpm install --prod` では devDependencies の Skill も対象外です。
- 連携はシンボリックリンクです。pnpm が各ディレクトリの `.gitignore` に追記するため、リンク自体は commit されません。
- `skills: true` で承認すると、以後のバージョンで同梱される Skill もすべて連携されます。更新後は差分を確認してください。`skills: [utakata-ui]` のように名前を指定することもできます。
- 下の `npx skills` / `gh skill` と併用すると、同じ Skill が二重に配置されることがあります。どちらか一方に決めてください。

## 導入する [#install]

アプリのプロジェクトルートで実行します。`<ref>` には、導入するリリースのタグまたは完全なコミット SHA を指定します。リポジトリを clone する必要はありません。

```sh
npx skills add UtakataKyosui/Utakata-UI@<ref> --skill utakata-ui -a codex
npx skills add UtakataKyosui/Utakata-UI@<ref> --skill utakata-ui -a claude-code

gh skill install UtakataKyosui/Utakata-UI packages/react/skills/utakata-ui --pin <ref> --agent codex --scope project
gh skill install UtakataKyosui/Utakata-UI packages/react/skills/utakata-ui --pin <ref> --agent claude-code --scope project
```

これらのコマンドは各配布ツールの公開ドキュメントに基づく手順です。Utakata-UI 側では、特定のツール版・エージェント版での導入、認識、更新、削除をまだ検証していません。実行前に各ツールの最新のヘルプを確認し、導入後にエージェントが Skill を認識したかをアプリで確認してください。ツールを途中で切り替えると同じ Skill が二重に配置されることがあるため、配置先と追跡ファイルを確認してください。

## 手動でコピーする [#manual]

配布ツールを使えない場合は、導入したいタグまたはコミットの `packages/react/skills/utakata-ui/` を、エージェントのプロジェクト用 Skill ディレクトリにコピーします。コピー元の `<ref>` を控えておき、更新時にも同じ方法で差し替えてください。

## 更新する [#update]

固定する版を変える場合は、新しい `<ref>` を指定して導入し直します。更新後に、Skill 冒頭の対応範囲とアプリの `@utakata-ui/react` の版が合っているか確認してください。変更済みの Skill や、同名の管理されていない Skill がある場合は、差分を確認して退避してから上書きしてください。無条件の強制上書きは推奨しません。

## 削除する [#remove]

配布ツールに削除機能がある場合は、そのツールの手順を使います。ない場合は、Skill の配置先と追跡ファイルを確認し、`utakata-ui` の分だけを手動で削除してください。存在しない削除コマンドは使わないでください。AGENTS.md、CLAUDE.md、他の Skill には触れません。

## 参照の順序 [#order]

Skill は次の順に参照するよう案内します。詳しくは [MCP](/mcp) を参照してください。

1. `@utakata-ui/cli` の `info --json`（利用できる場合）、または `package.json`・`utakata.json`・実際の import で導入方式を確認する。
2. npm 版はインストール済みの manifest と型、コピー版はローカルのソースを読む。
3. 公開ドキュメントと MCP は補助とする。取得できない場合や版が異なる場合は、存在しない API を推測せず、アプリ内の型とソースを優先する。

## 限界 [#limits]

Skill は手順の案内であり、生成された UI のアクセシビリティを保証しません。キーボード操作、スクリーンリーダー、テーマ、拡大表示の確認は、アプリ側で行ってください。
