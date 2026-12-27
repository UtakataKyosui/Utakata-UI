# @utakata-ui/api-conventions

`@utakata-ui/react` の公開 Props について、名前と値の語彙が部品間で揃っているかを調べる、保守者向けの非公開パッケージです。npm には公開しません。

検査の対象は、公開部品とその構成部品（`Pagination.Link` など）が、このリポジトリで宣言した Props です。Base UI、Lism CSS、HTML 属性から継承しただけの Props は報告しません。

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

| 規則                     | 内容                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `vocabulary/size`        | `sm` `md` `lg`                                                                          |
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

## 標準の名前

| 標準           | 使わない別名                       |
| -------------- | ---------------------------------- |
| `open`         | `isOpen` `visible` `show`          |
| `onOpenChange` | `onOpen` `onClose` `onToggle`      |
| `disabled`     | `isDisabled`                       |
| `required`     | `isRequired`                       |
| `current`      | `active`                           |
| `variant`      | `appearance` `kind` `color` `tone` |
| `error`        | `errorMessage` `errorText`         |
| `description`  | `helperText` `hint`                |
| `startIcon`    | `leftIcon` `iconLeft`              |
| `endIcon`      | `rightIcon` `iconRight`            |
| `size`         | `controlSize`                      |
| `g`            | `gap` `spacing`                    |

`g` は Lism の Props です。`controlSize` は、ネイティブの数値 `size` と衝突する部品に限り、例外に登録できます。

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
- 規則の形には合うが、意味が合っていない名前。
- 状態と同じ名前の継承した Props が、別の意味を持つ場合。`Resizable.Group` の `layout` は Lism の Props で、`onLayoutChange` とは対応しません。
- `ed` で終わらない過去形（`onSent` など）。逆に、`onEmbed` のように原形が `ed` で終わる名前は誤って報告されるので、例外に登録します。
- CSS クラス名、`data-*` 属性、フック、型の名前。
- アクセシブルな名前や文言が適切かどうか。
