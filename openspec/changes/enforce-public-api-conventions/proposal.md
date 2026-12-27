# Proposal

## Why

公開 Props の名前と値の語彙は、これまでレビューで揃えてきた。そのため、同じ「現在のページ」を `Pagination.Link` は `active`、`Sidebar.MenuButton` は `current` と呼ぶような揺れが残っている。v2（#163）で `width` や `controlSize` のような意味的な Props が増える前に、規則をデータにして CI で守れるようにする。

## What Changes

- 検出プログラムを、モノレポ内の非公開パッケージ `packages/api-conventions` として追加する。
- 命名と語彙の規則を1か所のデータで定義し、保守者向けの規則表を文書化する。
- 公開部品が自前で宣言した Props を型から列挙し、規則違反を既存の `pnpm test` で失敗させる。Base UI・Lism・HTML 由来の Props は対象外。
- 既存の違反は、減らすことだけができる baseline に記録する。初期値は次の4件。

  | 部品              | 違反                | 規則上の名前・値     |
  | ----------------- | ------------------- | -------------------- |
  | `Alert.Root`      | `variant="default"` | 見た目を表す語彙の値 |
  | `Alert.Feedback`  | `variant="default"` | 同上                 |
  | `ConfirmDialog`   | `errorMessage`      | `error`              |
  | `Pagination.Link` | `active`            | `current`            |

- 意図した例外は、理由と決定の参照先を付けて baseline とは別に登録する。
- この変更では公開 Props の改名・削除・別名の追加をしない。baseline の4件を直すかどうかは、別の変更で判断する。

## Capabilities

### New Capabilities

- `public-api-conventions`: 公開 Props の命名・語彙の規則と、その違反を検出する契約。

### Modified Capabilities

なし。

## Impact

- **公開 export**: 変更なし。破壊的変更なし。規則データと検査は npm パッケージに含めない。
- **影響するファイル**: `packages/api-conventions/`（新規、非公開）、`scripts/`、JSDoc の検査テスト、CI の対象範囲の判定、`.ael/`（人間のレビューが必要）、`AGENTS.md`、部品開発用の Skill。
- **依存**: 外部依存の追加なし。導入済みの TypeScript を使う。
- **アクセシビリティ**: 描画と挙動は変わらず、WCAG 2.2 A/AA の適合範囲にも影響しない。この検査は名前の形だけを見るもので、アクセシブルな名前や文言の妥当性は保証しない。利用者の責任範囲も変わらない。
- **v2 との関係**: #355 が追加する `Button` の `width` と `Field.Control` の `controlSize` は、`main` に入る時点で検査対象になる。`controlSize` は `design/v2/adoption-adr.md` の決定を根拠に例外として登録する。
