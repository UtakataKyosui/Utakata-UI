## ADDED Requirements

### Requirement: 公開 API の説明を配布する

React パッケージは自前の公開 API の宣言コメントを保持し、manifest の利用ガイドを同梱しなければならない（MUST）。

#### Scenario: 利用者が npm パッケージを入手する

- **WHEN** 利用者が公開 export をインポートして配布型を参照する
- **THEN** 自前の公開 API の説明が参照でき、同梱ガイドから構成、作例、アクセシビリティ上の責任を確認できる

### Requirement: 配布契約の退行を Quality CI で検出する

Quality CI は React パッケージの検証が適用されるとき、配布型のコメント、型付き作例、同梱ガイドを検証しなければならない（MUST）。

#### Scenario: コメントまたは作例が退行する

- **WHEN** 配布型からコメントが欠落するか、公開 export に対する作例の型検査が失敗する
- **THEN** 配布物の検証が失敗する
