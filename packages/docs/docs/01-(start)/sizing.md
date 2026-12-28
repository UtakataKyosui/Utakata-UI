---

title: 操作部品の寸法
description: ボタンの幅、入力欄のサイズ、最小寸法のトークンと、画面ごとの調整
---

ボタンと入力欄の大きさは、`size`・`width`・`controlSize` と CSS 変数で指定します。このページの指定は `@utakata-ui/react` 1.3.0 で追加しました。指定しなければ、大きさは 1.2 と変わりません。

## `Button` の `width` [#width]

- `hug`（既定）は幅の CSS を追加せず、内容と親レイアウトに従います。縦並びの flex や grid のように子を引き伸ばす親の中では広がります。
- `fill` は配置先の幅になり、長い文言を折り返します。

`width` を指定したときは、Lism の `w`・`min-w`・`max-w`・`sz`・`min-sz`・`max-sz` が型エラーになります（spread で渡しても同じです）。`fx`・`fxg`・`fxb` は親レイアウトの指定として併用できます。`IconButton`・`LinkButton`・`ActionButton` と `isSquare` の `Button` に `width` はありません。

## `Field.Control` の `controlSize` [#control-size]

`sm`・`md`（既定）・`lg` を指定します。最小の高さ、文字、余白が同じ段階の `Input` に揃います。幅は変わりません。HTML の数値 `size` もそのまま使えます。

## 最小寸法のトークン [#tokens]

| 変数                  | 既定値   | 適用先                           |
| --------------------- | -------- | -------------------------------- |
| `--ui-control-min-sm` | `2rem`   | `size="sm"` / `controlSize="sm"` |
| `--ui-control-min-md` | `2.5rem` | 既定のサイズ                     |
| `--ui-control-min-lg` | `3rem`   | `size="lg"` / `controlSize="lg"` |

`Button` 系（`IconButton` を含む）と `Field.Control` が使います。どんな値にしても 24 CSS px 未満にはなりません。`:root` やテーマの境界で上書きできます。Portal は DOM の祖先から継承するため、部分的なテーマで上書きする場合は Portal をその中にマウントします。

アイコンだけの操作を押しやすくするには、`md` を 44 CSS px にします。

```css
:root {
  --ui-control-min-md: 2.75rem;
}
```

`Input`・`TextField`・`Select`・`Toggle`・`Pagination` などはこの変数を使いません。並べて置く画面では、高さの違いを確認してください。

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
/* Field.Root の中で広げず、size の文字数に合わせる */
.code-field {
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

局所的に調整した画面は、[寸法を変えたあとに確認すること](#recheck)をブラウザーで確認してください。局所的な調整でも、アクセシビリティの要件は免除されません。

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

## 寸法を変えたあとに確認すること [#recheck]

- 320 CSS px の幅と 200%・400% のブラウザーズームで、横はみ出しや隠れる操作がないこと。
- ツールバー、表の行の高さ、`ButtonGroup` の結合した見た目と、隣の操作との重なり。
- 長い文言と翻訳した文言の折り返し。
- light / dark・強制カラーでのフォーカス表示。
