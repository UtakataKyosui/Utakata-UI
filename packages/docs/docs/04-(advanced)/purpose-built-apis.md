---

title: 用途別の入口と型の保証
description: 用途別のコンポーネントが型で防げる誤用、防げないこと、利用側での型検査の手順
---

Utakata UI には、操作の目的ごとに必要な情報を Props で受け取る「用途別の入口」があります。名前やラベルを必須の Props にし、競合する属性を型で拒否するので、TypeScript の型検査で付け忘れや誤った組み合わせに気づけます。ラベルや説明の関連付けは、コンポーネントが内部で組み立てます。

## 用途別の入口 [#entries]

| 用途                 | 入口            | 型で必須                                                                                                                             | 型で拒否                                                                                                                                             | 自由に組み立てる場合     |
| -------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 文字付きの操作       | `ActionButton`  | 文字列の `label`                                                                                                                     | `children`・`aria-label`・`aria-labelledby`・`isIconOnly`・`isSquare`                                                                                | `Button`                 |
| アイコンだけの操作   | `IconButton`    | `icon`、文字列の `label`                                                                                                             | `children`・`aria-label`・`aria-labelledby`                                                                                                          | `Button` の `isIconOnly` |
| ページ移動           | `LinkButton`    | `href`、表示文字の `children`                                                                                                        | `type`・`disabled`・`aria-disabled`・form 系属性・`name`・`value`・`role`                                                                            | `<a href>`               |
| 1 行の入力           | `TextField`     | 文字列の `label`                                                                                                                     | `aria-label`・`aria-labelledby`・`aria-describedby`・`aria-errormessage`・`aria-invalid`・`children`・`render`・`value` と `defaultValue` の同時指定 | `Field` と `Input`       |
| 複数行の入力         | `TextareaField` | 文字列の `label`                                                                                                                     | `TextField` と同じ                                                                                                                                   | `Field` と `Textarea`    |
| 名前付きのダイアログ | `TitledDialog`  | 文字列の `title`、本文、`closeLabel`、`trigger` または `open` と `onOpenChange`                                                      | `aria-label`・`aria-labelledby`・`aria-describedby`・`role`                                                                                          | `Dialog` のパーツ        |
| 操作の確認           | `ConfirmDialog` | `title`・`description`・`cancelLabel`・`confirmLabel`・`onConfirm`・`confirmErrorMessage`、`trigger` または `open` と `onOpenChange` | `children`・`aria-label`・`aria-labelledby`・`aria-describedby`                                                                                      | `AlertDialog` のパーツ   |

拒否する属性は、直接書いた場合だけでなく、オブジェクトを spread した場合や、`ActionButtonProps` などの Props 型を受け取るラッパーを通した場合も型エラーになります。見える文字が名前になる場合、重ねて `aria-label` を付ける必要はありません。

## 用途別の入口と、組み立てる部品の違い [#composition]

`Field` と `Input`、`Dialog` のパーツのような組み立てる部品は、レイアウトを自由に決められる一方で、`Field.Label` や `Dialog.Title` を置いたかどうかを型で確かめることはできません。部品を置き忘れた場合は、開発時の警告と axe などの検査で見つけます。

用途別の入口は、必要な情報を Props として受け取り、構造を自分で組み立てるため、置き忘れを型で防げます。決まった配置で足りる場合は用途別の入口を、独自の配置が必要な場合は組み立てる部品を使ってください。どちらを使っても、キーボード操作、フォーカス、閉じる操作は同じ Base UI の基盤が受け持ちます。

## 型で確認できないこと [#limits]

型が保証するのは「必要な情報が渡されていること」と「拒否した組み合わせがないこと」です。次のことは型では確認できません。

- 文言が適切か、翻訳されているか。例えば `label="ボタン"` も型は通ります。
- 実行時に組み立てた文字列が空白だけでないか。空白の名前は開発時の警告で知らせます。
- `aria-describedby` などで指定した ID が実在するか。
- `render`、`trigger`、`actions`、本文に渡した任意の JSX の意味。例えば `trigger` に名前のないボタンを渡しても型は通ります。
- 独自 CSS による見た目、コントラスト、拡大表示。
- サイト全体のアクセシビリティ。

`any`、型アサーション（`as`）、`@ts-ignore` などで型検査を迂回したコードは保証の対象外です。

## アプリでの型検査の手順 [#typecheck]

1. `tsconfig.json` で `"strict": true` にします。
2. CI で `tsc --noEmit`（または使っているフレームワークの型検査）を実行し、型エラーがあれば失敗させます。
3. 用途別の入口の Props を自分のコンポーネントで受け取る場合は、`ActionButtonProps` などの公開型をそのまま使います。必須の Props を optional に変えた型を作ると、保証が失われます。
4. 開発時の `[Utakata-UI a11y]` 警告を解消し、axe などで計算された名前を確認します。警告は型エラーではなく、警告が出ないことはアクセシビリティの証明になりません。

型の検証は TypeScript 5.9 と、React 18（`@types/react` 18.3）、React 19（`@types/react` 19.3）の組み合わせで行っています。

## ライブラリ側で確認していること [#library-checks]

Utakata UI の CI は、配布する npm パッケージを独立したプロジェクトに入れ、正しい使い方が型検査を通ることと、必須の情報の欠落や拒否した属性が意図した型エラーになることを確認しています。また、渡した情報が正しい名前・説明・関連付けとして描画されることと、キーボード操作やフォーカスの戻り先を、単体テストと実ブラウザーで確認しています。スクリーンリーダーの実際の読み上げ、実際のブラウザーの拡大、OS のハイコントラストモードは自動では確認しておらず、各コンポーネントの手動の確認項目として残っています。
