## Why

全検査が動く PR では、Chromium の全件検査（light/dark 各 5〜7 分）が全体の時間を決めている。また、ローカルで通した単体テストを CI で繰り返している。

## What Changes

- Chromium の各テーマを 2 つのジョブに分割し、統合したレポートで必須ルールを検査する。
- `pnpm test:local` で変更に関連する単体テストを実行し、成功をコミットのトレーラーに記録する。
- 同一リポジトリの PR では、入力が一致するローカルの成功があれば `unit` ジョブを省略する。main では CI で検証する。

公開 export とアクセシビリティへの影響はない。破壊的変更はない。必須ルール、テーマ、検査対象は減らさない。

## Capabilities

### New Capabilities

- `ci-browser-shards`: Chromium の分割実行と統合判定。
- `ci-local-unit`: ローカルの単体テスト結果による PR の `unit` ジョブの省略。

### Modified Capabilities

なし。

## Impact

Quality・Release React が使う `browser.yml`、CI の範囲選択・集約・証跡、`pnpm check`、Git フック。
