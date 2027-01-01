# Tasks

## 0. 仕様の定義

- [x] 0.1 `.ael/api-conventions.k` に要件、不変条件、決定、部品 `api_conventions` を定義し、`ael check --strict` の指摘が未実装のテストへの参照だけになることを確かめる
- [x] 0.2 `packages/api-conventions` を非公開のワークスペースパッケージとして作り、`pnpm install --frozen-lockfile` が通ることを確かめる

## 1. 公開 Props の列挙

- [x] 1.1 `scripts/public-api-jsdoc.mjs` の列挙処理を再利用し、公開部品と構成部品の自前 Props（名前、値の型、宣言元）を返す `packages/api-conventions/src/inspect.mjs` を作る。`Button`、`Alert.Root`、`Pagination.Link`、`Resizable.Group` が結果に含まれることをテストで確かめる
- [x] 1.2 共用体の1分岐だけにある Props を拾い、継承だけの Props と `never` の Props を除くことをテストで確かめる
- [x] 1.3 型を解決できない場合と列挙が 0 件の場合に失敗することを、違反例のテストで確かめる

## 2. 規則と判定

- [x] 2.1 `packages/api-conventions/src/rules.mjs` に `design.md` の決定4の規則と別名を定義し、値の語彙の判定を実装する。規則ごとの正例と違反例（語彙外の値、任意の `string`）のテストが通ることを確かめる
- [x] 2.2 別名、真偽値の名前、コールバックの判定を実装する。規則ごとの正例と違反例に加え、`isDateDisabled` を誤検出しないテストが通ることを確かめる
- [x] 2.3 違反の表示に部品名、Props 名、規則、候補を含め、表示内容をテストで確かめる

## 3. baseline と例外

- [x] 3.1 変更元の baseline を取得する処理を JSDoc の検査と共有できる形に切り出す。`pnpm exec vitest run packages/react/src/tests/public-api-jsdoc.test.tsx` が変更前と同じく通ることを確かめる
- [x] 3.2 baseline と初期一覧を作る。中身が `proposal.md` の4件と一致することを確かめ、差があれば規則か提案を見直す
- [x] 3.3 追加の拒否、別の値の追加の検出、解消済み項目の検出をテストで確かめる
- [x] 3.4 `Resizable.Group` の `onLayoutChange` を例外に登録する。根拠のない例外と使われない例外が失敗することをテストで確かめる
- [x] 3.5 `main` に #355 が入っていれば、`controlSize` の例外と `width` の語彙を加え、検査が通ることを確かめる。未マージなら #355 への申し送りを PR の説明に書く

## 4. CI・AEL・文書

- [x] 4.1 `scripts/ci-policy.mjs` に`packages/api-conventions/` を加え、それだけの変更でもテストのゲートが選ばれることを `pnpm test:ci` で確かめる
- [x] 4.2 実装後に `.ael/` のテスト参照が解決することを確かめて pin を更新し、`ael check --strict` で確かめる（人間のレビューが必要）
- [x] 4.3 規則表を `packages/api-conventions/README.md` にまとめ、規則データとの一致をテストで確かめる。`AGENTS.md` と `skills/utakata-component` から参照し、`pnpm test:agents` が通ることを確かめる

## 5. 統合確認

- [x] 5.1 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm check:jsdoc`、`pnpm check:fallow`、`pnpm spec:validate` が通ることを確かめる
- [x] 5.2 公開パッケージに規則データと検査が含まれず、公開型に差がないことを `pnpm build` の成果物で確かめる

## 6. レビューの Issue への対応

- [x] 6.1 baseline の増加を、再利用されない CI の検査で拒む（#378）。両方の baseline で、縮小後の再追加と、変更元を取得できない場合に失敗することをテストで確かめる
- [x] 6.2 本体と構成部品を漏れなく列挙し、実行時の公開 API・manifest と照合する（#379）。対象が欠けると失敗することをテストで確かめる
- [x] 6.3 非制御の分岐の型不一致を検出する（#380）。正しい制御・非制御の共用体が通ることも確かめる
- [x] 6.4 `variant`・`tone`・`color`・`kind` と、開閉のコールバックの区分を規則と文書に反映する（#381、#382）。別の概念は通り、別名は失敗することをテストで確かめる
- [x] 6.5 `controlSize` と `width` の語彙を先に加える（#383）。例外の登録は #355 と統合するときに行い、手元で統合したコードで検査が通ることを確かめる

- [x] 6.6 #355 に `main` を取り込み、`Field.Control` の `controlSize` を例外に登録する（#383）。実際の公開 API で、語彙外の値とほかの部品の `controlSize` を検出することをテストで確かめる

## 7. 名前の役割の明確化

- [x] 7.1 標準の名前に、渡すもの、渡さないもの、例を持たせ、違反メッセージと README に出す
- [x] 7.2 `errorMessage`・`<action>ErrorMessage`・`error` を区別し、違反例と正しい例をテストする
- [x] 7.3 独自の真偽値に `is` を必須とし、`on<State>Change` を `is<State>` とも対応させる
- [x] 7.4 公開済みの17件に新しい名前を加える
- [x] 7.5 古い名前を非推奨の別名として残し、型・描画・優先順位をテストする。baseline には v2 で削除するまで残す
