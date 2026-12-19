---

title: 品質チェックと CI
description: アクセシビリティの品質ルール、自動検査、GitHub Actions の品質ゲートと静的解析
---

## アクセシビリティの品質ルール [#quality-rules]

`packages/react/src/metadata/quality.ts` に、ルール ID・要件・検証方法（`automated` / `manual`）・重大度（`error` / `warning`）・修正方法を定義しています。コンポーネント固有のルールは manifest の各コンポーネントの `qualityRules`、共通ルールは `sharedQualityRules` から参照できます。これらはライブラリの検証用メタデータです。公開ドキュメントでは使い方・Props・アクセシビリティ上の注意点を案内します。

公開 API の `evaluateQuality(rules, checks)` は各ルールを `passed` / `failed` / `unverified` で返します。`automatedPassed` は必須の自動検証がすべて成功したこと、`complete` は手動項目を含めて全ルールが成功したことを表します。警告の失敗は自動検証の合格を妨げません。手動項目は常に `unverified` として残し、CI の成功をアクセシビリティ全体の合格とは扱いません。現段階では手動確認結果の記録・承認機能はなく、リリース時に実行環境と確認結果を別途記録してください。

## 自動検査 [#automated]

`pnpm test:a11y` は登録された自動ルールを検証します。Button の名前と無効化、Field のラベル・説明の関連付け、Dialog の名前・説明と Escape による閉鎖・フォーカス復帰をはじめ、各コンポーネントの metadata に登録した自動ルールを対象とします。必須の自動ルールが失敗、または検証処理が未登録なら CI が失敗します。ルール ID の重複や、存在しないルールに対する検証処理もエラーです。失敗時のレポートにはルール ID・要件・修正方法を含めます。

`pnpm test:a11y` では、Button の各 variant、Field のラベル・説明、開いた Dialog の portal を axe-core でも検査します。違反があればテストが失敗し、違反ルールと対象要素が表示されます。検査自体が動作していることも、名前のないボタンを検出するテストで確認します。jsdom ではレイアウトを評価できないため、色コントラスト検査のみ無効化しています。

## コンポーネントを追加・変更するとき [#changes]

- ルールと `packages/react/src/tests/accessibility.test.tsx` の検証処理を一緒に更新し、代表的な状態を追加してください。
- リリース前には実ブラウザーでコントラスト、Tab / Shift+Tab の順序、フォーカス表示、Dialog のフォーカス移動・閉じ込め・Escape・復帰、スクリーンリーダーでの読み上げを手動確認してください。
- 自動検査の成功は WCAG 適合全体を保証しません。

要件と検証の設計は [ACCESSIBILITY.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY.md) と [ACCESSIBILITY-VERIFICATION.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY-VERIFICATION.md) を参照してください。

## GitHub Actions の品質ゲート [#ci]

GitHub Actions の `Quality / accessibility` は main 向け PR・main への push・手動実行時に lint、型検査、a11y テスト、全テスト、ビルドを実行します。作業ブランチへの push とタグでは起動しません。マージを必ずブロックするには、リポジトリの branch protection でこのチェックを必須に設定してください。必須チェックを欠落させないため、Quality にはパスフィルターを設定しません。

PR は merge-base からの全差分に必要なゲートを選択し、main・手動実行は全ゲートを実行します。単体テスト、配布検証、Docs、light/dark のブラウザー検証を分割し、依存とブラウザーのダウンロードをキャッシュします。必要なジョブの skip・失敗・キャンセルは集約ゲートを失敗させます。ブラウザーの証拠台帳と手動の未検証一覧も成果物へ保存します。実行方針と保証範囲は [.github/CI.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/CI.md) を参照してください。

## 静的解析と Action のロック [#static-analysis]

Biome は CI で `pnpm exec biome ci .` を実行します。fallow は PR で `audit` を実行し、ベースブランチとの比較で新たな問題を検出します。Action と CLI はともに 3.38.1 に固定しています。PR コメントの投稿は行いません。

Action の依存は `.github/workflows/actions.lock` に記録します。workflow の `uses:` を変更したら `gh actions-lock` で更新し、workflow とロックファイルを一緒にコミットしてください。`gh actions-lock --verify` でオンライン検証、`--verify-local` で参照の網羅性をオフライン検証できます。CI では `.github/workflows/**` を変更する main 向け PR・main への push と、週次・手動実行時にオンライン検証します。同じ ref の古い実行はキャンセルします。

`verify-lockfile` は変更パスによって起動しないため、必須チェックには設定しないでください。パスフィルターで起動しなかった必須チェックは Pending に残ります（[GitHub の説明](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)）。
