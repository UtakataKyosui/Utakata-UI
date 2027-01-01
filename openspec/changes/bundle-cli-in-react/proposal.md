## Why

#194 は、CLI を `@utakata-ui/react` に同梱し、利用者が別の `@utakata-ui/cli` を導入しなくても、同じ版のコンポーネント・型・manifest・CLI を使えるようにすることを求めている。今は CLI の版と UI の版が独立しており、組み合わせを利用者が管理している。

## What Changes

- `packages/react/package.json` に `bin.utakata-ui`（`dist/cli/bin/utakata-ui.mjs`）を追加する。`exports`・依存・peer 依存・`engines` は変えない。
- `@utakata-ui/react` の build が、`packages/cli` のソースから CLI 一式を `dist/cli` へ生成する。CLI の実装は `packages/cli` だけに置く。
- pack 後の配布物を検査する `scripts/verify-bundled-cli.mjs` を追加し、Quality と Release React が既に実行している `verify-react-package.mjs` から呼び出す。
- `packages/cli` の変更で、React の配布物の検査も実行する。
- README、日英 Docs、利用者向け Skill を同梱 CLI の実行方法へ更新し、`@utakata-ui/cli` からの移行表を載せる。

AEL（`.ael/`）の更新は人の承認が必要なため、この変更には含めない。同梱の決定を加える案を PR に記載する。

コマンド、オプション、`utakata.json` と配色検査の設定形式、`info` の JSON、終了コードは変えない。破壊的変更はない。npm への公開、`npm deprecate`、`release-cli.yml` の変更は含めない。

## Capabilities

### New Capabilities

- `bundled-cli` — `@utakata-ui/react` に同梱する CLI の構成、実行方法、ライブラリとの分離を定める。

### Modified Capabilities

なし。

## Impact

公開 export の増減はない。パッケージの利用者には `utakata-ui` コマンドが増える。コンポーネントの描画・操作・名前は変えないため、WCAG 2.2 の達成基準への影響はない。`a11y` が検査するのは宣言された配色だけで、画面全体の適合確認は従来どおり利用者の責任になる。

`@utakata-ui/cli` と両方をインストールすると `utakata-ui` コマンドが重複する。移行表で旧パッケージの削除を先に行うよう案内する。
