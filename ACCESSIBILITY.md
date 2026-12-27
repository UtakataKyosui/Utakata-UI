# アクセシビリティ要件

## 目標と責任

障害の有無や入力・出力手段にかかわらず、情報を見つけ、理解し、操作を完了できることを目指す。完成サイトの目標は WCAG 2.2 レベル AA（A と AA の全適用基準）。この文書は実装上の重点項目であり、規格の全基準を置き換えるものではない。ライブラリの採用だけでサイトの適合を保証しない。

部品側はセマンティクス、状態通知、操作、フォーカス、標準テーマを担う。利用側は見出し構造、文言、代替テキスト、メディア、ページ遷移、業務フローを担う。ドキュメントとサンプルは両者を接続する。視覚障害・弱視・色覚特性だけでなく、聴覚、運動、認知・学習上の困難も対象にする。

## 必須要件と受け入れ条件

1. **構造と読み上げ**：ネイティブ HTML を優先し、名前・役割・値・状態を支援技術に公開する。ラベル、説明、エラーの関連を検証する。装飾画像と意味のある画像を区別できる API と使用例を用意する。見えるラベルをアクセシブル名に含め、読み順を DOM と一致させる。（1.1.1、1.3.1–2、2.5.3、4.1.2）
2. **キーボードとフォーカス**：全機能をキーボードで操作可能にする。正の tabindex を使わず、複合部品は該当 APG パターンのキー操作を検証する。モーダルの初期フォーカス、内部移動、閉じる操作、復帰を確認する。フォーカスを可視化し、固定ヘッダー等で完全に隠さない。トラップを残さない。（2.1.1–2、2.4.3、2.4.7、2.4.11）
3. **視認性**：通常文字 4.5:1、大きな文字 3:1、必要な UI 境界・状態の視覚情報 3:1 を満たす（規格の適用範囲・例外を記録）。色だけでエラーや選択を伝えない。全対応テーマと状態で測定する。forced-colors でも操作と状態を識別できることをプロジェクト要件とする。（1.4.1、1.4.3、1.4.11）
4. **拡大・リフロー**：文字 200% 拡大、幅 320 CSS px 相当、規定の文字間隔変更で情報や操作を失わない。二次元表示が本質的な表等の例外は理由を記録する。行間 1.5 倍、段落後 2 倍、字間 0.12em、単語間 0.16em で確認する。（1.4.4、1.4.10、1.4.12）
5. **ポインター・タッチ**：ターゲットは原則 24×24 CSS px 以上とし、間隔等の例外を使う場合は根拠を残す。主要操作は 44×44 を推奨する。ドラッグや複雑なジェスチャーには単一ポインターで使える代替を用意する。押下開始だけで不可逆な操作を確定しない。（2.5.1–2、2.5.7–8）
6. **フォームと認知負荷**：ラベル、入力目的、必須条件、修正方法を明示する。エラーを色だけに依存させず入力と関連付ける。入力を保持し、不意の送信・画面遷移を避ける。サイト側は重複入力、認証、重要操作の確認・訂正を検証し、貼り付けやパスワード管理を妨げない。（1.3.5、3.2.1–2、3.3.1–4、3.3.7–8）
7. **動的情報と動き**：ロード・成功・失敗を必要に応じてフォーカス移動なしで通知し、通知の連発を避ける。ツールチップ等はホバーだけに依存せず、表示継続・閉じる操作を検証する。自動更新や時間制限に停止・延長手段を設け、危険な点滅を避ける。prefers-reduced-motion 対応をプロジェクト要件とする。（1.4.13、2.2.1–2、2.3.1、4.1.3）
8. **サイトの情報取得**：スキップリンク、適切な見出しとランドマーク、ページタイトル・言語、意味のあるリンク、ナビゲーションとヘルプの一貫性を使用例で示す。映像・音声には適用基準に応じた字幕、書き起こし、音声解説を用意する。理解しやすい文言と手順をレビューする。（1.2、2.4.1–6、3.1.1–2、3.2.3–4、3.2.6）

## 誤用を検出する API とデザイン方針

