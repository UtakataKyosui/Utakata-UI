---

title: 開発に参加する
description: Utakata-UI のリポジトリ構成、開発環境、コマンド、コミット前のチェック
---

このセクションは、Utakata-UI 本体やドキュメントの開発に参加する人向けです。アプリで Utakata-UI を使う方法は[導入方法](/getting-started)を参照してください。

開発の流れや質問は [GitHub リポジトリ](https://github.com/UtakataKyosui/Utakata-UI)の Issue・Discussions・Pull Request で扱います。

## 目指すところ [#goals]

**人と AI が共通の仕様をもとに UI を育てられ、必要なアクセシビリティが標準で組み込まれるフレームワーク。**

初回の実装だけでなく、生成されたコードを人が読み、修正し、継続して育てられることを重視します。次の原則を、API・仕様・検証を設計する際の判断基準にします。

- **仕様・実装・検証を一緒に育てる:** 用途、API、構成例、必須の部品、アクセシビリティ上の要件を、人にも AI にも参照できる形にします。変更時は実装・公開仕様・関連するテストをセットで更新します。
- **標準的な使い方で必要な配慮が入る:** キーボード操作、フォーカス管理、ラベルと説明の関連付けをコンポーネントに組み込みます。必須の部品や設定の不足は、型・開発時の警告・テストなど、検出に適した方法で気づける設計を目指します。
- **プロダクトの個性を育てられる:** 一貫した余白・文字・色・サイズを土台に、デザイントークンとテーマで見た目を調整できる設計を目指します。調整後も操作性とコンポーネントの意味を保つことを重視します。
- **担保する範囲を明確にする:** フレームワークは部品の意味、操作、状態の関連付けを検証します。利用側が決めるラベルの文言、画面全体の見出し構造、テーマ変更後のコントラストなどは、利用側で確認できるよう要件と確認方法を示します。

まずは Button・Field・Dialog で、仕様と検証の形式を確立します。例えば Dialog では、Props に加えて、アクセシブルな名前を与える条件や、閉じたときに起点へフォーカスを戻す動作も仕様と検証の対象にします。この形式を、以後のコンポーネントに広げます。型や開発時の警告による構成の不足検出などは、段階的に追加します。

## 設計方針 [#design]

- **Foundation:** Lism CSS の Box、Stack、Flex、Grid、Container、Text、Heading と CSS カスタムプロパティを利用します。
- **Behavior:** 操作を伴うコンポーネントのフォーカス・キーボード・ARIA 挙動は Base UI に委ねます。
- **Composition:** Field と Dialog は Base UI の compound parts を公開し、意味のある HTML と柔軟な合成を優先します。
- **AI Interface:** manifest は機械可読な公開仕様で、Agent Skill と、manifest から生成したドキュメントを検索・取得する Blume MCP の `search_docs`、`get_page` ツールから参照できます。`llms.txt` は入口を示します。
- **Quality:** Vitest、Testing Library、axe-core で代表コンポーネントを検証します。自動検査は手動のアクセシビリティ確認に代わるものではありません。

色・サイズは CSS カスタムプロパティで上書きでき、実行時 CSS-in-JS は使いません。manifest は公開 API の契約であり、Props や構成を追加するときは実装・テストと同時に更新します。

## リポジトリ構成 [#packages]

`packages` 配下を次のワークスペースに分けています。

| ディレクトリ     | パッケージ                    | 役割                                                   |
| ---------------- | ----------------------------- | ------------------------------------------------------ |
| `packages/docs`  | `@utakata-ui/docs`（private） | 一般公開用のドキュメントサイト                         |
| `packages/react` | `@utakata-ui/react`           | UI ライブラリ本体と公開 manifest（標準の導入方法）     |
| `packages/cli`   | `@utakata-ui/cli`             | ソース取得と配色の利用契約（コントラスト等）の検査 CLI |

docs は UI 本体をワークスペース依存として参照し、Blume の HTTP MCP でドキュメントを提供します。UI 本体は docs に依存しません。

公開仕様は `componentManifest` と `packages/react/src/metadata/manifest.ts` にまとめています。`packages/react/skills/utakata-ui/SKILL.md` は AI エージェント向けの実装ガイドです。リポジトリの開発用 Skill は `skills/` に置いています（[エージェントでの開発](/contributing-agents)）。

## 開発環境 [#setup]

開発には Node.js 24.16.0 以降の 24.x、または 26.3.0 以降と、pnpm 10.18.3 を使用します。Markuplint の optional Astro parser を含む開発依存の要件に合わせ、ルートの `package.json` の `engines.node` を定義しています。これはリポジトリ開発ツールの要件です。

```sh
pnpm install
pnpm test
pnpm build
pnpm typecheck
pnpm lint
pnpm check
```

`pnpm build` は各パッケージを依存順にビルドします。UI 本体のみは `pnpm --filter @utakata-ui/react build`、MCP を含む docs は `pnpm build:docs` を使用します。

## コミット前のチェック [#pre-commit]

Vite+ のコミットフックを使用します。`pnpm install` の `prepare` でフックを設定し、コミット時に `vp staged` から `pnpm check` を一度実行します。ステージした内容に対して lint・型検査・全テスト（a11y を含む）・ビルド・Fallow を実行し、失敗すればコミットを止めます。部分的にステージしたファイルの未ステージ部分は、`vp staged` が一時退避して検証後に戻します。自動修正は行いません。

Fallow は CI と同じ 3.38.1 を使い、`origin/main` との差分を検査します。初回と main 更新後には `git fetch origin main` で比較元を更新してください。手動での確認は `pnpm check`、フックの状態確認は `pnpm exec vp hooks status`、既存 clone への設定は `pnpm run prepare` です。生成される `.vite-hooks/_` と `.fallow` キャッシュはコミットしません。

## コンポーネントを変更するとき [#components]

DOM を描画する部品・パーツは Lism の `p`・`g`・`w`・`fz`・`bgc`・`layout` を受け取ります。レスポンシブ値は `Box isContainer` の内側で使います。`LismProps`・`LismStyleProps`・`WithLismProps` も再公開します。状態管理だけの Root・Provider・Portal・Collection はスタイル対象外で、既存の部品 Props と名前の型制約が優先します。

公開コンポーネントを変更するときは、`index.ts`、`manifest.ts`、関連する品質ルール、テスト、ドキュメントを一緒に更新します。手順と確認項目は[品質チェック](/contributing-quality)を参照してください。

## CI とリリース [#ci-release]

CI の実行方針は [.github/CI.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/CI.md)、`@utakata-ui/react` と `@utakata-ui/cli` の npm 公開手順は [.github/NPM-PUBLISHING.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/NPM-PUBLISHING.md) にまとめています。公開は、対象の `package.json` の `version` を上げて main にマージすると自動で行われます。

## リポジトリ内の資料 [#repository-docs]

詳しい方針や記録は、リポジトリ内の資料にまとめています。

- [AGENTS.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/AGENTS.md): 開発の共通指針
- [ACCESSIBILITY.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY.md): アクセシビリティの要件
- [ACCESSIBILITY-VERIFICATION.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY-VERIFICATION.md): 検証の設計
- [JSDOC-GUIDE.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/JSDOC-GUIDE.md): 公開 API の JSDoc
- [.github/CI.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/CI.md): CI の実行方針と保証範囲
- [.github/NPM-PUBLISHING.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/NPM-PUBLISHING.md): npm 公開の設定手順
