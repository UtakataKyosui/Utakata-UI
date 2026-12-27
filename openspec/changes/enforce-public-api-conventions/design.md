# Design

## Context

- `scripts/public-api-jsdoc.mjs` は、`src/index.ts` の公開 API を TypeScript で列挙し、ソースの一部を差し替えて違反例を作れる。
- `public-api-jsdoc.test.tsx` には、変更元の版の baseline と比べて「減る一方」を守る処理がある。
- `Dialog.Popup` のように専用の Props 型を公開していない構成部品がある。`*Props` 型だけを調べると漏れる。
- 試作では、公開部品の値から呼び出しの引数の型をたどり、構成部品を含む 285 件を約4秒で列挙できた（2026-12-27、`f554bd9`）。
- 仕組みは `@fluentui/react-conformance` 0.20.1 を参考にした。型から Props を読み、部品共通の規則を当て、例外を登録する。コールバック名について同パッケージが見ているのは過去形だけなので、規則の中身は独自に定める。

## Goals / Non-Goals

**Goals:**

- 規則を1つ変えれば、検査と規則表の両方に反映される。
- 失敗メッセージだけで、人間もエージェントも直し方が分かる。

**Non-Goals:**

- `Alert` の `variant="default"` の改名、非推奨化、別名の追加。
- 利用者向け lint の配布（ADR で次版に再評価と決定済み）。
- CSS クラス名、`data-*` 属性、フック、型名の規則。
- ref 転送、`className` の結合、Props の透過を調べる共通の描画テスト。型の検査とは仕組みが異なるため、別の変更で扱う。
- 名前が意味として適切かどうかの自動判定。

## Decisions

### 1. 非公開のワークスペースパッケージに置く

検出プログラム、規則データ、違反例を `packages/api-conventions`（`@utakata-ui/api-conventions`、`private`）にまとめる。規則は保守者向けの方針なので、公開パッケージに入れない。

| ファイル                                  | 役割                                     |
| ----------------------------------------- | ---------------------------------------- |
| `src/rules.mjs`                           | 語彙、別名、例外のデータ                 |
| `src/inspect.mjs`                         | 型から公開部品の Props を列挙する        |
| `src/check.mjs`                           | 規則の判定と、baseline・例外の照合       |
| `src/cli.mjs`                             | 手元で違反を一覧する                     |
| `baseline.json` / `baseline-initial.json` | 既存の違反と、初回の比較に使う固定の一覧 |

**代替案**: `metadata/` に置いて manifest と共有する案。利用者に配る manifest に内部方針が混ざるため採らない。値の一覧は引き続き manifest を正とし、検査はそこから作られた型を見る。

### 2. 専用の lint ではなく TypeScript の型検査 API を使う

規則の対象は、`Omit`、共用体、`WithLismProps` を解決した後の Props である。ファイル単位の構文を見る lint では判定できない。
**代替案**:

- Biome のプラグイン: 構文だけを見るため、解決後の型を扱えない。
- typescript-eslint: 型は使えるが、このリポジトリにない lint の系統が増える。
- API Extractor: 公開 API の差分は出せるが、命名の規則は別に要る。

### 3. 部品の値から Props を列挙する

公開部品とその構成部品について、本体と静的な構成部品の両方を再帰的に列挙し、呼び出しの引数の型を調べる。共用体は分岐ごとにたどる。宣言が `packages/react/src/` にある Props だけを「自前」とし、`never` と `undefined` だけの Props（禁止の表明）は除く。`on<State>Change` に対応する状態は、継承した Props も含めて探す。

React は大文字で始まる名前だけを部品として扱うので、自前の大文字の公開関数は、戻り値の型によらず部品とみなす。`string` や配列を返す部品も漏れない。部品とも Context とも構成部品の入れ物とも判断できない値は、飛ばさずに失敗させる。さらに、実行時の公開 API と manifest を検査対象と照合する。

状態の型は、同じ分岐の状態、同じ分岐の `default<State>`、ほかの分岐の状態の順に探す。最後の場合は、いずれか1つの分岐の型をすべて受け取れれば合格とする。比べられないときは `unresolved-state` として報告する。

### 4. 初期の規則

| 規則                     | 内容                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| `vocabulary/size`        | `sm` `md` `lg`                                                                                |
| `vocabulary/controlSize` | `sm` `md` `lg`                                                                                |
| `vocabulary/width`       | `hug` `fill`（文字列リテラルだけを受け付ける場合）                                            |
| `vocabulary/variant`     | `solid` `secondary` `outline` `ghost` `subtle` `destructive` `link`                           |
| `vocabulary/orientation` | `horizontal` `vertical`                                                                       |
| `vocabulary/side`        | `top` `right` `bottom` `left`                                                                 |
| `vocabulary/align`       | `inline-start` `inline-end` `block-start` `block-end`                                         |
| `alias`                  | 下の表                                                                                        |
| `boolean-name`           | 独自の真偽値は `is<State>`。HTML と Base UI にある名前はそのまま。否定形は不可                |
| `error-message`          | `errorMessage` は今の文言、`<action>ErrorMessage` は失敗に備えた文言、`error` は捕捉した値    |
| `callback-name`          | `on` + 過去形でない動作                                                                       |
| `change-callback`        | 対応する状態の Props があり、第1引数が新しい値。第2引数を渡す場合は Base UI の `eventDetails` |

