# Claude SDK Harness の試験運用

この文書は Utakata-UI のメンテナー向けです。公開ドキュメントには含めません。

試験結果は [#367](https://github.com/UtakataKyosui/Utakata-UI/issues/367) に記録します。

## 導入

- `.github/workflows/claude-harness.yml` は [claude-sdk-harness](https://github.com/UtakataKyosui/claude-sdk-harness/commit/470da4c63a2bb70a683942ba556d9d222eccd095) を commit SHA で固定しています。別の版に変えるときはレビュー・CI・Actions lock の同期を行います。
- このハーネスはリポジトリ所有者だけが書き込めるリポジトリを想定しています。Settings > Collaborators で書き込み権限を確認してください。外部の書き込み権限を持つ人がいる場合は、認証情報を登録しないでください。
- Settings > Secrets and variables > Actions の repository secrets に `CLAUDE_CODE_OAUTH_TOKEN`（所有者本人が `claude setup-token` で作る）か `ANTHROPIC_API_KEY` のどちらか一方を設定します。両方・未設定はエラーになります。値をIssue、PR、commitに書かないでください。
- 1回につき最大12往復、SDK の推定費用1 USDを上限として設定しています。API 料金またはサブスクリプションの利用枠を消費します。

## 最初の動作確認

ワークフローは既定ブランチに入ってから有効になります。所有者本人が通常の Issue / PR コメント欄に投稿してください。GitHub App 経由のコメントは対象外です。

```text
@claude --role reviewer このIssueの内容と未完了の点を短くまとめてください。IssueやPRは作成しないでください。
```

```text
@claude --role architect このPRが AGENTS.md と ACCESSIBILITY.md の要求を満たすか確認して、対象ファイルと懸念点を挙げてください。IssueやPRは作成しないでください。
```

Actions の Claude harness run、コメントの 👀 と 👍、結果本文、実行記録 artifact を確認します。レビュー・設計・保守の役割が動く `review` ジョブには contents: read、pull-requests: write、issues: write を与えています。

- どの役割も Issue を作成できます。コードの変更、ブランチの作成、Issue のクローズはできません。
- PR を作成できるのは `maintainer` だけで、既存のブランチからに限ります。Settings > Actions > General の「Allow GitHub Actions to create and approve pull requests」も有効にしてください。
- 権限を変えるときは、ワークフロー直下ではなく各ジョブの `permissions` を編集します。ジョブに `permissions` があると、直下の指定は使われません。

## implementation の試験

初期状態では無効です。Utakata-UI は Vercel のサイト公開と npm リリースがあるため、次を確認した後に Settings > Secrets and variables > Actions > Variables で `CLAUDE_IMPLEMENTATION_ENABLED` を `true` に設定します。

- Vercel など外部CIで、`claude/*` ブランチの変更が人の確認前に秘密情報またはデプロイ権限のある環境で実行されないこと。必要なら Preview の自動実行を停止する。
- main の必須 Quality check とリリース環境の保護を維持する。GitHub Actions の PR 作成を許可する。変更案を出す job と書き込む job はハーネス側で分離されている。
- PRが自動マージされないこと、生成したdraft PRのCIが承認待ちになることを確認する。承認前に差分を確認する。承認待ちにならない場合は変数を無効に戻す。

最初は専用の試験Issueで、開発者向けの小さなMarkdownファイルを追加する依頼を使います。

```text
@claude --role implementation CLAUDE-HARNESS-TRIAL.md に「初回確認」とだけ書いたMarkdownファイルを追加してください。他のファイルは変更しないでください。
```

生成された draft PR の差分と CI の承認待ちを確認後、同じ PR で次の依頼を投稿します。

```text
@claude --role implementation CLAUDE-HARNESS-TRIAL.md の「初回確認」を「更新確認」に変更してください。他のファイルは変更しないでください。
```

同一PR、同一ブランチにcommitが1つ追加されてCIが再度承認待ちになることを確認し、試験PRはマージせずクローズします。実験で作られたブランチの削除は内容を確認してから行います。既存の本番デプロイやリリースは変更しません。

## 停止

`CLAUDE_IMPLEMENTATION_ENABLED` を削除または `false` にすると書き込みの役割が停止します。レビューを含めて停止する場合は Actions の Claude harness workflow を無効化します。実行中のrunも停止したい場合はActionsからキャンセルします。
