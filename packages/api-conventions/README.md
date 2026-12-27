# @utakata-ui/api-conventions

`@utakata-ui/react` の公開 Props について、名前と値の語彙が部品間で揃っているかを調べる、保守者向けの非公開パッケージです。npm には公開しません。

検査の対象は、公開部品とその構成部品（`Pagination.Link` など）が、このリポジトリで宣言した Props です。Base UI、Lism CSS、HTML 属性から継承しただけの Props は報告しません。

大文字で始まる公開値は、次のように分類します。

- **呼び出せる値**: 戻り値の型によらず部品として調べます。静的な構成部品も再帰的に調べます。小文字で始まる関数とフックは対象外です。
- **Context**: 部品ではないので調べません。
- **上流からそのまま再公開した部品**（`Box`、`DirectionProvider` など）: 調べません。一覧は `src/public-api.test.mjs` にあります。
- **どれにも当てはまらない値とクラス部品**: 飛ばさずに失敗します。

テストでは、実行時の公開 API と manifest を検査対象と照合し、漏れがあれば失敗します。

## 実行方法

```sh
# 違反の一覧
node packages/api-conventions/src/cli.mjs

# このパッケージのテスト
pnpm exec vitest run packages/api-conventions/src
```

`pnpm test` にも含まれます。

## 規則

規則のデータは `src/rules.mjs` にあります。規則を変えるときは、この文書の表も同じ PR で直します。語彙、接頭辞、別名の表がデータと違うと、テストが失敗します。

語彙は一部だけを使っても構いません。任意の `string` や、数値などの別の型を受け付けると違反になります。

`width` だけは、文字列リテラルだけを受け付ける場合に限って調べます。`number | string` の `width` は CSS の長さで、語彙の対象ではありません。

| 規則                     | 内容                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `vocabulary/size`        | `sm` `md` `lg`                                                                          |
| `vocabulary/controlSize` | `sm` `md` `lg`                                                                          |
| `vocabulary/width`       | `hug` `fill`                                                                            |
| `vocabulary/variant`     | `solid` `secondary` `outline` `ghost` `subtle` `destructive` `link`                     |
| `vocabulary/orientation` | `horizontal` `vertical`                                                                 |
| `vocabulary/side`        | `top` `right` `bottom` `left`                                                           |
| `vocabulary/align`       | `inline-start` `inline-end` `block-start` `block-end`                                   |
| `alias`                  | 「標準の名前」の表にある別名を使わない                                                  |
| `boolean-name`           | 真偽値の Props を `is` `has` `hide` `no` `disable` で始めない（直後が大文字の場合だけ） |
| `callback-name`          | コールバックは `on` に過去形でない動作を続ける（`onConfirmed` ではなく `onConfirm`）    |
| `change-callback`        | `on<State>Change` には対応する状態の Props があり、第1引数で新しい値を受け取る          |

`change-callback` の違反は、次の値で区別します。

- `missing-state`: 対応する状態の Props がない。
- `event-argument`: 第1引数がイベントになっている。
- `missing-value`: 引数がない。
- `other-value`: 第1引数の型が状態の Props と合わない。
- `unresolved-state`: 状態か第1引数の型が `any` などで、比べられない。

型は共用体の分岐ごとに比べます。相手は次の順で決めます。

1. 同じ分岐の状態の Props（継承したものを含む）
2. 同じ分岐の `default<State>`
3. ほかの分岐の状態か `default<State>`。いずれか1つの分岐の型をすべて受け取れれば合格

制御と非制御で意図して違う型を渡す場合は、例外に登録します。

## 標準の名前

| 標準           | 使わない別名                  |
| -------------- | ----------------------------- |
| `open`         | `isOpen` `visible` `show`     |
| `onOpenChange` | `onOpen` `onClose` `onToggle` |
| `disabled`     | `isDisabled`                  |
| `required`     | `isRequired`                  |
| `current`      | `active`                      |
| `variant`      | `appearance`                  |
| `error`        | `errorMessage` `errorText`    |
| `description`  | `helperText` `hint`           |
| `startIcon`    | `leftIcon` `iconLeft`         |
| `endIcon`      | `rightIcon` `iconRight`       |
| `size`         | `controlSize`                 |
| `g`            | `gap` `spacing`               |

