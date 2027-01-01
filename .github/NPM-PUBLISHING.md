# npm 公開の初期設定と運用

初回も以後も **GitHub Actions** から公開できます。各 Release の手動実行で
`release_mode` を選択します。既定は `verify`（検証のみ）です。

| release_mode | 動作                                   | 必要な設定                         |
| ------------ | -------------------------------------- | ---------------------------------- |
| `verify`     | 検証・pack・配布テストのみ             | npm の公開認証は不要               |
| `token`      | 検証後に npm へ公開。初回にも使用可能  | `npm` Environment の `NPM_TOKEN`   |
| `oidc`       | 検証後に npm Trusted Publishing で公開 | 対象パッケージの Trusted Publisher |

通常は各パッケージの package.json の version 増加を main への push で検出し、OIDC で自動公開します。タグは公開トリガーにしません。Token への自動切り替えは行いません。
この手順書の追加は、Token の発行・設定変更・公開を実行したことを意味しません。

## 1. アカウントとスコープを準備する

- npm アカウントのメール認証と 2FA を設定します。
- npm の `utakata-ui` ユーザーまたは Organization を所有し、対象パッケージを
  作成・公開できることを確認します。GitHub の所有者名とは別の権限です。
- Organization の場合は、メンバー・チームのパッケージ書き込み権限も確認します。
  `npm view` の E404 は、名前の利用可否やスコープの所有権の証明にはなりません。
- Node はルート `package.json` の engines、pnpm は packageManager の指定に合わせます。
  CI と同じく npm 11.5.1 以降を使用します。

## 2. GitHub の公開元を main に制限する

`npm` Environment の Deployment branches and tags は Selected branches and tags とし、
branch `main` だけを許可します。自動公開のため Required reviewers は設定しません。
main への変更は必須 Quality チェックで検証し、公開ジョブは同じコミットの配布物を検査します。

手動実行も main に限定されます。`release_mode: verify` は Environment を使用せず、
Secret を受け取らない検証モードです。通常の main 自動公開では OIDC を使います。

2026-11-11 JSTにユーザーの明示承認を受けて、既存 `npm` Environment の手動承認を解除し、
旧 `react-v*` / `cli-v*` / `mcp-v*` 許可を削除しました。読み戻しでは main のみ許可されています。
Secret・Trusted Publisher の値は変更していません。

## 3. 初回を GitHub Actions で公開する

1. 次の「Token の設定」に従い、公開権限を持つ Granular Access Token を発行し、
   `npm` Environment の Secret `NPM_TOKEN` に保存します。
2. 公開するバージョンを package.json で確認し、変更とこのワークフローを main にマージします。
   Quality と必要な手動確認が完了していることも確認します。
3. GitHub の **Actions → Release React → Run workflow** を開きます。
   **Use workflow from: main**、**release_mode: verify** を選んで検証します。
4. 検証成功後、同じ main のバージョンを確認し、**release_mode: token** で実行します。
   同じコミット、または検証に影響しない変更だけなら、同じ検証入力の PR・main Quality や前回の
   Release で成功した検証を再利用し、配布物の build・pack・配布テストだけを行います。
   すべて再実行するには **full_verification** を選びます。
5. 全品質チェックと配布テストが成功した後、指定したバージョンが公開されます。
   全検証と配布テストの成功後、テストしたものと同じ tgz を公開します。
6. 実行ログと npm のパッケージページで、バージョンと provenance を確認します。
   公開済みのバージョンは再利用できません。成功した同一バージョンの公開ジョブを再実行しないでください。

