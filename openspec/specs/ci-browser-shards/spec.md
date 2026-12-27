# ci-browser-shards Specification

## Purpose

Chromium のブラウザー検査を分割して時間を短縮しながら、分割しない場合と同じ必須ルールの確認を保証する。

## Requirements

### Requirement: 分割した Chromium 検査の統合判定

CI は各テーマの Chromium 検査を分割して実行するとき、すべての分割結果を統合し、全必須ルールの成功を確認しなければならない（MUST）。

#### Scenario: すべての分割が成功している

- **WHEN** 両方の分割結果があり、全テストと必須ルールが成功している
- **THEN** 該当するテーマのジョブが成功する

#### Scenario: 分割結果が不足または失敗している

- **WHEN** 分割結果の欠落、テストの失敗、スキップ、未実行のいずれかがある
- **THEN** 該当するテーマのジョブが失敗する