`g` は Lism の Props です。`controlSize` は、ネイティブの数値 `size` と衝突する部品に限り、例外に登録できます。

### `variant`・`tone`・`color`・`kind`

| Props   | 表すもの                   | 例                       |
| ------- | -------------------------- | ------------------------ |
| variant | 見た目の形式               | `outline`、`ghost`       |
| tone    | 意味や状態                 | `neutral`、`destructive` |
| color   | 色の指定、データに付ける色 | 系列の色                 |
| kind    | 内容の種類                 | `line`、`bar`            |

`tone` `color` `kind` が `solid` `outline` `ghost` `subtle` `link` のいずれかを受け付けると、`variant` の別名として違反になります。それ以外は別の概念として扱います。

`variant` の `destructive` は意味を表す値ですが、公開済みなので語彙に残しています。`tone` を持つ部品を加えるときは、同じ意味を両方の Props で選べるようにしないでください。この重なりは検査できないため、レビューで確かめます。

### 開閉のコールバック

| 知らせること             | 名前                                       | 例                     |
| ------------------------ | ------------------------------------------ | ---------------------- |
| 開閉状態の変更           | onOpenChange。第1引数は新しい状態          | 開く、閉じる、切り替え |
| 開閉の処理の完了         | onOpenChangeComplete（Base UI と同じ名前） | アニメーションの終了   |
| 開閉とは別の利用者の操作 | 操作の名前                                 | `onConfirm`            |

`onOpen` `onClose` `onToggle` は、変更の時点と完了の時点のどちらかが名前から分からないため、どの用途でも使えません。

## 違反の直し方

1. 失敗メッセージに出た部品名、Props 名、標準の名前または使える値を確かめます。
2. 新しい Props なら、メッセージに従って名前や値を直します。
3. 公開済みの Props なら、改名は利用者のコードを壊します。別の変更として、互換性の扱いを決めてから直します。
4. baseline にある違反を直したら、`baseline.json` からその項目を削除します。残したままだとテストが失敗します。

## baseline と例外

| 登録先                          | 対象                                 | 増やせるか                   |
| ------------------------------- | ------------------------------------ | ---------------------------- |
| `baseline.json`                 | いずれ直す、検査の導入前からある違反 | 増やせない                   |
| `src/rules.mjs` の `exceptions` | 規則から外すと決めた Props           | 理由と参照先があれば増やせる |

どちらも `部品.Props|規則|値` の形のキーで登録します。同じ Props でも、別の値の違反は新しい違反として扱います。

例外には `reason`（理由）と `decision`（決定を書いたファイルの、リポジトリ直下からのパス）が必要です。どちらかが空、ファイルがない、または当てはまる違反がなくなった場合は失敗します。直すのが手間だという理由だけで例外にしないでください。

`baseline-initial.json` は、変更元の版に `baseline.json` がないときの比較に使う固定の一覧です。編集しません。

## 検出できないこと

- 別名の表にない同義語。レビューで見つけたら `aliases` に加えます。
- 規則の形には合うが、意味が合っていない名前。任意の `string` を受け付ける `kind` で見た目を選ぶ場合も含みます。
- 状態と同じ名前の継承した Props が、別の意味を持つ場合。`Resizable.Group` の `layout` は Lism の Props で、`onLayoutChange` とは対応しません。
- `ed` で終わらない過去形（`onSent` など）。逆に、`onEmbed` のように原形が `ed` で終わる名前は誤って報告されるので、例外に登録します。
- 大文字で始まる補助関数。オブジェクトを1つ受け取るもの（`FormatDate(date: Date)` など）は部品として調べます。
- CSS クラス名、`data-*` 属性、フック、型の名前。
- アクセシブルな名前や文言が適切かどうか。
