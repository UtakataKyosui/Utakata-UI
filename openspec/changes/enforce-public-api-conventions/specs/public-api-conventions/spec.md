# Spec Delta

## Purpose

公開部品の Props の名前と値の語彙を部品間で揃え、新しい揺れがレビューの見落としで公開 API に入ることを防ぐ。

## ADDED Requirements

### Requirement: 自前の公開 Props をすべて検査する

検査は、パッケージのルートから公開されるすべての部品とその構成部品について、このリポジトリが宣言した Props を対象にしなければならない（MUST）。Base UI、Lism CSS、HTML 属性から継承しただけの Props は違反として報告してはならない（MUST NOT）。

#### Scenario: 構成部品の Props に違反がある

- **WHEN** `Pagination.Link` のような構成部品に、規則に反する自前の Props がある
- **THEN** 検査は部品名、Props 名、規則、規則に沿った候補を示して失敗する

#### Scenario: 判別共用体の一部にだけ違反がある

- **WHEN** 共用体で表した Props の1つの分岐にだけ、規則に反する Props がある
- **THEN** 検査はその違反を報告する

#### Scenario: 継承した Props が規則と異なる

- **WHEN** 上流の部品または HTML 要素から継承しただけの Props が規則と異なる
- **THEN** 検査はその Props を違反として報告しない

#### Scenario: 型を解決できない

- **WHEN** 公開部品の Props の型を解決できない、または対象の部品を1つも列挙できない
- **THEN** 検査は合格とせず失敗する

#### Scenario: 呼び出せる部品が構成部品を持つ

- **WHEN** それ自体が部品である公開値に、静的な構成部品がある
- **THEN** 検査は本体と構成部品の両方の Props を調べる

#### Scenario: 部品が要素以外を返す

- **WHEN** 公開部品が `string` や配列を返す
- **THEN** 検査はその部品の Props も調べる

#### Scenario: 公開部品が検査対象から欠ける

- **WHEN** 実行時に公開されている部品または構成部品が、検査対象に含まれない
- **THEN** 照合のテストが失敗する

### Requirement: 値の語彙を揃える

自前の `size`、`controlSize`、`variant`、`orientation`、`side`、`align` と、文字列リテラルだけを受け付ける `width` は、規則で定めた語彙に含まれる値だけを受け付けなければならない（MUST）。部品は語彙の一部だけを使ってもよい。

#### Scenario: 語彙の一部を使う

- **WHEN** 部品の `size` が `sm` と `md` だけを受け付ける
- **THEN** 検査は合格する

#### Scenario: 語彙にない値を加える

- **WHEN** 部品の `size` に `small`、または `variant` に `default` を新しく加える
- **THEN** 検査はその値を示して失敗する

#### Scenario: 任意の文字列を受け付ける

- **WHEN** 部品の `variant` が任意の `string` を受け付ける
- **THEN** 検査は失敗する

### Requirement: 同じ意味に別の名前を使わない

規則が標準の名前を定めた概念について、自前の Props は登録済みの別名を使ってはならない（MUST NOT）。

#### Scenario: 別名を使う

- **WHEN** 新しい部品が開閉状態を `isOpen`、または現在位置を真偽値の `active` として公開する
- **THEN** 検査は標準の名前である `open` または `isCurrent` を示して失敗する

#### Scenario: 別の概念を表す

- **WHEN** `tone` が `neutral` と `destructive`、または `color` が任意の色を受け付ける
- **THEN** 検査は `variant` の別名として報告しない

#### Scenario: 別の名前で見た目の形式を選ぶ

- **WHEN** `tone` が `outline` を受け付ける
- **THEN** 検査は標準の名前である `variant` を示して失敗する

#### Scenario: 開閉の完了を知らせる

- **WHEN** 部品が `onOpenChangeComplete` を公開する
- **THEN** 検査は合格し、`onClose` を公開した場合は `onOpenChange` を示して失敗する

### Requirement: 名前だけで役割を伝える

標準の名前は、渡すもの、渡さないもの、使用例を規則データに持たなければならない（MUST）。別名の違反は、その3つを示さなければならない（MUST）。

#### Scenario: 別名の違反を直す

- **WHEN** 部品が、今出ているエラーの文言を `error` として公開する
- **THEN** 検査は `errorMessage` と、渡すもの、渡さないもの、使用例を示して失敗する

### Requirement: エラーの役割を区別する

今出ているエラーの文言は `errorMessage`、操作の失敗に備えた文言は `<action>ErrorMessage` としなければならない（MUST）。`error` は捕捉した値にだけ使い、文言に使ってはならない（MUST NOT）。

