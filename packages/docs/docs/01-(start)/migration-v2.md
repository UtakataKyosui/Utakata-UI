---

title: v1 から v2.0 への移行
description: Props の改名、操作部品のサイズ指定と寸法の変更点、更新手順、再確認する項目
---

v2.0 は、名前だけで役割が分かるように一部の Props を改名します。操作部品の寸法を意味で指定する API も追加し、一部の描画寸法を変えます。効果のある公開 Props は削除しません。実行時の非推奨警告はありません。

改名した Props の新しい名前と、寸法の API（`width`・`controlSize`・`--ui-control-min-*`）は 1.3.0 で先に使えます。1.3.0 で新しい名前に置き換えていれば、v2.0 で確認するのは寸法の変更だけです。

このページは v2.0 の内容を説明します。npm の `2.0.0` を使う手順は `2.0.0` の公開後に実行できます。公開状況は npm の版一覧（`npm view @utakata-ui/react versions`）で確認してください。

## 破壊的変更の一覧 [#summary]

| 変更                                                    | 影響を受けるアプリ                                                                | 気づき方                                         | 対応                                                      |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| [Props の改名](#renamed-props)                          | 表にある部品と Props を使うアプリ                                                 | TypeScript の型エラー。JavaScript では検索が必要 | 新しい名前に置き換える                                    |
| `Toggle`・`ToggleGroup.Item` の `square` を受け付けない | `square` を渡していたアプリ                                                       | TypeScript の型エラー                            | 削除する。v1 でも効果はなかった                           |
| [アイコン操作の `md` が 40px から 44px](#breaking)      | `IconButton` と正方形の `Button` を使うアプリ                                     | 画面で確認。型エラーは出ない                     | 配置を確認する。[元の寸法に戻す](#restore-v1)こともできる |
| [`md` の最小高さが 40px から 44px](#breaking)           | 行高や文字を小さくしたテーマ、チェックボックスなどに `Field.Control` を使うアプリ | 画面で確認。型エラーは出ない                     | 同上                                                      |
| [`Field.Control` が配置先の幅に広がる](#breaking)       | `Field.Root` の外や横並びの行に置いたアプリ                                       | 画面で確認。型エラーは出ない                     | 固有の幅が必要なら `w` か局所 CSS を指定する              |
| CSS 変数 `--ui-button-square-size` の上書きが効かない   | 公開文書にないこの変数を上書きしていたアプリ                                      | 画面で確認。型エラーは出ない                     | [`--ui-control-min-*`](#tokens) を使う                    |
| manifest の Props 名が変わる                            | `@utakata-ui/react/manifest` から古い Props 名を参照する道具                      | 参照した値が `undefined` になる                  | 新しい名前で参照する                                      |

この表にない公開 Props と部品は、v1 と同じように使えます。

### 変更の理由 [#reasons]

- **改名**: v1 では、同じ `active` や `error` でも、渡す値や役割が名前から分かりませんでした。真偽値は `is` で始め、文言は `Message` で終える名前にそろえ、型やコメントを見なくても渡す値が分かるようにしました。
- **寸法**: アイコンだけの操作を押しやすくするため、既定の大きさを 44×44 CSS px にしました。最小寸法は CSS 変数にまとめ、アプリごとに変えられるようにしました。
- **幅**: 入力欄が狭い画面ではみ出さず、`Field.Root` の外でも配置先にそろうようにしました。

## 改名した Props [#renamed-props]

値と動作は変わりません。古い名前は使えなくなるので、新しい名前に置き換えてください。

| 部品                                                                           | v1             | v2.0                  | 渡すもの                                                 |
| ------------------------------------------------------------------------------ | -------------- | --------------------- | -------------------------------------------------------- |
| `TextField`、`TextareaField`                                                   | `error`        | `errorMessage`        | 今出ているエラーの文言                                   |
| `ConfirmDialog`                                                                | `errorMessage` | `confirmErrorMessage` | 確定の操作に失敗したときに出す文言、または文言を作る関数 |
| `Pagination.Link`                                                              | `active`       | `isCurrent`           | 現在のページかどうか                                     |
| `Sidebar.MenuButton`                                                           | `current`      | `isCurrent`           | 現在の場所かどうか                                       |
| `Button`、`InputGroup.Button`、`Sidebar.Trigger`、`Toggle`、`ToggleGroup.Item` | `iconOnly`     | `isIconOnly`          | アイコンだけの操作かどうか。`true` では名前の指定が必須  |
| `Button`、`InputGroup.Button`、`Sidebar.Trigger`                               | `square`       | `isSquare`            | 正方形にするかどうか                                     |
| `Separator`、`Spinner`                                                         | `decorative`   | `isDecorative`        | 装飾だけで、支援技術に伝えないかどうか                   |

- `Toggle` と `ToggleGroup.Item` の `square` は、v1 でも型が受け付けるだけで効果がありませんでした。v2.0 では `isSquare` も型エラーになるので、改名せずに削除してください。
- `NavigationMenu.Link` の `active` は Base UI の Props なので、変わりません。
- TypeScript では、JSX に直接書いた古い名前が型エラーになります。JavaScript、`any` の値、spread で渡した値では検出されないことがあります。その場合、エラーの文言や現在位置が表示も読み上げもされなくなるので、プロジェクト全体を検索して置き換えてください。
- `ConfirmDialog` は、`TextField` と違って `errorMessage` が古い名前です。一括置換ではなく、部品ごとに確認してください。

```tsx
// v1
<TextField label="氏名" error="氏名を入力してください" />
<Button iconOnly square aria-label="閉じる">×</Button>

// v2.0
<TextField label="氏名" errorMessage="氏名を入力してください" />
<Button isIconOnly isSquare aria-label="閉じる">×</Button>
```

## 見た目が変わる点 [#breaking]

1. `IconButton` と `isSquare`（v1 の `square`）の `Button` の `md` が 40×40 から 44×44 CSS px になります。
2. `Button`・`LinkButton`・`ActionButton`・`Field.Control` の `md` の最小高さが 40 から 44 CSS px になります。標準の行高では実際の高さは 46 CSS px のままです。行高や文字を小さくしたテーマでは高くなります。`Field.Control` に `type="checkbox"` / `"radio"` を指定した場合は、実際の高さが 40 から 44 CSS px になります。
3. `Field.Control`（チェックボックスとラジオを除く）が、固有の幅ではなく配置先の幅になります。差が出るのは次の場合です。
   - `Field.Root` の外に直接置いた場合。ブロックや横並びの行の中で、固有の幅から配置先の幅に広がります。
   - 配置先が固有の幅より狭い場合。はみ出さずに縮みます。

   標準の `Field.Root`（grid）の中では v1 でも幅いっぱいに広がるため、多くの画面は変わりません。横並びの行に置いた画面は必ず確認してください。

`ConfirmDialog`・`TitledDialog`・`Carousel`・`DatePicker` の内部の `Button` と、`InputGroup.Button`・`Sidebar.Trigger`・`ButtonGroup` も同じ寸法に従います。`Input`・`TextField`・`Textarea`・`NativeSelect`・`Select`・`Combobox`・`Toggle`・`Pagination`・`Calendar` などは変わりません。そのため、44 のアイコン操作と 40 のままの部品が並ぶ画面では寸法が揃わないことがあります。

## v1 と v2.0 の対応 [#mapping]

| v1                                  | v2.0                                           | 対応                                                                                                      |
| ----------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `<Button size="md">`                | 同じ                                           | 変更不要                                                                                                  |
| `<Button w="100%">`                 | そのまま使える。推奨は `<Button width="fill">` | 任意。両方は指定しない                                                                                    |
| 固有の幅の `Button`                 | `w` を維持                                     | 変更不要                                                                                                  |
| `<IconButton>`                      | 同じ                                           | `md` の 44 で配置を確認。戻す場合はトークンを上書き                                                       |
| `<Field.Control>`                   | 既定 `controlSize="md"`、幅 100%               | 固有の幅が必要なら `w` か局所 CSS                                                                         |
| `<Field.Control size={20}>`         | 同じ（HTML 属性）。CSS の幅 100% が優先        | 文字数の幅が必要なら局所 CSS で `inline-size: auto`（`Field.Root` の中では `justify-self: start` も指定） |
| 局所 CSS で変えた入力・ボタンの寸法 | `controlSize` / `size`、または公開トークン     | 後段のレイヤーやレイヤー外の CSS は引き続き優先。実寸を確認                                               |
| `Stack` / `Flex` の `g`             | 同じ                                           | 変更不要                                                                                                  |

## 追加された指定 [#new-api]

### `Button` の `width`

`width="hug"`（既定）は幅の CSS を追加せず、内容と親レイアウトに従います。縦並びの flex や grid のように子を引き伸ばす親の中では、v1 と同じく広がります。`width="fill"` は配置先の幅になり、長い文言を折り返します。

`width` を指定したときは、Lism の `w`・`min-w`・`max-w`・`sz`・`min-sz`・`max-sz` が型エラーになります（spread で渡しても同じです）。`fx`・`fxg`・`fxb` は親レイアウトの指定として併用できます。`IconButton`・`LinkButton`・`ActionButton` と `isSquare` の `Button` に `width` はありません。`any` などの動的な値、`className`、`style` による指定は型では検出できません。

### `Field.Control` の `controlSize`

`sm`・`md`（既定）・`lg` を指定します。最小の高さ、文字、余白が同じ段階の `Input` に揃います（標準の高さは 38・46・50 CSS px）。ネイティブの数値 `size` は HTML 属性のままです。

### 寸法トークン [#tokens]

| 変数                  | 既定値    | 適用先                           |
| --------------------- | --------- | -------------------------------- |
| `--ui-control-min-sm` | `2rem`    | `size="sm"` / `controlSize="sm"` |
| `--ui-control-min-md` | `2.75rem` | 既定のサイズ                     |
| `--ui-control-min-lg` | `3rem`    | `size="lg"` / `controlSize="lg"` |

`Button` 系（`IconButton` を含む）と `Field.Control` が使います。どんな値にしても、有効な操作領域は 24×24 CSS px 未満になりません。部品自身はこれらを再定義しないため、`:root` やテーマの境界で上書きできます。Portal は DOM の祖先から継承するため、部分的なテーマで上書きする場合は Portal をその中にマウントします。

## `md` を v1 の寸法に戻す [#restore-v1]

アプリの CSS に次を追加します。`Button`・`IconButton`・`Field.Control` の `md` と、それらを使う部品が 40 CSS px の最小寸法に戻ります。`Field.Control` の幅は戻りません。

```css
:root {
  --ui-control-min-md: 2.5rem;
}
```

## 局所的に拡張する [#extend]

画面固有の調整は、次の順に試します。前の手段で足りる場合は、そこで止めてください。

1. 部品の Props: `size`・`controlSize`・`width`・`variant`、間隔は `Stack` / `Flex` の `g`。
2. 公開トークン: 複数の画面で共有する変更は、`:root` やテーマの境界で `--ui-*` 変数を上書きします。
3. 局所 CSS: その画面だけの調整は、アプリのクラスを `className` で付けて書きます。ライブラリの内部セレクターや CSS の生成順に依存しないでください。

```tsx
<Field.Root>
  <Field.Label>確認コード</Field.Label>
  <Field.Control className="code-field" size={8} />
</Field.Root>
<IconButton className="toolbar-action" icon={<SaveIcon />} label="保存" />
```

```css
/* 文字数に合わせた幅（レイヤー外の CSS はライブラリより優先） */
.code-field {
  inline-size: auto;
  justify-self: start;
}

/* 正方形を保つため、両方の軸を指定する */
.toolbar-action {
  inline-size: 3.5rem;
  block-size: 3.5rem;
}
```

### `style` を使う場合 [#style]

`style` は、実行時に決まる値など、その要素だけの指定に使います。通常はオブジェクトを渡します。型が状態を受け取る関数も認める部品では、関数も使えます。

```tsx
<Button style={{ marginBlockStart: offset }}>保存</Button>;
```

インラインの `style` は、テーマや局所 CSS の通常の宣言より優先します。そのため、同じプロパティはあとから CSS で上書きできません。テーマで変えたい値は `style` に書かないでください。`!important` を標準の拡張手段にしないでください。

素の HTML や外部のコンポーネントも同じ画面で使えます。名前・キーボード操作・フォーカスは、その要素自身の責任です。

### 自動では検出できないこと [#limits]

- 型が検査するのは公開 Props の組み合わせです（名前のないアイコン操作、`width` と Lism の幅の併用など）。`className`・`style`・CSS の内容、`any` を経由した値は検査しません。
- 開発時の警告は、ライブラリの部品にある名前や参照先の欠落などを知らせます。本番ビルドでは出ません。実際の寸法、操作対象の間隔、コントラスト、フォーカスの見え方は確認しません。素の HTML や外部のコンポーネントは診断の対象外です。
- Utakata UI は、寸法や `style` の使い方を検査する lint ルールを配布していません。アプリで lint を使う場合も、静的な検査だけでは描画後の寸法やフォーカス表示を保証できません。

局所的に調整した画面は、[再確認する項目](#recheck)をブラウザーで確認してください。局所的な調整でも、アクセシビリティの要件は免除されません。

## 誤用例 [#misuse]

```tsx
// 型エラー: width と Lism の幅は併用できません
<Button width="fill" w="10rem">保存</Button>
// 型エラー: isSquare の Button は width を持ちません
<Button isIconOnly isSquare width="fill" aria-label="追加">+</Button>
// 型エラー: IconButton に width はありません
<IconButton width="fill" icon="+" label="追加" />
// 型エラー: 意味的なサイズは controlSize です
<Field.Control size="lg" />
```

次は型で検出できません。避けてください。

```css
/* 24px の下限を打ち消し、操作しにくくなります */
.ui-button {
  min-height: 0;
  block-size: 1rem;
}
```

## 更新手順 [#update]

どちらの方法でも、先に作業内容をコミットしてください。

### npm パッケージ

```sh
npm install @utakata-ui/react@^2.0.0
```

型検査（`tsc --noEmit`）とビルドを実行します。CSS の読み込み（`@utakata-ui/react/styles.css`）は変わりません。

### ソースコピー（CLI）

コピーしたソースは npm の更新を受け取りません。共有ファイル（`styles/styles.css`、型、補助コード）は部品間で共通のため、**追加済みの部品をまとめて**取り込み直してください。上書きされるファイルを先に `--dry-run` で確認し、ローカルの編集は差分を見て適用し直します。

```sh
npx -y @utakata-ui/cli add button iconbutton field --overwrite --dry-run
npx -y @utakata-ui/cli add button iconbutton field --overwrite
```

registry は公開済みの npm の版とは別の時点の内容を配信することがあります。取り込んだ内容は差分で確認してください。

## 再確認する項目 [#recheck]

- 古い名前の Props が残っていないこと。特にエラー表示、現在位置の表示、アイコンだけのボタン。
- 320 CSS px の幅と 200%・400% のブラウザーズームで、横はみ出しや隠れる操作がないこと。
- 横並びの行に置いた `Field.Control` と、flex・grid の中の `Button`。
- アイコン操作が 44 になった場所の重なり、ツールバー、表の行の高さ、`ButtonGroup` の結合した見た目。
- 長い文言と翻訳した文言の折り返し。
- light / dark・強制カラーでのフォーカス表示と、Portal 内のテーマ。
- キーボード操作、名前・説明・エラーの読み上げ。

ライブラリの自動検査は、アプリの局所 CSS、翻訳、画面構成を検証しません。スクリーンリーダーの出力と実機での確認は、完成した画面で行ってください。
