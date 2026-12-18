## Why

コンポーネント用のテストを毎回実行すると、同じ入力で完了した検証を繰り返す。現在の Chromium 差分選択にはスイートごとの成功履歴が必要である。

## What Changes

- Vitest と Chromium の独立したコンポーネントスイートを、認証済みの成功履歴から再利用する。
- CI サマリーに検証元の SHA、run、attempt を記録する。

## Capabilities

### New Capabilities

- `ci-suite-evidence`: スイート別の CI 検証証跡。

### Modified Capabilities

なし。

## Impact

Quality ワークフロー、Chromium ワークフロー、CI 証跡の生成と選択。