開発側は CI で部品・標準テーマ・配布する型定義を検証し、利用側は公開 Props の型エラーで誤用を防ぐ二層構成とする。必須条件、推奨事項の案内、描画後の警告を区別する。具体的な責任と受け入れ条件は [検証設計](ACCESSIBILITY-VERIFICATION.md) の「開発側と利用側の二層の契約」に従う。

アクセシビリティを標準動作とし、検証済みの条件を満たす範囲でデザインを提供する。Props の ARIA 属性の有無ではなく、必要な情報と操作が成立することを検証する。

- 型：`Button` の `isIconOnly: true` は `aria-label` または `aria-labelledby` を必須とする。`IconButton` は `icon` と文字列の `label` を必須とし、`children`・`aria-label`・`aria-labelledby` を拒否する。`ActionButton` は表示文字になる文字列の `label` を必須とし、`children`・`aria-label`・`aria-labelledby`・`isIconOnly`・`isSquare` を拒否する（`startIcon`・`endIcon` は `aria-hidden`）。`LinkButton` は `href` と表示文字の `children` を必須とし、`type`・`disabled`・`aria-disabled`・form 系属性・`name`・`value`・`role` を拒否する（ネイティブのリンクのまま、ボタンの意味を持たせない）。`TextField` と `TextareaField` は文字列の `label` を必須とし、`aria-label`・`aria-labelledby`・`aria-describedby`・`aria-errormessage`・`aria-invalid`・`children`・`render` と、`value` と `defaultValue` の同時指定を拒否する。`ConfirmDialog` は `title`・`description`・`cancelLabel`・`confirmLabel`・`onConfirm`・`confirmErrorMessage` と、`trigger` または制御された `open`/`onOpenChange` を必須とし、`children`・`aria-label`・`aria-labelledby`・`aria-describedby` を拒否する。`TitledDialog` は文字列の `title`・本文の `children`・`closeLabel` と、`trigger` または制御された `open`/`onOpenChange` を必須とし、`aria-label`・`aria-labelledby`・`aria-describedby`・`role` を拒否する。通常のテキスト付き Button は追加属性不要。
- 開発時：Button・ActionButton・IconButton・LinkButton・Field.Control・Dialog.Popup・Input・Textarea・NativeSelect・Checkbox.Root・Switch.Root・RadioGroup.Root/Item・Select.Trigger・InputOTP.Slot・Combobox.Input/Trigger/Clear・Command.Input・Slider.Thumb・Progress.Root・Collapsible.Trigger・Accordion.Trigger・Tabs.Tab・Toggle（ToggleGroup.Item を含む）・ToggleGroup.Root・Tooltip.Trigger・Popover.Trigger/Popup/Close・HoverCard.Trigger・DropdownMenu.Trigger・ContextMenu.Popup・Menubar.Root/Trigger/SubmenuTrigger・NavigationMenu.Root/Trigger/Link・AlertDialog.Popup・Sheet.Popup・Sidebar.Trigger（Button の診断）・Drawer.Popup・Toast.Root/Action・Resizable.Handle の一般的な名前取得元の欠落と、ラベル・説明の参照切れを警告する。Item は入れ子のインタラクティブ要素（Item.Link/Item.Button 内の Button・リンク、Actions/Meta/Icon 内の主コントロール、複数の主コントロール、リンク・ボタンで包んだ Item）を警告する。Toast.Close は Base UI が展開前に `aria-hidden` にするため実行時診断の対象外とし、型で名前を必須にする。DOM の変更後にも再確認する。複雑な名前計算や CSS 生成コンテンツはこの簡易診断の保証範囲外。- CI：型制約の否定例、診断の発生・非発生、axe、名前・フォーカス等の動作をテストする。正しいアクセシビリティのテスト例で診断が出たら失敗させる。本番では診断のために画面を停止しない。
- デザイン：全公開 variant / size / 状態と対応テーマで視認性・操作領域・フォーカスを検証する。独自 CSS による変更は利用側でも再検証する。
- 支援技術：スクリーンリーダーに加え、点字ディスプレイ、音声操作、スイッチ・代替キーボード、拡大、強制配色を考慮する。可視ラベルと名前の一致、順序、意味構造、入力手段に依存しない操作を保つ。未実施の実機検証は対応済みと称しない。

