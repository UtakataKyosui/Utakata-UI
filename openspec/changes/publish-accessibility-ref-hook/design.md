## Context

`/components` と `/hooks` の入口は `split-public-subpaths`（#333）で追加済み。この変更は、そこで「公開候補」として残した2つのフックを扱う。公開後は semver の対象になるため、契約は後から広げられる最小のものにする。

## Goals / Non-Goals

Goals: 2つのフックの公開可否を決めて理由を残す。採用するフックの契約を型・JSDoc・テストで固定する。公開フックを Docs・MCP・Skill・配布物から見つけられるようにする。

Non-Goals: `labelInName`（WCAG 2.5.3 の照合）の公開、`useFormResetKey` の置き換え、`useSidebar` の戻り値の見直し、manifest への公開フックの追加。

## 全カスタムフックの分類

| フック                                                                     | 場所                | 分類                          | 用途と理由                                                                            |
| -------------------------------------------------------------------------- | ------------------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| `useAccessibilityRef`（公開用）                                            | `hooks.ts`          | 公開する（`/hooks` のみ）     | 独自コントロールの名前の付け忘れと参照切れを開発時に知らせる                          |
| `useToastManager`                                                          | `toastManager.ts`   | 公開済み（`/hooks` とルート） | Base UI の再公開。`Toast.Provider` の内側で使う                                       |
| `useSidebar`                                                               | `sidebarState.ts`   | 公開済み（`/hooks` とルート） | `Sidebar.Provider` の状態を読む。外では例外になる                                     |
| `useAccessibilityRef`（内部用）                                            | `accessibility.ts`  | 内部維持                      | 公開用と組み込み部品が共有する実装。組み込み部品名と `labelInName` を受け取る         |
| `useFormResetKey`                                                          | `formReset.ts`      | 内部維持                      | Base UI の補正専用。下の「公開しない理由」を参照                                      |
| `useIsoLayoutEffect`                                                       | `accessibility.ts`  | 内部維持                      | React 18 の SSR 警告を避けるだけの汎用処理で、このライブラリの機能ではない            |
| `useControllable`・`useValue`・`useMonth`・`useFormats`・`useFocusRequest` | `Calendar.tsx`      | 内部維持                      | Calendar の値・月・表示形式・フォーカス移動に結び付いている                           |
| `useFormReset`・`useDateValue`・`useForwardedInputRef`・`usePopoverState`  | `DatePicker.tsx`    | 内部維持                      | DatePicker の入力途中の文字列、リセット、開閉に結び付いている                         |
| `useOpenState`・`useConfirmation`・`useConfirmDialog`                      | `ConfirmDialog.tsx` | 内部維持                      | 確認処理の実行中に閉じない、という ConfirmDialog の規則を実装する。利用者は部品を使う |
| `useGroup`・`useNeighbours`・`useSplitterEvents`                           | `Resizable.tsx`     | 内部維持                      | Resizable の Context と隣り合う Panel に依存する                                      |
| `useRegisteredId`                                                          | `Chart.tsx`         | 内部維持                      | Chart の figure と説明の関連付けに使う Context に依存する                             |
| `useItemDiagnostics`                                                       | `Item.tsx`          | 内部維持                      | Item 固有の入れ子の誤りだけを診断する                                                 |
| `useIsMobile`                                                              | `Sidebar.tsx`       | 内部維持                      | Sidebar の境界幅専用。結果は `useSidebar().isMobile` で読める                         |

## Decisions

### `useAccessibilityRef` を公開する

- 契約は `useAccessibilityRef<T extends HTMLElement>(target: { name; fix?; nameFromContent? }, ref?: Ref<T>): (element: T | null) => void`。
- 公開用の関数は内部実装を薄く包む。内部実装は組み込み部品名の文字列も受け取るため、そのまま公開すると部品名の一覧が型に現れる。包むことで、診断と ref の処理は1つのまま、公開する入力を絞れる。
- 公開用の関数は `hooks.ts` に置く。ルートや `/components` からは参照されず、この入口だけのものだと分かるため。
- `target` はレンダーごとに新しいオブジェクトでもよい。各値を依存にするので、値が変わらない限り ref を付け直さない。
- ref の cleanup は、React 18 でも要素が外れたときに1回だけ呼ぶ。返り値がなければ `null` で呼ぶ。
- 同じ要素の同じ問題は、直るまで1回だけ警告する。以前は、インラインのコールバック ref を渡すと、レンダーのたびに同じ警告が出ていた。この修正は内部実装に入れ、組み込み部品にも適用する。
- 本番（`NODE_ENV` が `production`）では検査も監視も行わず、ref だけを渡す。pack 後の本番ビルドに診断の文言が含まれないことを、開発ビルドを対照にして検証する。
- `labelInName` は公開しない。後から追加しても破壊的変更にならないが、公開後に外すと破壊的になる。
- 警告の文面は互換性の対象にしない。

### `useFormResetKey` を公開しない理由

Base UI 1.9.0 の Checkbox で次を確認した（jsdom での一時的な確認）。

| 確認したこと                                       | 結果                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| 補正なしで `form.reset()` する                     | 内部の input は初期値に戻るが、`aria-checked` は `true` のまま残る |
| フォーカスのあるコントロールをリセットする         | DOM が作り直され、フォーカスは `body` に移る                       |
| コントロールの中に状態を持つ子を置いてリセットする | 子の状態も失われる                                                 |
| マウント後に `form` 属性で別のフォームへ付け替える | 新しいフォームのリセットに反応しない                               |

- 役に立つのは、チェック状態を React 側に持ち、隠れた input を1つ持つ Base UI の部品だけになる。ネイティブの input は自分で戻り、制御された値は利用者が戻すため、自作コントロールでは不要なことが多い。
- 再マウントによるフォーカスと子の状態の喪失は、汎用のフックとして保証できる動作ではない。DatePicker も別の方法（`useFormReset`）を使っている。
- 上流が修正されれば不要になる。公開すると、不要になった後も semver のために維持し続けることになる。
- 利用者は `Checkbox`・`Switch`・`RadioGroup` を使えば、この補正を受けられる。

### 一覧と文書

- 公開フックの一覧は `metadata/hooks.ts` に置く。Props 表を持たないため `componentManifest` には入れず、パッケージからも export しない（`/manifest` の公開範囲を広げないため）。`dist/USAGE.md` の生成元になる。
- 日英の「フック」ページは手書きにする。MCP は Docs のページをそのまま提供するため、`get_page` の `/hooks`・`/en/hooks` で読める。一覧・入口・両言語のページ・Skill の一致はテストで守る。

## Risks / Trade-offs

- 診断は代表的な名前の取得元だけを調べる。Shadow DOM の中の参照には対応せず、存在する要素を参照切れと警告しうる。JSDoc と Docs に制約として書く。
- 名前が同じ `useAccessibilityRef` が内部と公開の2つある。内部の改名は約40ファイルに及ぶため行わない。
- `form` 属性の付け替えに反応しない点は、`Checkbox`・`Switch`・`RadioGroup` にもある既存の制約で、この変更では直さない。
- AEL の `react_entry` の説明は「`/hooks` はルートと同じ宣言を再 export する」としている。`.ael/` の変更は人の承認が必要なため、修正案を PR に示す。
