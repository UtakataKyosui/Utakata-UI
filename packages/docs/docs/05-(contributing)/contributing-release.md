---

title: npm リリース
description: '@utakata-ui/react と @utakata-ui/cli を npm に公開する手順と初回設定'
---

`packages/react` と `packages/cli` を MIT ライセンスで npm に公開します。ルート・docs は公開の対象外です。画面ごとの設定値、初回公開、Token が必要な場合の権限と GitHub Secrets の扱いは [npm 公開の設定手順](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/NPM-PUBLISHING.md) を参照してください。

## 公開の流れ [#flow]

通常の公開は main への push で、対象パッケージの `package.json` の `version` が増加したときに自動実行します。React は `packages/react/package.json`、CLI は `packages/cli/package.json` を唯一のバージョン基準とし、タグは公開トリガーにしません。バージョンが変わらない依存・メタデータ変更では公開しません。

| パッケージ          | workflow                                             |
| ------------------- | ---------------------------------------------------- |
| `@utakata-ui/react` | `Release React`（`.github/workflows/release.yml`）   |
| `@utakata-ui/cli`   | `Release CLI`（`.github/workflows/release-cli.yml`） |

手動実行は main を選択してください。既定の `release_mode: verify` で検証とパッケージ作成を行い、`token` / `oidc` を選ぶと検証後に公開します。現在の version をそのまま手動公開することもできますが、公開済みバージョンは再利用できません。

React では、公開するものと同じ tgz を一時的な外部プロジェクトにインストールし、型・SSR・CSS・manifest を確認し、Vite の production build も実行します。公開前には Quality と共通のブラウザー検証を light/dark 両テーマで実行します。公開前には実ブラウザーのキーボード・スクリーンリーダー・テーマ確認を別途記録してください。

## 初回公開前の設定 [#setup]

1. npm で `@utakata-ui` スコープの所有・公開権限と名前の利用可否を確認します。
2. GitHub の `npm` Environment は branch `main` だけを許可します。自動公開では公開時の手動承認を使わず、main の PR 品質ゲートで変更を検証します。
3. 初回は Granular Access Token（対象スコープへの公開権限と Bypass 2FA）を発行し、`npm` Environment の Secret `NPM_TOKEN` に保存します。Actions の `Release React` を main・`release_mode: verify` で確認後、`token` で実行します。
4. npm のパッケージ設定に Trusted Publisher を登録します。GitHub owner は `UtakataKyosui`、repository は `Utakata-UI`、workflow filename は `release.yml`（CLI は `release-cli.yml`）、environment は `npm` とし、`npm publish` の許可を有効にします。新しい設定は有効期限があるため、次の公開の直前に登録してください。

以後は対象の `package.json` の `version` を更新し、main にマージすると、検証後に OIDC で自動公開します。通常は OIDC を使い、初回用 Token は GitHub Environment Secret で管理します。認証情報をリポジトリに保存しません。CI は npm 11.5.1 以降を確認し、公開リポジトリでは provenance も付与します。

詳細は [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) を参照してください。

## CLI と registry [#cli]

`@utakata-ui/cli` は追加の実行時依存を持たず、Tailwind CSS や shadcn CLI・`components.json` を使用しません。CLI が取得するカタログとコンポーネントの JSON は `pnpm build:docs` が生成し、ドキュメントサイトから配信します。そのため CLI の変更を届けるには、CLI の npm 公開と docs のデプロイの両方が必要です。利用者向けの使い方とローカル確認は[ソースを取り込んで改変する](/registry)を参照してください。
