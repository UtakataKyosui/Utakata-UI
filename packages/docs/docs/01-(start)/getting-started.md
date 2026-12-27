---

title: 導入方法
description: Utakata-UI を React アプリケーションに導入し、最初のコンポーネントを表示するまでの手順
---

v1 から更新する場合は、先に[v1 から v2.0 への移行](/migration-v2)で破壊的変更を確認してください。

## 必要な環境 [#requirements]

| 項目             | 要件                                           |
| ---------------- | ---------------------------------------------- |
| React・React DOM | 18.3.1 以降                                    |
| バンドラー       | CSS の `@import` を解決できるもの（Vite など） |
| TypeScript       | `moduleResolution: "Bundler"`                  |

## 1. パッケージを追加する [#install]

```sh
pnpm add @utakata-ui/react lism-css
```

npm なら `npm install @utakata-ui/react lism-css`、yarn なら `yarn add @utakata-ui/react lism-css` です。Base UI は依存関係として一緒に入ります。Lism の部品を直接 import できるよう、Lism CSS も直接依存に追加します。[Lism CSS を使う](/lism)でレスポンシブ Props とレイアウトの使い方を確認できます。

## 2. スタイルを 1 度だけ読み込む [#styles]

アプリのエントリー（Vite なら `src/main.tsx`、Next.js ならルートの `layout.tsx`）で、スタイルを 1 度だけ読み込みます。コンポーネントごとに読み込む必要はありません。

```tsx
import '@utakata-ui/react/styles.css';
```

色を変える場合は、このあとに CSS 変数を上書きします。手順は[テーマカラー](/theming)を参照してください。

## 3. コンポーネントを使う [#use]

コンポーネントは `@utakata-ui/react` から名前付きで読み込みます。

```tsx
import { Button, Field, Input } from '@utakata-ui/react';

export function ProfileForm() {
  return (
    <form>
      <Field.Root>
        <Field.Label>表示名</Field.Label>
        <Input name="displayName" autoComplete="nickname" />
      </Field.Root>
      <Button type="submit">保存</Button>
    </form>
  );
}
```

各コンポーネントが受け取る Props、パーツの組み合わせ方、インポートする名前は[コンポーネント一覧](/components)の各ページに記載しています。

### コンポーネントとフックを分けて読み込む [#subpaths]

コンポーネントと公開フックは、用途ごとの入口からも読み込めます。`@utakata-ui/react` からの読み込みはこれまでどおり使えます。

```tsx
import { Button, Toast } from '@utakata-ui/react/components';
import { useToastManager } from '@utakata-ui/react/hooks';
```

- `@utakata-ui/react/components` はコンポーネント、パーツ、Props などの型、Lism CSS のレイアウト用コンポーネントを公開します。フックは含みません。
- `@utakata-ui/react/hooks` は `useAccessibilityRef`、`useSidebar`、`useToastManager` を公開します。フックだけを読み込んだとき、コンポーネントのコードはバンドルに含まれません。使い方は[フック](/hooks)を参照してください。
- 同じ名前のものは、どの入口から読み込んでも同じ実体です。`useAccessibilityRef` は `@utakata-ui/react/hooks` だけにあります。`useToastManager` は `Toast.Provider`、`useSidebar` は `Sidebar.Provider` の内側で呼び出してください。入口を混ぜても Provider の状態は共有されます。
- `componentManifest`・品質ルール・`matchRequest` は `@utakata-ui/react` から読み込みます（manifest は `@utakata-ui/react/manifest` からも読み込めます）。
- 型の解決には `moduleResolution: "Bundler"` を使ってください。パッケージの `exports` に書かれていない内部ファイルは読み込めません。

## 4. エージェントに仕様を渡す [#agents]

Utakata UI は、AI エージェントとともに UI を構築する Agent Coding を前提としています。エージェントには [MCP](/mcp) で公開 API とアクセシビリティ要件を参照させ、コンポーネント仕様に沿って実装を進めてください。

## 公開しているコンポーネント [#exports]

UI コンポーネントは用途別に[コンポーネント一覧](/components)にまとめています。レイアウト用に Lism CSS の `Box`・`Stack`・`Flex`・`Grid`・`Container`・`Text`・`Heading` も `@utakata-ui/react` から読み込めます。

