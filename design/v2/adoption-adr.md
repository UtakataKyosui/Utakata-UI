# v2.0 の API 採用と移行判断

[#183](https://github.com/UtakataKyosui/Utakata-UI/issues/183)、実装と配布は [#184](https://github.com/UtakataKyosui/Utakata-UI/issues/184)。

**状態**　Effect の提供方針は決定。意味的なサイズ API と移行対象は PoC の証拠待ち。

## 決定済み

- Base UI の操作、フォーカス、Portal と Lism の Reset・レイアウトを維持する。現行の棚卸しが #181、継続／置換の判断条件が #163。
- Effect は React のイベントハンドラーから実行する日英レシピを提供する。公式 HTML host と両案で保存・検索の結果が同等で、公式案の DOM とライフサイクルの分割に対して安定性改善が確認されなかった。Router、汎用キャッシュ、DevTools は次版で再評価する。 [比較記録](../../EFFECT-UI-EVALUATION.md) · [#206](https://github.com/UtakataKyosui/Utakata-UI/issues/206)
- 汎用 `density`、Group、全コンポーネントへの同時展開、利用者への厳格 lint 配布は次版で再評価する。 [v2.0 の範囲 #163](https://github.com/UtakataKyosui/Utakata-UI/issues/163)

## 採用を決めるために必要な証拠

| 対象候補 | 既存の公開形 | 次の決定 |
| --- | --- | --- |
| Button と IconButton | `size=sm/md/lg`、Lism Props、既存の名前の契約 | 既定寸法・幅候補と同義 Props の扱い。反映後の実寸・フォーカス・互換性を #180 で確認 |
| Field.Control | HTML の `size`、Lism Props、関連づけを伴う合成 | `controlSize` 候補、ネイティブ属性の保持、名前・説明・エラーの検証を #180 で確認 |
| トークンと局所拡張 | レイヤー・テーマ変数、`className`、`style`、Lism Props | 公開変数一覧、CSS 優先順位、診断対象を #185 の比較で決定 |
| 代表画面 | 設定フォームと検索・編集 | #202 の課題・閾値に対し、比較結果と未検証項目を #185 から受け取る |

一覧の候補をすべて移行する判断は保留。#180 の配布しない試作、#185 の同一条件比較、人間の実測、実ズームと支援技術の証拠で判定する。採用後、この ADR に採用しなかった案の理由、旧 API→新 API の対応、互換層と非推奨の扱いを追記する。

## #184 に渡す変更単位と完了条件

1. ADR に部品単位の採否と順番を記録し、#192 の移行 Issue を紐付ける。対象外の既存部品は v1 の呼び方を維持する。
2. 部品単位で、公開型・JSDoc・CSS・manifest・日英の作例と移行ページ・MCP・Skill を同期。局所 CSS の正例、型／診断の負例、診断対象外のネイティブと外部部品を含める。
3. v1 利用アプリを用意し、npm とソースコピーの経路を別々に移行する。ビルド・SSR/hydration、キーボード、フォーカス、拡大、対応テーマ、配布物と参照先の版を確認する。試作段階の成果はこの配布検証と区別して記録する。
