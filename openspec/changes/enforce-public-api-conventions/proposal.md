# Proposal

## Why

公開 Props の名前と値の語彙は、これまでレビューで揃えてきた。そのため、同じ「現在のページ」を `Pagination.Link` は `active`、`Sidebar.MenuButton` は `current` と呼ぶような揺れが残っている。v2（#163）で `width` や `controlSize` のような意味的な Props が増える前に、規則をデータにして CI で守れるようにする。

## What Changes

- 検出プログラムを、モノレポ内の非公開パッケージ `packages/api-conventions` として追加する。
- 命名と語彙の規則を1か所のデータで定義し、保守者向けの規則表を文書化する。
- 公開部品が自前で宣言した Props を型から列挙し、規則違反を既存の `pnpm test` で失敗させる。Base UI・Lism・HTML 由来の Props は対象外。
- 既存の違反は、減らすことだけができる baseline に記録する。
- 名前だけで役割が分かるように、公開済みの Props に新しい名前を加える。1.3.0 を移行期間の版とし、古い名前も非推奨の別名として同じ動作のまま残す。古い名前の削除は v2 で行う。

  | 部品                                                                           | 前             | 後                    |
  | ------------------------------------------------------------------------------ | -------------- | --------------------- |
  | `TextField`、`TextareaField`                                                   | `error`        | `errorMessage`        |
  | `ConfirmDialog`                                                                | `errorMessage` | `confirmErrorMessage` |
  | `Pagination.Link`                                                              | `active`       | `isCurrent`           |
  | `Sidebar.MenuButton`                                                           | `current`      | `isCurrent`           |
  | `Button`、`InputGroup.Button`、`Sidebar.Trigger`、`Toggle`、`ToggleGroup.Item` | `iconOnly`     | `isIconOnly`          |
  | `Button`、`InputGroup.Button`、`Sidebar.Trigger`                               | `square`       | `isSquare`            |
  | `Separator`、`Spinner`                                                         | `decorative`   | `isDecorative`        |

- `Toggle`・`ToggleGroup.Item` の `square` には効果がないため、新しい名前を作らず非推奨にする。
- 意図した例外は、理由と決定の参照先を付けて baseline とは別に登録する。
- 両方の名前を渡したときは新しい名前の値を使う。`Alert` の `variant="default"` は baseline に残し、別の変更で判断する。

## Capabilities

### New Capabilities

- `public-api-conventions`: 公開 Props の命名・語彙の規則と、その違反を検出する契約。

### Modified Capabilities

なし。

## Impact

- **公開 export**: 増減なし。上の表の Props の改名は破壊的変更。規則データと検査は npm パッケージに含めない。
- **影響するファイル**: `packages/api-conventions/`（新規、非公開）、`scripts/`、JSDoc の検査テスト、CI の対象範囲の判定、`.ael/`（人間のレビューが必要）、`AGENTS.md`、部品開発用の Skill。
- **依存**: 外部依存の追加なし。導入済みの TypeScript を使う。
- **アクセシビリティ**: 描画と挙動は変わらず、WCAG 2.2 A/AA の適合範囲にも影響しない。この検査は名前の形だけを見るもので、アクセシブルな名前や文言の妥当性は保証しない。利用者の責任範囲も変わらない。
- **v2 との関係**: #355 が追加する `Button` の `width` と `Field.Control` の `controlSize` は、`main` に入る時点で検査対象になる。`controlSize` は `design/v2/adoption-adr.md` の決定を根拠に例外として登録する。
