---

title: v2 に備える
description: 1.3 で加わった Props の新しい名前と、v2 で変わる予定の内容
---

1.3 は v2 への移行期間です。Props の新しい名前を追加し、古い名前もそのまま使えます。**1.3 への更新で直す必要のあるコードはありません。** v2 では古い名前を削除するので、都合のよいときに置き換えてください。

## 改名した Props [#renamed-props]

渡す値と動作は変わりません。

| 部品                                                                           | 古い名前（非推奨） | 新しい名前            | 渡すもの                                                 |
| ------------------------------------------------------------------------------ | ------------------ | --------------------- | -------------------------------------------------------- |
| `TextField`、`TextareaField`                                                   | `error`            | `errorMessage`        | 今出ているエラーの文言                                   |
| `ConfirmDialog`                                                                | `errorMessage`     | `confirmErrorMessage` | 確定の操作に失敗したときに出す文言、または文言を作る関数 |
| `Pagination.Link`                                                              | `active`           | `isCurrent`           | 現在のページかどうか                                     |
| `Sidebar.MenuButton`                                                           | `current`          | `isCurrent`           | 現在の場所かどうか                                       |
| `Button`、`InputGroup.Button`、`Sidebar.Trigger`、`Toggle`、`ToggleGroup.Item` | `iconOnly`         | `isIconOnly`          | アイコンだけの操作かどうか。`true` では名前の指定が必須  |
| `Button`、`InputGroup.Button`、`Sidebar.Trigger`                               | `square`           | `isSquare`            | 正方形にするかどうか                                     |
| `Separator`、`Spinner`                                                         | `decorative`       | `isDecorative`        | 装飾だけで、支援技術に伝えないかどうか                   |

- `Toggle` と `ToggleGroup.Item` の `square` には効果がありません。改名せずに削除してください。
- `NavigationMenu.Link` の `active` は Base UI の Props なので、変わりません。
- `ConfirmDialog` では `errorMessage` が古い名前ですが、`TextField` では新しい名前です。一括置換ではなく、部品ごとに確認してください。
- 両方の名前を渡すと、新しい名前の値を使います。

```tsx
// 1.2 までの書き方（1.3 でも動きます）
<TextField label="氏名" error="氏名を入力してください" />
<Button iconOnly square aria-label="閉じる">×</Button>

// 新しい書き方
<TextField label="氏名" errorMessage="氏名を入力してください" />
<Button isIconOnly isSquare aria-label="閉じる">×</Button>
```

### 改名の理由 [#reasons]

同じ `active` や `error` でも、渡す値や役割が名前から分かりませんでした。真偽値は `is` で始め、文言は `Message` で終える名前にそろえ、型やコメントを見なくても渡す値が分かるようにしました。HTML と Base UI が決めている `disabled` や `open` などは変えません。

### 古い名前を探す [#find]

TypeScript のエディターでは、JSX に書いた古い名前に非推奨の印（取り消し線）が付きます。型検査は失敗しません。実行時の警告も出ません。JavaScript、`any` の値、spread で渡した値には印が付かないことがあるので、上の表の名前をプロジェクト全体で検索してください。

v2 でも古い名前が残っていると、エラーの文言や現在位置が、表示も読み上げもされなくなることがあります。

## v2 で変わる予定の内容 [#planned]

v2 の公開日は決まっていません。内容は公開までに変わることがあります。

- 上の表の古い名前を削除します。
- アイコンだけの操作（`IconButton` と正方形の `Button`）の `md` を、40×40 から 44×44 CSS px にします。
- `Button`・`LinkButton`・`ActionButton`・`Field.Control` の `md` の最小高さを、40 から 44 CSS px にします。
- `Field.Control`（チェックボックスとラジオを除く）を、flex の行などの中でも配置先の幅いっぱいに広げます。`Field.Root` の直下では、今も同じ幅です。

寸法の変更は、1.3 でも CSS 変数で先に試せます。

```css
:root {
  --ui-control-min-md: 2.75rem;
}
```

詳しくは[操作部品の寸法](/sizing)を参照してください。

## 更新手順 [#update]

### npm パッケージ

```sh
npm install @utakata-ui/react@^1.3.0
```

### ソースコピー（CLI）

コピーしたソースは npm の更新を受け取りません。共有ファイル（`styles/styles.css`、型、補助コード）は部品間で共通のため、**追加済みの部品をまとめて**取り込み直してください。先に `--dry-run` で上書きされるファイルを確認し、ローカルの編集は差分を見て適用し直します。

```sh
npx -y @utakata-ui/cli add button iconbutton field --overwrite --dry-run
npx -y @utakata-ui/cli add button iconbutton field --overwrite
```
