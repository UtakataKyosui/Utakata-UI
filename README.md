# Utakata-UI

[![npm](https://img.shields.io/npm/v/@utakata-ui/react?label=%40utakata-ui%2Freact)](https://www.npmjs.com/package/@utakata-ui/react)
[![Quality](https://github.com/UtakataKyosui/Utakata-UI/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/UtakataKyosui/Utakata-UI/actions/workflows/quality.yml)
[![License: MIT](https://img.shields.io/github/license/UtakataKyosui/Utakata-UI)](LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-support-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/utakatakyosui)

Lism CSS と Base UI を基盤にした、React・TypeScript 向けの AI-Native UI フレームワークです。

**[ドキュメント](https://utakata-ui-docs.vercel.app)** ・ [English docs](https://utakata-ui-docs.vercel.app/en) ・ [コンポーネント一覧](https://utakata-ui-docs.vercel.app/components)

## 特徴

- **AI-Native:** 公開仕様（manifest）を、AI エージェント向けの [Skill](https://utakata-ui-docs.vercel.app/skill) と [MCP](https://utakata-ui-docs.vercel.app/mcp) から参照できます。エージェントが仕様に沿って正確に実装できる API を目指します。
- **アクセシビリティが標準:** キーボード操作、フォーカス管理、ラベルと説明の関連付けをコンポーネントに組み込みます。[用途別のコンポーネント](https://utakata-ui-docs.vercel.app/purpose-built-apis)では、名前やラベルの付け忘れに型で気づけます。
- **Lism CSS × Base UI:** 操作の挙動は Base UI、見た目は Lism CSS と CSS カスタムプロパティで組み立てます。デザイントークンとテーマで見た目を調整できます。

## 導入

React / React DOM 18.3.1 以降が必要です。

```sh
pnpm add @utakata-ui/react lism-css
```

```tsx
import { Button, Dialog, Field } from '@utakata-ui/react';
import '@utakata-ui/react/styles.css';

function Example() {
  return (
    <>
      <Button variant="solid">保存</Button>
      <Field.Root>
        <Field.Label>メールアドレス</Field.Label>
        <Field.Control type="email" autoComplete="email" />
        <Field.Description>連絡先として使用します。</Field.Description>
      </Field.Root>
      <Dialog.Root>
        <Dialog.Trigger>詳細を開く</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Dialog.Title>詳細</Dialog.Title>
            <Dialog.Description>内容を確認してください。</Dialog.Description>
            <Dialog.Close>閉じる</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
```

`styles.css` は Lism CSS 全体を含むため、アプリのエントリーで 1 度だけ import してください。設定やテーマは[導入方法](https://utakata-ui-docs.vercel.app/getting-started)を参照してください。

## パッケージ

| パッケージ                                                             | 役割                                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------ |
| [`@utakata-ui/react`](https://www.npmjs.com/package/@utakata-ui/react) | UI ライブラリ本体と公開 manifest（標準の導入方法）     |
| [`@utakata-ui/cli`](https://www.npmjs.com/package/@utakata-ui/cli)     | ソース取得と配色の利用契約（コントラスト等）の検査 CLI |

コンポーネントの実装自体を書き換えたい場合は、CLI でソースを取り込めます（[ソースを取り込んで改変する](https://utakata-ui-docs.vercel.app/registry)）。

## コミュニティと開発への参加

- 質問・アイデア: [GitHub Discussions](https://github.com/UtakataKyosui/Utakata-UI/discussions)
- 不具合の報告: [Issues](https://github.com/UtakataKyosui/Utakata-UI/issues)
- 開発に参加する: [コントリビュータ向けページ](https://utakata-ui-docs.vercel.app/contributing)（開発環境、品質チェック、リリース、エージェントでの開発）

## 支援

開発を応援していただける場合は、[Buy Me a Coffee](https://buymeacoffee.com/utakatakyosui) からコーヒー 1 杯分の支援ができます。

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-utakatakyosui-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/utakatakyosui)

## ライセンス

[MIT](LICENSE)

---

## English

Utakata-UI is an AI-native React and TypeScript UI framework built on Lism CSS and Base UI. Accessibility is built into the components, and AI agents can read the public specification through the Skill and MCP.

```sh
pnpm add @utakata-ui/react lism-css
```

- [Documentation](https://utakata-ui-docs.vercel.app/en)
- [Installation](https://utakata-ui-docs.vercel.app/en/getting-started)
- [Contributing](https://utakata-ui-docs.vercel.app/en/contributing)
- [Discussions](https://github.com/UtakataKyosui/Utakata-UI/discussions)
- [Support on Buy Me a Coffee](https://buymeacoffee.com/utakatakyosui)