## アクセシビリティを保つ使い方 [#accessibility]

通常のテキスト付きボタンは追加の ARIA 属性なしで名前を持ちます。アイコンだけのボタンは `isIconOnly` と `aria-label` または `aria-labelledby` を指定します。名前の指定を省略すると TypeScript のエラーになります。

```tsx
<Button>保存</Button>
<Button isIconOnly aria-label="閉じる">
  <span aria-hidden="true">×</span>
</Button>
```

アイコンだけの操作では、`icon` と文字列の `label` を必須にする `IconButton` も使えます。`children`・`aria-label`・`aria-labelledby` は型で拒否され、アイコンは支援技術から隠れます。`label` の文言が操作を表しているかは型では確認できません。

```tsx
<IconButton icon={<CloseIcon />} label="閉じる" variant="ghost" />;
```

ほかのページへ移動する操作には、Button ではなく `LinkButton` を使います。見た目は Button と同じで、ネイティブのリンクを描画します。`href` と表示される文字が必須で、`type`・`disabled` などの Button 専用の Props は型で拒否されます。`target="_blank"` のときは `rel` に `noopener` が付きます。

```tsx
<LinkButton href="/signup">アカウントを作成</LinkButton>;
```

文字付きの操作で前後にアイコンを添えるときは、文字列の `label` を必須にする `ActionButton` も使えます。`label` が見える文字と名前を兼ね、`startIcon`・`endIcon` は支援技術から隠れます。`children`・`aria-label`・`aria-labelledby` は型で拒否されます。

```tsx
<ActionButton label="下書きを保存" startIcon={<SaveIcon />} />;
```

ラベル付きの 1 行入力欄では、文字列の `label` を必須にする `TextField` も使えます。ラベル・補足・エラーの関連付けは内部で生成され、`aria-label`・`aria-labelledby`・`aria-describedby`・`aria-invalid` は型で拒否されます。空でない `errorMessage` は入力欄を無効な値の状態にします。

```tsx
<TextField
  label="メールアドレス"
  type="email"
  autoComplete="email"
  description="領収書の送付にのみ使います。"
/>;
```

複数行の入力欄には、同じ書き方の `TextareaField` を使います。

```tsx
<TextareaField
  label="お問い合わせ内容"
  rows={5}
  maxLength={500}
  description="500 文字以内で入力してください。"
/>;
```

Field は `Field.Label`、Dialog は `Dialog.Title` を組み合わせます。説明は必要な場合に追加します。タイトルを型で必須にしたい一般的なダイアログには、`title`・本文・`closeLabel` を必須にする `TitledDialog` を、操作の確認には `ConfirmDialog` を使えます。用途別の入口が型で防げる誤用と防げない点は[用途別の入口と型の保証](/purpose-built-apis)にまとめています。Button・Field.Control・Dialog.Popup をはじめ、名前が必要な操作要素（フォーム部品・トリガー・ポップアップなど）は、開発時に名前の取得元の欠落や `aria-labelledby` / `aria-describedby` の参照切れを `[Utakata-UI a11y]` 警告で通知します。動的なラベル変更も再確認し、同じ警告の連発を抑えます。警告は画面を停止しません。

診断は一般的な名前の取得元を確認する補助機能であり、完全な Accessible Name 計算ではありません。複雑な参照関係、CSS 生成コンテンツや支援技術の実際の読み上げは axe と実機で確認してください。文字列型は空白の名前や文言の適切さを保証しません。`isIconOnly` を省略したアイコンだけの内容も型では判別できないため、DOM 検査が必要です。

本番ビルドでは `process.env.NODE_ENV` を `production` に置換してください（React と同じビルド前提）。本番では監視・警告を実行しません。SSR では DOM を参照しません。標準テーマを独自 CSS で変更した場合もコントラスト・フォーカス・拡大表示を再検証してください。

## ソースを取り込んで改変する場合 [#source]

コンポーネントの実装自体を書き換える必要がある場合に限り、[CLI でソースを取り込む](/registry)こともできます。取り込んだソースは npm パッケージの更新を受け取らず、型制約・開発時の診断・アクセシビリティの修正も自動では反映されません。通常は npm パッケージを使用してください。
