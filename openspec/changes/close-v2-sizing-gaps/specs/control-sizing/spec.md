## ADDED Requirements

### Requirement: 寸法の契約を3エンジンで検証する

寸法の契約（`Button`・`IconButton`・`Field.Control` の最小寸法、24px の下限、`width="fill"`、`controlSize`）のブラウザー検査は、Chromium・Firefox・WebKit の light/dark で必須としなければならない（SHALL）。必須の検査が未実行・skip の場合は失敗しなければならない（SHALL）。Chromium 固有の実ズーム・強制カラーの結果を他エンジンの結果として扱ってはならない（MUST NOT）。

#### Scenario: 寸法の検査が実行されない

- **WHEN** Firefox または WebKit の実行から寸法の検査が外れる
- **THEN** 必須ブラウザー検査が失敗する

### Requirement: 共有ボタン部品はトークンに追従する

`LinkButton`・`ActionButton`・`ButtonGroup` 内の `Button` は、同じ段階の `Button` と同じ最小寸法を寸法トークンから得なければならない（SHALL）。`ButtonGroup` は 320 CSS px の配置先で横にはみ出してはならない（MUST NOT）。

#### Scenario: md を v1 の寸法に戻す

- **WHEN** 利用側が `--ui-control-min-md` を `2.5rem` にする
- **THEN** `md` の `LinkButton` と `ActionButton` の最小高さは 40 CSS px になる

### Requirement: 正しい拡張を診断しない

開発時診断は、素の HTML の `style`、外部の名前付き入力部品、局所クラスを付けた名前のある `Button` があることだけを理由に警告してはならない（MUST NOT）。同じ画面の空白の名前の `IconButton` は引き続き警告しなければならない（SHALL）。

#### Scenario: 正しい拡張と欠陥が混在する

- **WHEN** 上記の拡張と、空白の `label` の `IconButton` を同じ画面に描画する
- **THEN** 警告は `IconButton` に対するものだけになる

### Requirement: 局所拡張の契約を公開する

日英の Docs は、調整の解決順（既存の Props、公開トークン、局所 CSS）、`className` と `style` の扱い、型・開発時診断が検出しない範囲、厳格な lint を配布していないこと、利用者が再検証する項目を説明しなければならない（SHALL）。

#### Scenario: 利用者が画面固有の寸法を調整する

- **WHEN** 利用者が移行ガイドの局所拡張の節を読む
- **THEN** どの手段を先に使うか、何が自動で検出されないか、何を確認し直すかが分かる