#### Scenario: 失敗に備えた文言を渡す

- **WHEN** `errorMessage` が、捕捉した値から文言を作る関数を受け付ける
- **THEN** 検査は `<action>ErrorMessage` を示して失敗する

#### Scenario: 捕捉した値を渡す

- **WHEN** 文字列ではない `error` を公開する
- **THEN** 検査は合格する

### Requirement: 真偽値の Props を is で名付ける

HTML または Base UI にある真偽値の名前は、そのまま使わなければならない（MUST）。それ以外の自前の真偽値の Props は、`is<State>`、非制御の初期値は `default<State>` としなければならない（MUST）。否定形の名前を使ってはならない（MUST NOT）。

#### Scenario: 独自の真偽値に is がない

- **WHEN** 新しい真偽値の Props を `loading` と名付ける
- **THEN** 検査は `isLoading` を示して失敗する

#### Scenario: 標準の名前に is を付ける

- **WHEN** 新しい真偽値の Props を `isRequired` と名付ける
- **THEN** 検査は `required` を示して失敗する

#### Scenario: 否定形にする

- **WHEN** 新しい真偽値の Props を `hideLabel` または `isNotReady` と名付ける
- **THEN** 検査は失敗する

#### Scenario: 真偽値を返す関数

- **WHEN** `isDateDisabled` のように、真偽値を返す関数を受け取る Props がある
- **THEN** 検査はこの規則の違反として報告しない

### Requirement: コールバックの形を揃える

自前のコールバックは `on` に続けて過去形でない動作を示す名前にしなければならない（MUST）。`on<State>Change` は、対応する状態の Props（`<state>` または `is<State>`）が同じ部品にあり、第1引数で新しい値を受け取らなければならない（MUST）。

#### Scenario: 状態と対になる

- **WHEN** 部品に `month` と、新しい月を第1引数で受け取る `onMonthChange` がある
- **THEN** 検査は合格する

#### Scenario: 値ではなくイベントを渡す

- **WHEN** 新しい `onValueChange` が第1引数で DOM イベントを受け取る
- **THEN** 検査は失敗する

#### Scenario: 非制御の分岐で型が合わない

- **WHEN** 制御の分岐の `value` が `string` で、非制御の分岐の `onValueChange` が `number` を渡す
- **THEN** 検査は失敗する

#### Scenario: 状態と比べられない

- **WHEN** 対応する状態の Props はあるが、状態か第1引数の型を比べられない
- **THEN** 検査は合格とせず、比べられないことを示して失敗する

#### Scenario: 過去形で名付ける

- **WHEN** 新しいコールバックを `onConfirmed` と名付ける
- **THEN** 検査は失敗する

### Requirement: 既存の違反は減らすことだけができる

既存の違反は、部品、Props、規則、違反した値の組で baseline に記録しなければならない（MUST）。変更元の版にない項目を baseline に加えてはならない（MUST NOT）。

#### Scenario: 新しい違反を baseline に加える

- **WHEN** 変更が、変更元の baseline にない項目を加える
- **THEN** 検査は失敗する

#### Scenario: 直した違反を戻す

- **WHEN** 変更元で削除された baseline の項目を、過去に成功した内容と同じ形で戻す
- **THEN** 過去の検証結果の有無によらず、検査は失敗する

#### Scenario: 変更元を取得できない

- **WHEN** CI が変更元の版を読み取れない
- **THEN** 検査は合格とせず失敗する

#### Scenario: 記録済みの Props に別の違反を加える

- **WHEN** `variant="default"` が記録済みの部品で、`variant` に語彙外の別の値を加える
- **THEN** 検査は新しい違反として失敗する

#### Scenario: 違反を解消する

- **WHEN** 記録済みの違反がなくなったのに、baseline に項目が残っている
- **THEN** 検査は項目の削除を求めて失敗する

### Requirement: 意図した例外に根拠を残す

意図して規則から外れる Props は、理由と決定の参照先を添えて例外に登録しなければならない（MUST）。

#### Scenario: 根拠のない例外

- **WHEN** 例外の理由または決定の参照先が空である
- **THEN** 検査は失敗する

#### Scenario: 使われなくなった例外

- **WHEN** 例外に当たる違反が公開 API に存在しない
- **THEN** 検査は例外の削除を求めて失敗する

### Requirement: 検出できることを違反例で確かめる

規則ごとに、違反する例を検出し、規則に沿った例を通すことをテストで確かめなければならない（MUST）。

#### Scenario: 規則の検出が壊れる

- **WHEN** 規則の判定が、違反する例を通すようになる
- **THEN** その規則の違反例のテストが失敗する