`npm publish` が成功しても、公開時のスキャンにより registry への反映が遅れる場合があります。
`Your package is being processed` と表示されたら、同一バージョンを再公開せず、
`npm view @utakata-ui/react@<version> version dist.integrity --prefer-online` で反映を確認します。
スキャンは通常約5分ですが、15分以上かかる場合もあります（[npmの公式案内](https://github.blog/changelog/2026-07-28-npm-publish-time-malware-scanning-and-dual-use-metadata/)）。

### CLI の配布

CLI のソースは `packages/cli` にあり、`@utakata-ui/react` の build が `dist/cli` へ同梱します。CLI の変更は **Release React** で公開されます。

`@utakata-ui/cli` は 0.3.1 まで公開済みの旧パッケージです。**Release CLI**（`release-cli.yml`）は残していますが、`packages/cli/package.json` の version を上げない限り公開されません。旧パッケージの扱いは次の案で、実施には管理者の承認が必要です。いずれも未実施です。

1. CLI を同梱した `@utakata-ui/react` を公開する。その版までは `@utakata-ui/cli@0.3.1` を案内する。
2. 公開した版の一時実行（`npx`・`pnpm dlx`）を npm registry から確認し、テーマ画面がコピーするコマンドを新しい版へ更新する。
3. `npm deprecate` で `@utakata-ui/cli` の全版に移行先を表示する。インストール済み・版固定の利用は動作し続ける。公開は取り消さない。
4. deprecate から 6 か月以上経ち、旧パッケージ固有の不具合報告が残っていなければ、`release-cli.yml`、`release-version.mjs` の `cli`、Trusted Publisher を削除し、`packages/cli` を private にする。

転送だけを行う新版は作らない案です。React などの依存が旧利用者に増えるうえ、0.3.1 はそのままで動作するためです。0.3.1 に重大な不具合が見つかった場合だけ、`packages/cli` から修正版を公開します。

ローカルで `npm login` や `npm publish` を実行する必要はありません。
公開権限の実確認は公開時に行われます。検証モードの成功だけでは認証・公開権限を確認済みにしません。

## 4. Trusted Publisher を登録する

npm の対象パッケージの **Settings → Trusted publishing → GitHub Actions** で登録します。
このリポジトリで入力する値は次のとおりです。

| パッケージ          | Organization or user | Repository   | Workflow filename | Environment name |
| ------------------- | -------------------- | ------------ | ----------------- | ---------------- |
| `@utakata-ui/react` | `UtakataKyosui`      | `Utakata-UI` | `release.yml`     | `npm`            |
| `@utakata-ui/cli`   | `UtakataKyosui`      | `Utakata-UI` | `release-cli.yml` | `npm`            |

Allowed actions では直接公開の `npm publish` を許可します。stage のみでは現在の CI は公開できません。
workflow はパスではなくファイル名を指定し、大文字小文字も一致させます。
CI は GitHub-hosted runner と `id-token: write` を設定済みです。
新規の Publisher 設定は作成後 2 日以内の初回成功が必要なため、次回公開の直前に登録します。
期限切れの場合は npm 側で削除・再作成します。
詳細は [npm Trusted Publishing 公式手順](https://docs.npmjs.com/trusted-publishers/) を参照してください。

公開対象の `packages/react/package.json` または `packages/cli/package.json` の version を
安定版の新しい値に更新してmainへマージします。React では `packages/react/src/metadata/release.ts` と
`packages/react/skills/utakata-ui/SKILL.md` の `metadata.version` と冒頭の版も同じ値にします（一致しなければCIが失敗します）。
対象パッケージのバージョンが増加した場合だけ、
品質チェック・build・pack・外部利用者テスト後に自動公開します。
バージョンが同じ変更は公開せず、低下・不正なバージョン・比較元の取得失敗はエラーになります。
タグからのバージョン抽出やタグpushによる公開は行いません。手動 `verify` は随時実行できます。

OIDC 公開の成功後、npm の Publishing access で Token による公開を禁止する設定を検討し、
不要な公開 Token を失効させます。パッケージページのバージョン・provenance と CI の結果を確認します。

## 5. 初回公開用の Token の設定

初回を Actions から公開するため、npm のプロフィールメニューから
**Access Tokens → Generate New Token** で Granular Access Token を発行します。

- Packages and scopes は公開対象だけを選び、直接公開には Read and write (publish and stage) を指定します。
  未公開パッケージの場合は所有する `@utakata-ui` スコープを対象にします。
- Organizations の管理権限は公開権限の代わりになりません。管理操作が不要なら No access にします。
- 有効期限は作業に必要な最短期間にします。非対話の Token 公開では Bypass 2FA と
  パッケージ側の Token 許可が必要です。対話公開では 2FA を使用します。
- Token 本文をチャット・Issue・PR・コマンド履歴・ログ・追跡対象の `.npmrc` に保存しません。
  作業後に失効させ、漏えい時は直ちに失効・再発行します。

発行画面の詳細は [npm の Token 作成手順](https://docs.npmjs.com/creating-and-viewing-access-tokens/) を参照してください。
ローカル利用時は、認証情報をユーザー側の保護された設定で管理します。

保存先は **GitHub Settings → Environments → npm → Environment secrets → Add secret**、
名前は `NPM_TOKEN`、値は発行した Token です。Actions の入力欄には Token を貼り付けません。
`release_mode: token` の公開ステップだけがこの Secret を読み取ります。
依存インストール・テスト・ビルドには渡しません。
一時 userconfig には環境変数の参照だけを書き、終了時に削除します。
公開時の lifecycle scripts は無効化し、検証済み tgz を npm registry へ公開します。
Secret 未設定・認証失敗時は失敗し、OIDC への自動切り替えはしません。

OIDC への移行が完了するまでは、Token を更新して `release_mode: token` で公開を継続できます。
移行後は Secret と npm 側の不要な Token を削除・失効させます。

## 6. 未設定・認証失敗の切り分け

- `pnpm verify:release-readiness` は読み取り専用です。ローカル認証、main の必須チェック、
  npm Environment の main 限定と手動承認がないことを確認し、不明な項目は unverified として非ゼロ終了します。
  ローカル認証は任意の補助確認です。Actions の Token/OIDC 公開にはローカルログインは不要で、
  ローカル未認証でも手動リリースできます。この preflight は公開ジョブの必須ゲートではありません。
- スコープ権限・Publisher の確認証拠を渡す方法は [CI ガイド](CI.md) を参照してください。
  現在の preflight の対象は React です。CLI は別に設定を確認します。
- ENEEDAUTH/E404 は、スコープ権限、Publisher の owner/repository/workflow/environment、
  `npm publish` 許可、有効期限、npm バージョン、`id-token: write` を確認します。
  E404 だけでパッケージが存在しないと断定しません。
- Environment 待ちやスキップでは、version 選択結果と main の許可パターンを確認します。
- バージョン重複は再試行で解決しません。公開済み内容を確認してから次のバージョンを準備します。

設定・公開の証拠には日時、対象バージョン、確認者、CI run、公開ページを記録し、認証情報は含めません。
