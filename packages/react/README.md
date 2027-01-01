# @utakata-ui/react

Base UI と Lism CSS を基盤にした React コンポーネントライブラリです。
React / React DOM 18.3.1 以降を必要とします。

```sh
pnpm add @utakata-ui/react lism-css
```

```tsx
import { Button } from '@utakata-ui/react';
import '@utakata-ui/react/styles.css';

export function Example() {
  return (
    <Button variant="solid" w={{ base: '100%', md: 'auto' }}>
      保存
    </Button>
  );
}
```

CSS の `@import` を解決できる Vite 等のバンドラーを使用してください。
`styles.css` は Lism CSS 全体を含みます。アプリのエントリーで 1 度だけ import してください。
DOM を描画する部品・パーツは `p`・`g`・`w`・`fz`・`bgc`・`layout` などの Lism Props とレスポンシブ値を受け取ります。
既存の variant・size・ARIA・必須名の制約を維持します。状態管理だけの Root・Provider・Portal・Collection は対象外です。
`LismProps`・`LismStyleProps`・`WithLismProps` を型として再公開します。独自のスタイルは利用側でもアクセシビリティを再検証してください。
TypeScript は `moduleResolution: "Bundler"` を使用してください。
依存する Lism CSS の型定義は NodeNext の拡張子要件に対応していません。
公開仕様は `@utakata-ui/react/manifest` から参照できます。
コンポーネントと型は `@utakata-ui/react/components`、公開フックの `useToastManager`・`useSidebar` は `@utakata-ui/react/hooks` からも読み込めます。どちらも `@utakata-ui/react` と同じ実体で、ルートからの読み込みはこれまでどおり使えます。
独自コントロールの名前の付け忘れを開発時に知らせる `useAccessibilityRef` は、`@utakata-ui/react/hooks` だけから読み込めます。
構成、使用例、アクセシビリティ上の利用者の責任は、同梱の [利用ガイド](./dist/USAGE.md) で確認できます。
v1 から更新する場合は、[移行ガイド](https://utakata-ui.dev/migration-v2) で破壊的変更を確認してください。
Node.js 22 以降では、同梱の CLI `utakata-ui` で利用環境の確認（`info`）、配色の検査（`a11y`）、ソースの取り込み（`init`・`add`）ができます。`pnpm exec utakata-ui --help`、npm では `npm exec --no -- utakata-ui --help` を実行してください。Node.js の要件は CLI だけのもので、コンポーネントの対応環境には影響しません。詳細は同梱の [CLI ガイド](./dist/cli/README.md) を参照してください。
更新時の確認事項と変更点は、同梱の [変更履歴](./CHANGELOG.md) を参照してください。
詳細は [リポジトリ](https://github.com/UtakataKyosui/Utakata-UI) を参照してください。

## License

MIT — 同梱の LICENSE を参照してください。

## 配布型の検証環境

公開アーカイブの正例・負例（必須情報、禁止組み合わせ、spread、ラッパー）、
SSR、CSS/manifest import、ViteビルドをTypeScript 5.9.3で検証する。
対象はReact/React DOM 18.3.1 + @types/react 18.3.31 / @types/react-dom 18.3.7と、
React/React DOM 19.3.1 + 型定義19.3.0。peer範囲のすべてのバージョンを検証した意味ではない。
利用側でもstrictを有効にして`tsc --noEmit`を実行する。
動的文字列、JSX合成、独自CSS、anyなどによる型検査の迂回は別途検証する。