この実装は最初の予防層であり、サイト全体の適合や支援技術の実動作を保証するものではない。画像の装飾/意味の型分岐などは、対応部品を追加するときに実装する。

## 補助的な振動通知の要件

振動は通知に気づくための任意の補助手段として検討する。WCAG AA の必須機能とは位置付けない。成功・失敗などの意味を振動パターンだけに依存させず、画面上の文言と支援技術が取得できる状態通知を常に提供する。

- 初期状態は無効とし、ユーザーが明示的に有効化・無効化・試用できるようにする。振動設定は動きを減らす設定と独立させる。
- 短い通知に限定し、連発・長時間・無限反復を避ける。停止、画面非表示、設定解除時のキャンセルを設計する。
- Web の Vibration API は対応が限定され、ユーザー操作、ページの表示状態、OS 設定等に左右される。API の存在や返り値を「実際に振動した」「通知が伝わった」証拠にしない。バックグラウンド通知の保証には使わない。
- 未対応・無効・実行不可でも操作を継続でき、同じ情報を取得できること。代わりに音を勝手に鳴らさない。端末・ブラウザーの制約を回避する疑似操作を使わない。
- 導入時は対応端末の実機確認に加え、未対応、未同意、停止、連続通知、非表示、SSR の各ケースを検証する。ブラウザー API はクライアント側で安全に参照する。実機未確認は unverified と記録する。
- 部品側は任意の通知連携と安全なフォールバック、利用側は通知の重要度・頻度とユーザー設定を担う。具体的な API は実装時に設計し、当事者評価で有用性と負担を確認する。

## 検証と完了条件

自動化の具体的な判定方法・保証範囲・証拠の扱いは [ACCESSIBILITY-VERIFICATION.md](ACCESSIBILITY-VERIFICATION.md) に従う。「手動」の項目も機械判定可能な性質へ分解し、実ブラウザーの検証を優先する。未実装の計画は検証済みと扱わない。

- 部品ごとに対象基準、対応状態（通常・フォーカス・無効・エラー・開閉等）、利用側の責任を manifest、quality rules、使用例に記載する。対象外には理由を残す。
- DOM/axe 検査と操作テストに加え、実ブラウザーでキーボード、拡大、コントラスト、テーマ、forced-colors、動きを確認する。axe の合格だけを適合の証拠にしない。
- 初期の手動検証対象は NVDA + Firefox（Windows）、VoiceOver + Safari（macOS）、VoiceOver + Safari（iOS）とする。バージョン、実施日、対象コミット、手順、期待値、結果、未解決事項を残す。未実施は unverified とする。
- 読み上げで情報を探す、フォームの誤りを修正する、ダイアログを開閉する一連の操作を確認する。障害当事者による評価を計画し、同意を得て課題を改善へ反映する。
- 新規・変更部品は適用する自動検査と手動確認を完了してから検証済みと扱う。リリース時に残る未確認・既知の制約は公開し、適合の断定を避ける。

## 現状と優先順位

追跡 Issue: [#47 アクセシビリティ整備](https://github.com/UtakataKyosui/Utakata-UI/issues/47)

2026-11-01 時点のコード確認では、Button・Field・Dialog の自動品質ルールと手動ルールがある。`accessibility.test.tsx` は jsdom の制約から色コントラストを無効にしている。本作業では実機評価は未実施。

1. P0：既存 3 部品の適用基準・状態別監査と証拠台帳。情報取得・操作を阻む問題を最優先で修正する。
2. P1：テーマ、拡大、forced-colors、キーボードと支援技術の検証基盤、および利用側ガイド。
3. P1：新規部品 Issue #10–#41 に共通の受け入れ条件を適用する。
4. P2：当事者評価と継続的な回帰監査をリリース運用へ組み込む。
5. P2：任意の振動通知を評価し、ユーザー設定・代替通知・実機検証を含む設計を行う。

## 一次資料

- [Vibration API 仕様](https://w3c.github.io/vibration/)
- [MDN: Navigator.vibrate() と対応状況](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)

- [WCAG 2.2 正式仕様](https://www.w3.org/TR/WCAG22/)
- [各達成基準の解説](https://www.w3.org/WAI/WCAG22/Understanding/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)（実装パターンの参考であり、適合保証ではない）
