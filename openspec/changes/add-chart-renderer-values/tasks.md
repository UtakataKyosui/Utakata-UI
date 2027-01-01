## 1. 実装

- [x] `getChartSeries`、`readChartTheme` と型を追加し、JSDoc、manifest、品質ルール、CSS を更新する。
- [x] 日英の例とドキュメント、ja 翻訳、利用者向け Skill を更新する。
- [x] pack 後の型の正例・負例を `verify-react-package` に追加する。

## 2. 検証

- [x] 単体テストと、テーマ、強制配色、reduced motion、サイズ、解像度、破棄の Chromium 検査を追加する。
- [ ] スクリーンリーダー、実際の 200% ズーム、OS の強制配色、高解像度の実機を手動で確認する（`chart.zoom-assistive`）。
