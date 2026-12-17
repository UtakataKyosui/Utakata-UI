# v2 のトークンとサイズ API 候補

[#178](https://github.com/UtakataKyosui/Utakata-UI/issues/178) の候補。寸法の基準は [#179](https://github.com/UtakataKyosui/Utakata-UI/issues/179)、CSS 機能は [#201](https://github.com/UtakataKyosui/Utakata-UI/issues/201)。公開範囲は #180・#185 の検証後に #183 で確定する。

| 層             | 候補                                                                                                                                                | 公開範囲                                                                                                                                 |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| プリミティブ   | 色パレット、余白 `0.25/0.5/0.75/1rem`、文字 `0.875/1/1.125rem`、角丸 `0.25/0.5rem`                                                                  | ライブラリ内部。テーマは意味を持つ次層を調整する                                                                                         |
| セマンティック | 現行 `--ui-color-*`（surface、text、border、primary、on-primary、danger 等）、`--ui-focus-ring`、`--ui-radius-control`、`--ui-control-min-sm/md/lg` | v2 のテーマ候補。既存の色・フォーカス・角丸は名前を維持する。control-min は `max(24px, 2rem)` / `max(24px, 2.75rem)` / `max(24px, 3rem)` |
| コンポーネント | `--_ui-control-min`、`--_ui-control-padding-inline`、`--_ui-control-gap`                                                                            | 部品内の寸法解決用。公開テーマ変数を参照する                                                                                             |

| 意図             | 候補と既定                                                                                                                                              | v1 互換と制約                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 操作部品のサイズ | Button / IconButton / Field.Control の `size="sm / md / lg"`。既定 `md`                                                                                 | Button と IconButton は既存名を維持。Field.Control はネイティブの数値 `size` が衝突するため `controlSize` を候補とし、従来の HTML `size` を流用しない |
| 横幅             | Button は `width="hug / fill"` 候補、既定 `hug`。Field は行内利用も考慮し、配置の幅を親から与える。IconButton は最小操作領域を両軸に適用                | `w` や同じサイズ軸の Lism Props との同時指定を移行型で拒否する候補。互換部品は既存の Lism Props を保持する                                            |
| 間隔             | 既存の Stack / Flex の `g` を標準にし、トークン候補に参照を向ける。固有の意味的 `gap` API は試作で必要性を判断                                          | `g` と新規 Props の同義の入口を常設しない。汎用 `density` は次のリリースで再評価                                                                      |
| 最小・最大       | 操作部品は `min-block-size` と論理方向の padding。表示領域は必要に応じ `min-inline-size: 0`、`max-inline-size: 100%`。Dialog 等の上限は配置先に合わせる | 高さを固定せず内容を折り返す。一律の `max-block-size` は設けず、Popup 等で必要ならスクロールとフォーカス可視性も検証                                  |

サイズ未指定は md を部品が解決し、公開トークン→部品内の参照値→計算済み CSS の順に適用する。次の型は衝突を示す試作で、スコープ内の互換 Props を棚卸ししてから対象キーを確定する。

```ts
type ButtonWidthCandidate =
  | { width?: 'hug' | 'fill'; w?: never }
  | { width?: never; w?: string | number };
```

```css
@layer utakata.components {
  .example-control {
    --_ui-control-min: var(--ui-control-min-md);
    min-block-size: var(--_ui-control-min);
  }

  .example-control[data-size="sm"] {
    --_ui-control-min: var(--ui-control-min-sm);
  }
}
```

既存の light/dark を公開変数で切り替える。利用者の上書きはアプリのテーマ境界で指定し、部品自身は公開変数をローカルへ再宣言しない。Portal は DOM 側の祖先から継承する。ルートテーマを使うか Portal をテーマ内にマウントする。変更・削除した公開変数は #184 の移行表に旧名、新名、既定値と適用先を記録する。

見出しと余白には必要なときだけ `rem` 上下限の `clamp()` を使う。ボタンと入力の寸法は段階で決め、 #180 で長文、縮小幅、拡大、クリック／タップ領域、テーマと Portal を検証する。
