# v2.0 の API 採用と移行判断

[#183](https://github.com/UtakataKyosui/Utakata-UI/issues/183)、実装と配布は [#184](https://github.com/UtakataKyosui/Utakata-UI/issues/184)、範囲は [#163](https://github.com/UtakataKyosui/Utakata-UI/issues/163)。

**状態**　意味的なサイズ指定を採用する（2026-12-22 決定）。#202 の採用閾値は満たしておらず、例外として扱う。最終承認はメンテナーによる本 ADR の PR マージ。対象部品一覧はマージ時点で固定し、#184 の実装はその後に着手する。

## 改定: 1.3.0 を移行期間にする（2026-12-28）

メンテナーの決定により、2.0.0 の前に互換を保つ 1.3.0 を公開する。以下の本文と食い違う場合は、この節を優先する。

- 1.3.0 に入れるもの: 3つの寸法トークン、`Button` の `width`、`Field.Control` の `controlSize`、改名した Props の新しい名前。古い名前は `@deprecated` の別名として同じ動作のまま残す。
- 1.3.0 で変えないもの: 標準の寸法（`--ui-control-min-md` は `2.5rem`）、`Field.Control` の幅、`--ui-button-square-size`。
- v2 で行うもの: 古い名前の削除、`md` の 44 px 化、`Field.Control` の幅を配置先に合わせる変更。
- 理由: 利用者が画面を壊さずに更新し、都合のよいときに新しい名前へ移れるようにする。破壊的変更を v1.x として公開しない、という制約は変えない。
- 本文の「互換レイヤー、非推奨期間は設けない」は、改名した Props については取り消す。実行時の警告は引き続き出さない。

## 根拠と例外

| 観点                                | 結果                                                                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| #202 の静的な閾値                   | **未達**。寸法 API の種類は 1→3、画面固有の CSS 宣言は 10→10（候補の共有 CSS を含めると増える）                                  |
| 人間の実装・仕様変更・生成後の修正  | **未計測**。時間短縮や誤りの削減は主張しない                                                                                     |
| 必須操作と安全性（Chromium の試作） | 実ズーム 200%・400%、フォーカス表示、ターゲット寸法、配布物の型・SSR・hydration が通過                                           |
| #202 が確認を求める項目             | 一部が未検証。#202 の基準では判定を保留する条件にあたり、この点も例外に含む                                                      |
| 現行版との差                        | 現行の入力欄はフォントによって 400% の Dialog からはみ出すが、候補は配置先の幅に収まる。結果行はコンテナー幅に応じて配置が変わる |

数値と条件は [試作の測定結果](size-layout-poc.md)、閾値は [比較基準](current-api-benchmark.md)。

**例外の理由**　メンテナーが 2026-12-22 に実装を指示した。根拠は実装の指示と上記の安全性の証拠であり、DX の改善は確認されていない。試作は Chromium とワークスペースの候補コードが対象で、実装後の検証を代替しない。

**再評価の条件**

- #202 の手順で人間の時間を測る。初回実装・仕様変更・生成後の修正のいずれかで中央値が 10% を超えて悪化した場合、または契約例外・回避用ラッパーが v1 より増えた場合は、対象を広げずに API を見直す。
- 上の計測で改善を確認するまで、`width`・`controlSize` 型の API を他の部品へ展開しない。
- 利用側から `className`・`style`・Lism の寸法指定による回避が繰り返し報告された場合は、語彙と段階を見直す。

## 決定

| 項目          | 決定                                                                                                                                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 公開トークン  | `--ui-control-min-sm` / `-md` / `-lg` = `2rem` / `2.75rem` / `3rem`。`utakata.tokens` レイヤーの `:root` に定義し、部品内で `max(24px, …)` を適用する。部品はローカルに再宣言しない |
| Button        | `size="sm \| md \| lg"` を維持。`width="hug \| fill"` を追加し、既定は `hug`                                                                                                        |
| IconButton    | 公開 API は変更しない。両軸の最小寸法をトークンから決め、正方形を保つ。`width` は追加しない                                                                                         |
| Field.Control | `controlSize="sm \| md \| lg"`（既定 `md`）を追加。ネイティブの `size`（数値）は HTML 属性のまま                                                                                    |
| 間隔          | 既存の `Stack` / `Flex` の `g` を使う。同じ意味の `gap` Props は追加しない                                                                                                          |
| 基盤          | Base UI と Lism CSS を継続。寸法は CSS で決め、JS の計測を追加しない                                                                                                                |
| Effect        | 日英の保存・検索レシピのみ。公式ランタイムは統合しない（[比較記録](../../EFFECT-UI-EVALUATION.md)・[#206](https://github.com/UtakataKyosui/Utakata-UI/issues/206)）                 |
| 次版で再評価  | 汎用 `density`、Group、全部品への展開、利用者への厳格 lint 配布、Effect UI の Router・汎用キャッシュ・DevTools                                                                      |

### 実装の契約

- **`width`**　`hug`（省略時を含む）は幅の CSS を追加せず、内容と親レイアウトに従う。縦並びの flex など、子を引き伸ばす親の中では v1 と同じく広がる。`fill` は `inline-size: 100%`、`min-inline-size: 0` とし、長い文言を折り返す（`white-space: normal`、`overflow-wrap: anywhere`）。
- **Lism との衝突**　`width` を指定した場合は、Lism の `w`・`min-w`・`max-w`・`sz`・`min-sz`・`max-sz` を型エラーにする。変数や spread 経由も、重複キーの `never` で拒否する。`width` を省略した場合、これらは v1 と同じく使える。`fx`・`fxg`・`fxb` は親レイアウトの指定として対象外。`any` などの動的な値、`className`、`style` は型では検出できない。
- **`controlSize`**　最小寸法に加え、文字と余白を同じ段階の `Input` に合わせる。最小寸法だけでは、標準の行高で `sm` と `md` の実寸が同じになる（試作は最小寸法だけを変えている）。公開 API の規則では `controlSize` は `size` の別名なので、`Field.Control` だけを例外に登録する（`packages/api-conventions/src/rules.mjs`）。
- **Field.Control の幅**　`inline-size: 100%`、`min-inline-size: 0`、`box-sizing: border-box` を適用する。`type="checkbox"` と `"radio"` は幅の指定から除く。
- **開発時診断**　寸法指定のための診断は追加しない。名前や関連付けの既存の診断を維持する。

## 採用しなかった案

| 案                                                | 理由                                                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 閾値未達として次版まで保留                        | メンテナーの実装指示を優先する。未達の事実と再評価の条件を残す                              |
| Field.Control でも `size="sm \| md \| lg"` を使う | ネイティブの数値 `size` と衝突し、既存の指定が壊れる                                        |
| 意味的な `gap` Props                              | `g` と同義の入口が増える                                                                    |
| IconButton への `width`                           | アイコン操作は両軸の最小領域が契約で、横に広げる用途を確認していない                        |
| 移行部品から Lism Props を全面的に外す            | 寸法と関係のない指定まで壊し、移行費用に見合う効果を確認していない                          |
| 別名の v2 部品や互換レイヤーを併存                | 同じ意図の入口が二つになる。改名は型エラーで見つかり、置き換えで済む                        |
| 密度・Group・全部品展開・厳格 lint                | 代表2画面で必要性を確認していない                                                           |
| Lism の置換、JS でのサイズ計測                    | [#163](https://github.com/UtakataKyosui/Utakata-UI/issues/163) の判断条件を満たす根拠がない |
| Effect UI ランタイムの統合                        | [比較](../../EFFECT-UI-EVALUATION.md)で安定性の改善を確認できなかった                       |

## 対象部品（固定）

**直接変更**　`Button`、`IconButton`、`Field.Control`。

**間接的に影響**（`ui-button` クラスの共有または `Button` の利用。影響は `md` の最小寸法トークン）

| 部品                                                           | 扱い                                                                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `LinkButton`、`ActionButton`                                   | CSS のみ追従。`width` は追加しない                                                                         |
| `ConfirmDialog`、`TitledDialog`、`Carousel`、`DatePicker`      | 内部の `Button` が追従。公開 API は変更しない                                                              |
| `InputGroup.Button`、`Sidebar.Trigger`                         | `ButtonProps` を受け継ぐため `width` も使える。型の正例・負例に含める（`InputGroup.Button` の既定は `sm`） |
| `Sidebar` の閉じるボタン、`ButtonGroup`、`render={<Button />}` | 追従。結合した見た目と折り返しを確認する                                                                   |

**対象外**（v1 の呼び方と CSS を維持）　`Input`、`TextField`、`Textarea`、`TextareaField`、`NativeSelect`、`Select`、`Combobox`、`InputOTP`、`Toggle`、`ToggleGroup`、`Pagination`、`Calendar`、`Toast`、`Command` と、上表にない部品。`Input` 系は `size="sm | md | lg"` を持ち、`Field.Control` のクラスを使わないため、今回の変更は及ばない。素の HTML、Lism プリミティブ、外部部品、アプリのコードも対象外。

## v1 の実寸と v2 の差

標準 CSS の描画値（CSS px、Chromium 159、ルート 16px、行高 28px、light。テキスト幅は内容による）。

| 部品                                      | v1 の高さ sm / md / lg（`min-height`） | v2 の見込み           |
| ----------------------------------------- | -------------------------------------- | --------------------- |
| `Button`・`LinkButton`・`ActionButton`    | 38 / 46 / 54（32 / 40 / 48）           | 標準の行高では同じ    |
| `IconButton`・`Button square`（幅＝高さ） | 32 / 40 / 48                           | 32 / **44** / 48      |
| `Field.Control`（テキスト入力）           | 46（40。段階なし、固有幅 274）         | 38 / 46 / 50、幅 100% |
| 対象外 `Input`・`NativeSelect`            | 38 / 46 / 50                           | 同じ                  |
| 対象外 `Toggle`（幅は内容による）         | 38 / 46 / 54                           | 同じ                  |
| 対象外 `Pagination` / `InputOTP`          | 40 / 48                                | 同じ                  |
| 対象外 `Select`・`Combobox` の入力        | 46                                     | 同じ                  |

`md` で見た目が変わるのは主に正方形のアイコン操作（40→44）。テキストを持つ部品は最小値が 40→44 になるが、標準の行高では実寸 46 のまま。行高や文字を小さくしたテーマでは高さが増える。44 のアイコン操作と、40 のままの `Pagination` などが並ぶ画面は寸法が揃わない。

`md` の最小寸法を v1 に戻すには、アプリの CSS に次の1行を置く（`Button`・`IconButton`・`Field.Control` の `md` と、共有部品に適用。`Field.Control` の幅は戻らない）。

```css
:root {
  --ui-control-min-md: 2.5rem;
}
```

## v1→v2 対応表

| v1                                  | v2                                             | 利用側の対応                                                |
| ----------------------------------- | ---------------------------------------------- | ----------------------------------------------------------- |
| `<Button size="md">`                | 同じ                                           | 変更不要                                                    |
| `<Button w="100%">`                 | そのまま使える。推奨は `<Button width="fill">` | 任意。両方は指定しない                                      |
| 固有の幅の `Button`                 | `w` を維持                                     | 変更不要                                                    |
| `<IconButton>`                      | 同じ                                           | `md` の 44 で配置を確認。戻す場合はトークンを上書き         |
| `<Field.Control>`                   | 既定 `controlSize="md"`、幅 100%               | 固有幅が必要なら `w` か局所 CSS                             |
| `<Field.Control size={20}>`         | 同じ（HTML 属性）。CSS の幅 100% が優先        | 文字数幅が必要なら局所 CSS で `inline-size: auto`           |
| 局所 CSS で変えた入力・ボタンの寸法 | `controlSize` / `size`、または公開トークン     | 後段レイヤーか非レイヤーの CSS は引き続き優先。実寸を再確認 |
| `Stack` / `Flex` の `g`             | 同じ                                           | 変更不要                                                    |

## 破壊的変更・互換レイヤー・非推奨

破壊的変更は、描画の差と、名前だけで役割が分かるようにする Props の改名。削除するのは、`Toggle` と `ToggleGroup.Item` で効果のなかった `square` だけ。

1. `IconButton` と `Button square` の `md` が 40→44 px。
2. `Button` 系と `Field.Control` の `md` の最小高さが 40→44 px（標準の行高では実寸同じ）。
3. `Field.Control` が固有幅ではなく配置先の幅になる。flex の行内に置いた画面は特に確認する。
4. 次の Props を改名する（2026-12-27 決定）。値と動作は変わらず、古い名前は型エラーになる。規則は `.ael/api-conventions.k` の `prop_names_state_their_role`。

| 部品                                                                           | v1             | v2                    |
| ------------------------------------------------------------------------------ | -------------- | --------------------- |
| `TextField`、`TextareaField`                                                   | `error`        | `errorMessage`        |
| `ConfirmDialog`                                                                | `errorMessage` | `confirmErrorMessage` |
| `Pagination.Link`                                                              | `active`       | `isCurrent`           |
| `Sidebar.MenuButton`                                                           | `current`      | `isCurrent`           |
| `Button`、`InputGroup.Button`、`Sidebar.Trigger`、`Toggle`、`ToggleGroup.Item` | `iconOnly`     | `isIconOnly`          |
| `Button`、`InputGroup.Button`、`Sidebar.Trigger`                               | `square`       | `isSquare`            |
| `Separator`、`Spinner`                                                         | `decorative`   | `isDecorative`        |

`Toggle` と `ToggleGroup.Item` が v1 で受け付けていた `square` は、効果がなかったため改名せず、型から外す（2026-12-27 決定）。

`NavigationMenu.Link` の `active` は Base UI の Props なので変えない。JavaScript から使う場合は型エラーが出ないため、上の名前を検索して置き換える。

`width` と `controlSize` は追加のみで、v1 の `ButtonProps` に `width` はない。互換レイヤー、実行時の非推奨警告、非推奨期間は設けない。移行はメジャー版の更新と移行ページで扱う。`w` は非推奨にしない。

v1 の公開形は、上記以外のすべての Props で継続する。

## 移行単位と順番

各単位の完了条件には共通項目を含む: 型の正例と負例、JSDoc、manifest と品質ルール、CSS、日英の Docs と作例、利用者向け [Skill](../../packages/react/skills/utakata-ui/SKILL.md)、OpenSpec の change（`pnpm spec:validate`）、`.ael/`（`ael check --strict`、人間のレビューが必要）、`pnpm lint`・`typecheck`・`test`・`build`・`lint:markup`・`test:a11y:browser`。MCP は manifest から生成されるため、生成結果を `test:delivery-routes` で確認し、生成ページは手で編集しない。

| 順  | 単位                     | 固有の完了条件と更新対象                                                                                                                                                                                                   |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | トークンと `Button`      | 3トークンと 24px の下限。`width` の型（衝突と spread の負例を含む）。共有・間接部品の寸法と折り返し。トークンを小さくしても 24×24 を保つ対照。`.ael/` に本 ADR の決定を追加                                                |
| 2   | `IconButton`             | 全 `size`・`variant` で両軸の寸法、フォーカス、強制カラー。manifest・JSDoc・Skill・Button の日英 Docs にある「32/40/48px」の記述を更新                                                                                     |
| 3   | `Field.Control`          | `controlSize` 3段階、ネイティブ `size` の保持、幅、名前・説明・エラーの関連、400% の Dialog、checkbox / radio / `render={<textarea />}` の描画                                                                             |
| 4   | 移行ガイドと利用側の確認 | 本 ADR の対応表・トークン・局所拡張・誤用例・再検証項目を日英で公開。v1 利用アプリを npm とソースコピーで別々に移行し、ビルド・SSR/hydration・操作を確認（[#186](https://github.com/UtakataKyosui/Utakata-UI/issues/186)） |
| 5   | 2.0.0 の公開             | 下の制約を満たし、`package.json` と `metadata/release.ts` を `2.0.0` にする。手動確認の結果と未検証項目を記録                                                                                                              |

単位ごとの Issue は本 ADR のマージ後に [#192](https://github.com/UtakataKyosui/Utakata-UI/issues/192) へ追加する（未作成）。

## リリース順と制約

**v2 の破壊的変更を v1.x として公開しない。**

- npm は `main` への push で `packages/react/package.json` の版の増加を検出し、`latest` に自動公開する（[公開手順](../../.github/NPM-PUBLISHING.md)）。指定できるのは `X.Y.Z` の安定版だけで、プレリリースの経路はない。
- Docs とソースコピー用 registry は版の更新を経ずに `main` の内容から配信される。実装を `main` に入れた時点で、ソースコピーの利用者に v2 が届き得る。

したがって順番は次のとおり。

1. 本 ADR（文書のみ）は `main` にマージできる。
2. `main` に未公開の v1.x の変更（[#193](https://github.com/UtakataKyosui/Utakata-UI/issues/193)）を出す場合は、v2 の実装より先に公開する。
3. v2 の実装は統合ブランチに集め、`main` へは `2.0.0` への版更新と同じマージで入れる。現行の Quality ワークフローは `main` 向けの PR と push だけで動くため、統合ブランチでの CI 実行は別に設定する。

2.0.0 の公開後に v1.x の修正を配る経路は現行のワークフローにない。必要になった場合は別に決定する。

## 未検証

- Firefox・Safari・製品版 Chrome と対応下限。候補を反映した後の Firefox・WebKit の回帰、ズーム、フォーカス表示。
- OS の強制カラー、実機、支援技術の出力、Blume 上の表示、第三者 UI との組み合わせ。
- 試作で扱っていない範囲: `fill` 以外の `width` と Lism の衝突型、`controlSize` の文字・余白、`lg` / `sm` の実装後の実寸、間接的に影響する部品。「v2 の見込み」は実装前の値。
- 実寸表は dark と他ブラウザーでは未測定。
- 人間の実装時間（上記の再評価条件）。
- Docs と registry の配信タイミングは設定ファイルからの判断で、配信サービス側の設定は未確認。
