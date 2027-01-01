## Why

#195 の残りとして、内部フック `useAccessibilityRef` と `useFormResetKey` の公開可否と契約を決める必要がある。Utakata-UI にないコントロールを自作する利用者は、組み込み部品と同じ「名前の付け忘れ」の診断を使えず、内部ファイルの deep import かコピーに頼ることになる。また、公開フックの一覧・説明・使用例を、Docs・MCP・Skill・配布型から見つけられない。

## What Changes

- `useAccessibilityRef(target, ref?)` と引数の型 `AccessibilityRefTarget` を `@utakata-ui/react/hooks` だけから公開する。ルートには追加しない。
- `useFormResetKey` は公開せず、理由を design.md に残す。
- 診断の内部実装は、同じ要素の同じ問題を ref の付け直しのたびに警告しないようにする。組み込み部品にも適用される。
- 公開フックの一覧を `metadata/hooks.ts` に置き、同梱の `dist/USAGE.md` に載せる。日英の「フック」ページ、使用例、Skill、README を追加・更新する。
- 公開 API の JSDoc 棚卸し（#177）の対象を `/components`・`/hooks` に広げ、同じ宣言の再 export は1件として扱う。

破壊的変更はない。

## Capabilities

### New Capabilities

- `public-hooks` — 公開フックの範囲、`useAccessibilityRef` の契約、一覧と文書の整合を定める。

### Modified Capabilities

なし。

## Impact

追加される公開 export は `/hooks` の `useAccessibilityRef` と `AccessibilityRefTarget` だけ。`useAccessibilityRef` は WCAG 2.2 の 4.1.2（名前・役割・値）と 1.3.1 に関わる付け忘れに気付くための開発時の補助で、適合を保証しない。role、ラベル、キーボード操作、名前の適切さは利用者の責任になる。
