## Why

#195 は、コンポーネントと公開フックを用途別の入口から読み込めるようにすることを求めている。今は `@utakata-ui/react` のルートだけが入口で、フックだけを使う利用者もコンポーネント一式の barrel を読み込む。フックを使う独自 UI のために内部ファイルを deep import する必要も生まれやすい。

## What Changes

- `packages/react/package.json` の `exports` に `./components` と `./hooks` を追加し、それぞれ実行用 JS と型宣言を指定する。ワイルドカードの subpath は追加しない。
- `src/components.ts`（`@utakata-ui/react/components`）は、コンポーネント・パーツ・Props などの型・Lism CSS のレイアウト用コンポーネントとスタイル用の型を公開する。フックは公開しない。
- `src/hooks.ts`（`@utakata-ui/react/hooks`）は既存の公開フック `useToastManager` と `useSidebar` を公開する。
- `useToastManager` と `useSidebar`（と Sidebar のコンテキスト）を、それぞれ `toastManager.ts` と `sidebarState.ts` に切り出す。`Toast.tsx` と `Sidebar.tsx` はそこから再 export するため、ルートの export と宣言は変わらない。フックだけの入口はコンポーネントのモジュールを読み込まない。
- ルートの export は増減しない。`componentManifest`・品質ルール・`matchRequest` はルート（manifest は `/manifest` も）に残す。`/manifest` と `/styles.css` も維持する。
- 日英の「はじめに」、パッケージ README、利用者向け Skill に新しい入口を記載する。
- AEL の `react_entry` に 2 つの barrel（`src/components.ts`・`src/hooks.ts`）を、`react_components` に切り出したモジュールを所有させる。barrel を `src/components/` の外に置き、切り出したモジュールを共通の部品として扱うのは、CI がコンポーネントごとのテストを選ぶ仕組み（`scripts/ci-suites.mjs`）を崩さないため。

破壊的変更はない。既存のルートからの import はすべてそのまま動く。新しいフック（`useAccessibilityRef`、`useFormResetKey`）の公開はこの変更に含めない。

## Capabilities

### New Capabilities

- `public-entry-points` — `@utakata-ui/react` のルート・`/components`・`/hooks` の公開範囲と、入口をまたいだ同一性を定める。

### Modified Capabilities

なし。

## Impact

影響する公開 export は、サブパス `@utakata-ui/react/components` と `@utakata-ui/react/hooks` の追加のみ。ルートの export・型・実行時の振る舞いは変わらない。コンポーネントの描画・キーボード操作・フォーカス・名前の扱いは変えないため、WCAG 2.2 の達成基準への影響はない。利用者は、`useToastManager` を `Toast.Provider` の内側で、`useSidebar` を `Sidebar.Provider` の内側で呼び出す必要がある（従来と同じ）。型の解決には `moduleResolution: "Bundler"` を使う（従来と同じ）。
