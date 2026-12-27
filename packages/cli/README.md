# utakata-ui CLI

Utakata UI 専用の **Base UI + Lism CSS** registry からのソース取得と、配色のアクセシビリティ検査を行う CLI です。`@utakata-ui/react` に同梱しています。Node.js 22 以降が必要です。CLI 自体の実行時依存はありません。

`@utakata-ui/react` をインストールしたアプリでは、次のように実行します。

```sh
pnpm exec utakata-ui --help
npm exec --no -- utakata-ui --help
```

インストールせずに使う場合は、CLI を同梱した公開済みの版（1.2.1 より後）を指定します。以下の例の `UI_VERSION` も同じ値です。

```sh
UI_VERSION="x.y.z"
npx -y "@utakata-ui/react@$UI_VERSION" --help
pnpm dlx "@utakata-ui/react@$UI_VERSION" --help
```

以前の独立したパッケージ `@utakata-ui/cli` と、コマンド、設定形式、終了コードは同じです。両方をインストールすると `utakata-ui` コマンドが重複するため、`@utakata-ui/cli` を削除してから `@utakata-ui/react` を更新してください。

配色検査は `utakata-ui a11y --config colors.json [--json]` で実行します。旧 `@utakata-ui/a11y-cli` の機能を統合しました。設定形式、判定、終了コードは共通です。詳細とローカル実行手順は [A11Y.md](./A11Y.md) を参照してください。

Utakata UI の標準の導入方法は npm パッケージ `@utakata-ui/react` です。この CLI は、コンポーネントの実装自体を書き換える必要がある場合の補助手段です。取り込んだソースは `@utakata-ui/react` の更新を受け取りません。

利用先の導入方式と実際の版は、読み取り専用の `utakata-ui info [--json] [--cwd path]` で確認できます。npm、ソースコピー、併用（`mixed`）、未検出（`none`）、判断できない状態（`unknown`）を区別し、依存の宣言範囲とは別に実際に解決した版、manifest・型・コピー先の場所を返します。ネットワーク接続、依存の導入、ファイルの書き込み、利用先コードや manifest の実行は行いません。JSON は `schemaVersion: 1` で、`info.schema.json` に形式を同梱しています。終了コードは 0＝調査完了、1＝一部または全部の調査失敗、2＝引数の誤りです。コピー版の来歴・変更有無は記録されていないため `null` / `unknown` を返し、registry URL から版を推測しません。出力には絶対パスが含まれます。

```sh
pnpm exec utakata-ui info --json --cwd apps/web
```

出力例は `info.schema.json` の `examples` にあります。参照先は `references.order` の順に使い、`per-import` は各 import が指す npm 版またはコピー版を参照するという意味です。公開ドキュメントの版は検証しないため、`references.public.versionMatch` は `unknown` です。出力の絶対パスは、公開する前に加工してください。

## GitHub から入れた古い Skill を消す

利用者向け Skill `utakata-ui` は `@utakata-ui/react` に同梱され、`node_modules` から入るものを使います。以前の手順で `gh skill install` や `npx skills add` を使って GitHub から入れたコピーが残っていると、エージェントが古い方を読むことがあります。`utakata-ui skills clean` はそのようなコピーを探し、確認してから消します。

```sh
pnpm exec utakata-ui skills clean --dry-run
pnpm exec utakata-ui skills clean
```

- 探す場所は、プロジェクトルートから git のルートまでの各ディレクトリにある `.claude/skills`、`.agents/skills`、`.codex/skills` と、ホームディレクトリの `.claude/skills`、`.agents/skills`、`.codex/skills`、`.config/agents/skills` です。
- 消すのは、`gh skill install` が SKILL.md に記録した取得元、または `npx skills` の `skills-lock.json` が、Utakata-UI リポジトリを指すコピーだけです。`node_modules` の同梱 Skill とそこへのリンク、記録のないコピー（手動でコピーしたものなど）、壊れたリンクは消さずに一覧に表示します。
- 古いコピーが残ったまま pnpm で承認すると、同梱の Skill は `pnpm-@utakata-ui+react-utakata-ui` という別名で連携されます。この別名も同梱の Skill として一覧に表示し、消しません。古いコピーを消した後に `pnpm install --force` を実行すると、`utakata-ui` に戻ります。
- シンボリックリンクはリンクだけを消し、リンク先はたどりません。
- 消す前に一覧を表示して確認します。端末以外から実行するときは `--yes` が必要です。`--dry-run` は一覧だけを表示します。
- ホームディレクトリのコピーは一覧に表示しますが、`--global` を付けたときだけ消します。
- `npx skills` のコピーを消した後も `skills-lock.json` に記録が残ります。復元されないよう、`npx skills remove utakata-ui` を実行するか、その記録を削除してください。
- 終了コードは 0＝完了（消す対象なしを含む）、1＝確認しなかった・削除に失敗した、2＝引数の誤りです。