| 標準                    | 別名として禁止                                                                  |
| ----------------------- | ------------------------------------------------------------------------------- |
| `open` / `onOpenChange` | `isOpen` `visible` `show` `isVisible` `isShown` / `onOpen` `onClose` `onToggle` |
| `disabled` / `required` | `isDisabled` / `isRequired`                                                     |
| `isCurrent`             | 真偽値の `current` `active` `isActive`                                          |
| `variant`               | `appearance`。`tone` `color` `kind` は見た目の形式を選ぶ場合だけ                |
| `errorMessage`          | 文言の `error` `errorText`                                                      |
| `description`           | `helperText` `hint`                                                             |
| `startIcon` / `endIcon` | `leftIcon` `iconLeft` / `rightIcon` `iconRight`                                 |
| `size`                  | `controlSize`（ネイティブの数値 `size` と衝突する部品だけ例外にできる）         |
| Lism の `g`             | `gap` `spacing`                                                                 |

名前は、型やコメントを見なくても何を渡すか分かるものにする。当初は `errorMessage` を `error` の別名としたが、`TextField.error`（今の文言）と `ConfirmDialog.errorMessage`（失敗に備えた文言）は役割が違い、統一すると曖昧になるため改めた。`current` はページ番号とも読め、`icon` と `iconOnly` は型でしか見分けられないので、独自の真偽値には `is` を付ける。`open` や `disabled` に `is` を付けると、同じ部品の中で HTML や Base UI の Props と名前が分かれるため付けない。

`variant` は見た目の形式、`tone` は意味、`color` は色、`kind` は内容の種類を表す。一律に別名とすると、グラフの色のような別の概念まで拒むため、`solid` `outline` `ghost` `subtle` `link` を受け付ける場合だけ別名とみなす。現在の自前の Props に `tone`・`color`・`kind` はない（2026-12-27 に全部品を確認）。`variant` の `destructive` は公開済みなので残す。

開閉の処理の完了は、Base UI と同じ `onOpenChangeComplete` とする。`onOpen` と `onClose` は、変更と完了のどちらの時点か分からないため、引き続き禁止する。

`Alert.Feedback` の `message` はエラー以外の通知にも使うため、別名に含めない。値だけを渡す `onValueChange` も違反にしない。変更の元になるイベントがない部品もあり、引数を後から足しても利用者のコードは壊れないためである。

**代替案**: 新しい Props 名をすべて辞書に登録させる案。部品固有の名前（`slides`、`keyboardStep` など）まで登録が要り、手間に見合わない。別名の表にない同義語は検出できないので、レビューで見つけたら表に足す。

### 5. 違反は値まで含めたキーで記録する

キーは `Alert.Root.variant|vocabulary/variant|default` の形にする。Props 単位にすると、記録済みの Props に別の違反を足しても通ってしまう。

### 6. baseline と例外を分ける

- **baseline**（`baseline.json`）: いつか直す既存の揺れ。増やせない。
- **例外**（規則データ内）: 直さないと決めたもの。理由と参照先が必須で、増やすときは PR の差分でレビューする。

最初の例外は `Resizable.Group` の `onLayoutChange`。サイズは意図して非制御で、継承した `layout` は Lism の別の意味の Props なので対にならない。理由の参照先は `.ael/api-conventions.k` の決定とする。OpenSpec の文書はアーカイブで移動し、参照が切れるためである。

2つ目は `Field.Control` の `controlSize`。HTML の数値 `size` をそのまま使えるようにするため、大きさの段階には別の名前が要る。参照先は `design/v2/adoption-adr.md`。例外は部品ごとに登録するので、ほかの部品の `controlSize` は別名の違反のままになる。

変更元の版を取得する処理は JSDoc の検査と共有する。初回は変更元に baseline がないため、JSDoc と同じく固定した初期一覧と比べる。

### 7. 既存の unit ゲートで実行し、baseline の減少だけは毎回確かめる

Vitest に載せれば、必須ゲートは増えない。ただし unit ゲートは同じ入力の成功結果を再利用し、比較元の版は入力に含まれない。そのため、直した違反を baseline ごと戻す変更が、古い成功結果で通りうる。baseline の増加は `scripts/check-baselines.mjs` で、再利用の対象にならない `scope` ジョブで毎回確かめる。JSDoc の baseline も同じである。`scripts/ci-policy.mjs` には、規則データか baseline だけの変更でもテストが動くように対象を足す。

### 8. AEL に不変条件として記録する

仕様は実装より先に `.ael/api-conventions.k` で定義する。「新しい命名違反は増えない」「型を解決できない部品を合格にしない」を不変条件とし、テストに結び付ける。所有者は新しい部品 `api_conventions` とし、`react` からの依存を禁止する。

## Risks / Trade-offs

- [例外が抜け道になる] → 理由と参照先を必須にし、使われない例外は失敗させる。妥当性はレビューで判断する。
- [型の書き方によって列挙から漏れる] → 解決できない型と列挙 0 件を失敗にし、代表的な部品と構成部品が列挙に含まれることを固定のテストで確かめる。
- [過去形の判定が `ed` で終わる動詞を誤検出する] → 該当したら例外に登録する。現在の自前のコールバックに該当はない。
- [テスト時間が延びる] → TypeScript のプログラムを1ファイル内で使い回す。違反例は小さな仮想ソースで試し、全体の再構築を避ける。

## Migration Plan

1. この変更を `main` に入れる。公開 API は変わらないため、版の更新は不要。
2. #355 は `main` を取り込むときに `controlSize` を例外に登録する。語彙には、`controlSize` と `width` を先に入れてある。使われない例外は失敗するので、例外は先に登録できない。#355 が先に入った場合は、この変更に含める。
3. 問題があれば、テストと規則データを取り消せば元に戻る。利用者への影響はない。