`info` も同じ場所を読み取り、JSON の `skills.copies` に各コピーの種類（`package`、`gh-skill`、`skills-cli`、`untracked`、`broken`、`unreadable`）を返します。GitHub から入れたコピーがあるときは、テキスト出力に警告を表示します。`info` はファイルを消しません。

`init` で配信済み registry の URL と配置先を保存すると、以後の `list` / `add` で指定を省略できます。

```sh
npx -y "@utakata-ui/react@$UI_VERSION" init --registry https://example.com/registry/v1 --dry-run
npx -y "@utakata-ui/react@$UI_VERSION" init --registry https://example.com/registry/v1
npx -y "@utakata-ui/react@$UI_VERSION" list
npx -y "@utakata-ui/react@$UI_VERSION" add button --dry-run
npx -y "@utakata-ui/react@$UI_VERSION" add button
```

example.com は例示用です。実際の配信 URL に置き換えてください。

`init` はプロジェクトルートに `utakata.json`（`schemaVersion: 1`、`registry`、`directory`）を作り、共有 CSS と LICENSE をコピーして、Base UI と Lism CSS を自動インストールします。`packageManager` フィールド、lockfile の順に npm・pnpm・yarn・bun を判定し、未指定時は npm を使います。アプリの `package.json` が必要です。コンポーネントは `add` で追加します。グローバルエントリーから CSS を1度だけ読み込んでください。エントリーファイルは自動編集しません。

`init` は再実行できます。同じファイルは変更せず、異なる設定・CSS は `--overwrite` を指定した場合だけ上書きします。`--dry-run` では設定もCSSも書き込みません。ローカル registry のパスはプロジェクトルートからの相対パスで保存します。設定は `--cwd` のルート（省略時は実行ディレクトリ）のみを参照し、親ディレクトリは探索しません。

`init` を使わず、従来どおり `list` / `add` に `--registry` を渡すこともできます。明示した `--registry` / `--dir` は保存済みの設定より優先され、設定ファイル自体は変更しません。

- `--dir`: コピー先。既定は `src/components/utakata`。
- `--cwd`: 利用先プロジェクトのルート。コピー先はその下に限定します。
- `--dry-run`: 書き込みを行わず、予定を表示。
- `--overwrite`: 内容が異なる既存ファイルの上書きを明示的に許可。
- `init --no-install`: 依存を変更せず、インストール用コマンドを表示。
- `init --package-manager pnpm`: 依存を導入する package manager を指定。
- `init --palette '<JSON>'`: 任意の配色を保存し、配置先に `theme.css` を生成。

```sh
npx -y "@utakata-ui/react@$UI_VERSION" init --registry https://example.com/registry/v1 --palette '{"light":{"primary":"#6d28d9","on-primary":"#ffffff"},"dark":{"primary":"#c4b5fd","on-primary":"#1e1535"}}'
```

`palette` は任意の `light` / `dark` オブジェクトです。各配色には `primary`、`on-primary`、`surface`、`text`、`muted`、`border`、`danger` を部分指定でき、値は不透明な `#RGB` / `#RRGGBB` に限ります。省略した色はregistryの標準色を使います。未知のキー・空の配色・透過色・CSS式は書き込み前に拒否します。比率による自動調整は行わず、指定色の実画面での検証は利用側で行います。

パレット指定時は、`styles/styles.css` を読み込む代わりに配置先の `theme.css` をグローバルエントリーから1度だけ読み込みます。このファイルは内部で標準CSSを読み込み、OSの明暗設定ごとに色を上書きします。パレットは `utakata.json` に保存され、再初期化やコンポーネント追加でも維持します。変更するときは `init --palette '<JSON>' --overwrite` を使います。ドキュメントのテーマ画面から、選んだ配色を含むコマンドをコピーできます。

CLI は共有 CSS・型・補助コード・LICENSE も配置します。同一ファイルは変更せず、競合や不正な registry は書き込み前に拒否します。`init` は依存パッケージの lifecycle scripts を無効にします（Yarn は設定値、それ以外は `--ignore-scripts`）。Yarn のワークスペース自体のスクリプトは Yarn の動作に従います。`--no-install` を使った場合は表示されたコマンドを実行してください。`--dry-run` ではファイルも依存も変更しません。`add` は package manager を実行しません。

パレットなしの場合はグローバルエントリーから配置先の `styles/styles.css` を読み込みます。React・React DOM・TypeScript と CSS import を解決するバンドラーは利用先で用意してください。Tailwind CSS や `components.json` は不要です。

独自の `schemaVersion: 1`、`kind: "utakata-ui/catalog" | "utakata-ui/component"` 形式を使用します。registry のディレクトリも `--registry` に渡せるため、開発中はリポジトリの `bin/utakata-ui.mjs` からローカルで試せます。

詳しい導入・更新・配布手順はリポジトリの `packages/docs/docs/04-(advanced)/registry.md` を参照してください。

## License

MIT — 同梱の LICENSE を参照してください。
