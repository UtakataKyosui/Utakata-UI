import { readdir, readFile } from 'node:fs/promises';

// Usage examples ("recipes") published on component pages. The executable TSX
// under examples/recipes (ja) and examples/en/recipes (en) is the single source
// of both the interactive preview and the code block in Markdown.
export const recipes = [
  {
    id: 'button-basic',
    components: ['Button'],
    title: { ja: 'ボタンで操作を実行する', en: 'Run an action with a button' },
    description: {
      ja: '見える文言で操作を示すボタンを押して、結果を画面に表示する基本の例です。',
      en: 'A basic button whose visible text names the action, with the result shown on screen.',
    },
    responsibilities: {
      ja: [
        'ボタンの文言は「カートに追加」のように操作を表す言葉で書きます。見える文言がそのままボタンの名前になります。',
        '`Button` はネイティブの `button` 要素を `type="button"` で描画します。フォームを送信するボタンには `type="submit"` を指定します。',
        '別のページへの移動には `Button` ではなく、`href` を持つリンク（`a` 要素）を使います。',
        '操作の結果はアプリが表示します。変化を支援技術にも伝える場合は `role="status"` などの領域に書きます。',
      ],
      en: [
        'Write the button text as the action, such as “Add to cart”. The visible text is the button’s name.',
        '`Button` renders a native `button` element with `type="button"`. Set `type="submit"` on a button that submits a form.',
        'To go to another page, use a link (an `a` element with `href`), not a `Button`.',
        'Your app shows the result of the action. To announce changes to assistive technology, write them in a region such as `role="status"`.',
      ],
    },
  },
  {
    id: 'button-variants-sizes',
    components: ['Button'],
    title: {
      ja: '操作の重要度に合わせてボタンの種類と大きさを選ぶ',
      en: 'Choose a button variant and size for the action',
    },
    description: {
      ja: '主要な操作、補助的な操作、危険な操作をボタンの種類（variant）で見分け、大きさ（size）を選ぶ比較例です。',
      en: 'A comparison that tells primary, supporting and dangerous actions apart with the button variant, and picks a size.',
    },
    responsibilities: {
      ja: [
        '主要な操作（`solid`）は1つの領域に1つにし、ほかは `secondary`・`outline`・`ghost` で重要度を下げます。',
        '`destructive` は色だけに頼らず、「プロジェクトを削除」のように文言で結果を示します。実行前の確認（AlertDialog など）はアプリが用意します。',
        '`variant="link"` は見た目がリンクでもボタンです。ページの移動には `href` を持つリンクを使います。',
        '`size` は見た目と操作領域の大きさだけを変えます（最小の高さは sm 32px、md 40px、lg 48px）。意味の違いは文言で示します。',
      ],
      en: [
        'Keep one primary (`solid`) action per area and lower the emphasis of the others with `secondary`, `outline` or `ghost`.',
        'Do not rely on the color of `destructive`; state the consequence in text, such as “Delete project”. Your app provides the confirmation step (for example AlertDialog).',
        '`variant="link"` looks like a link but is still a button. Use a link with `href` to navigate.',
        '`size` only changes the look and the target size (minimum height: sm 32px, md 40px, lg 48px). Express differences in meaning in text.',
      ],
    },
  },
  {
    id: 'icon-only-save',
    components: ['Button', 'IconButton'],
    title: { ja: 'アイコンだけの保存ボタン', en: 'Icon-only save button' },
    description: {
      ja: 'アイコンだけの保存ボタンに名前を付け、保存中は二重送信を防いで結果を伝える例です。',
      en: 'An icon-only save button with an accessible name that prevents double submission while saving and announces the result.',
    },
    responsibilities: {
      ja: [
        '`IconButton` の `label` に操作の名前を指定します。`icon` の装飾画像はコンポーネントが支援技術から隠します。文字付きの `Button` には見える文言で名前を付けます。',
        '保存リクエスト、失敗時の通知、成功文言の翻訳はアプリが用意します。この例のモックは常に成功します。',
        '保存中に `disabled` にするとフォーカスを失うことがあります。キーボード利用者に結果が伝わるよう、`role="status"` の領域で通知します。',
      ],
      en: [
        'Name the action with `IconButton`’s `label`. The component hides the decorative `icon` from assistive technology. The visible text names the `Button`.',
        'Your app provides the save request, failure handling and translated messages. The mock here always succeeds.',
        'Disabling the button while saving can drop focus. Announce the result in a `role="status"` region so keyboard users hear it.',
      ],
    },
  },
  {
    id: 'button-disabled-reason',
    components: ['Button'],
    title: {
      ja: '使えない理由を示してボタンを無効にする',
      en: 'Disable a button and explain why',
    },
    description: {
      ja: '条件を満たすまでボタンを無効にし、理由を画面に表示してボタンの説明として関連付ける例です。',
      en: 'Keep a button disabled until a condition is met, and show the reason on screen as the button’s description.',
    },
    responsibilities: {
      ja: [
        '無効にしている理由は画面に文章で表示します。薄い表示や色だけでは理由が伝わりません。',
        '`focusableWhenDisabled` を指定すると、無効なボタンにも Tab キーで移動でき、無効であることと `aria-describedby` の説明が読み上げられます。指定しない場合、無効なボタンは Tab キーの移動先から外れます。',
        '条件（この例ではカートの点数）の判定と、条件を満たしたときに有効へ戻す処理はアプリが担当します。',
        '無効なボタンの文字はコントラスト要件の対象外です。理由の文章は通常の文字として読める色にします。',
      ],
      en: [
        'Show the reason as text on screen. A faded look or color alone does not explain it.',
        'With `focusableWhenDisabled`, the disabled button stays reachable with Tab, and its disabled state and `aria-describedby` description are announced. Without it, the disabled button is skipped by Tab.',
        'Your app decides the condition (the cart count here) and enables the button again when it is met.',
        'Text on a disabled button is exempt from contrast requirements. Keep the reason in normal, readable text.',
      ],
    },
  },
  {
    id: 'button-pending',
    components: ['Button', 'Spinner'],
    title: {
      ja: '送信中・処理中をボタンに表示する',
      en: 'Show a pending state on a button',
    },
    description: {
      ja: '処理中はボタンを無効にしてスピナーと「公開中…」の文言を表示し、二重送信を防いで結果を知らせる例です。',
      en: 'While a request runs, disable the button, show a spinner with “Publishing…” text, prevent double submission and announce the result.',
    },
    responsibilities: {
      ja: [
        'ボタン内の `Spinner` には `isDecorative` を指定し、処理中であることはボタンの文言で示します。装飾でない `Spinner` をボタン内に置くと名前が重複します。',
        '`focusableWhenDisabled` を指定すると、処理中もボタンにフォーカスが残ります。指定しない場合、無効にした時点でフォーカスが失われることがあります。',
        '処理中の再実行を無視する二重送信の防止、リクエスト、失敗時の通知はアプリが用意します。この例のモックは常に成功します。',
        '結果は `role="status"` の領域で伝えます。ボタンの文言の変化だけでは読み上げられないことがあります。',
      ],
      en: [
        'Mark the `Spinner` inside the button as `isDecorative` and state the pending state in the button text. A non-decorative `Spinner` inside a button duplicates the name.',
        'With `focusableWhenDisabled`, focus stays on the button while it is busy. Without it, focus can be lost when the button becomes disabled.',
        'Your app ignores repeated clicks while the request runs, and provides the request and failure handling. The mock here always succeeds.',
        'Announce the result in a `role="status"` region. A change of button text alone may not be announced.',
      ],
    },
  },
  {
    id: 'button-with-tooltip',
    components: ['Button', 'Tooltip'],
    title: {
      ja: 'ボタンにツールチップで補足を付ける',
      en: 'Add a tooltip to a button',
    },
    description: {
      ja: 'アイコンだけのボタンの名前と、文字のあるボタンの補足説明をツールチップで表示する例です。',
      en: 'Use tooltips to show the name of an icon-only button and extra detail for a button with text.',
    },
    responsibilities: {
      ja: [
        'ツールチップは名前の代わりになりません。アイコンだけのボタンには `isIconOnly` と `aria-label` で名前を付けます。',
        '`Tooltip.Trigger` の `render` に `Button` を渡し、1つのボタンに合成します。ボタンを入れ子にしないでください。',
        'ツールチップはホバーとキーボードのフォーカスで開き、Escape キーで閉じます。タッチ操作では表示されない場合があるため、操作に必要な情報をツールチップだけに置かないでください。',
        'ツールチップには短い文字だけを入れます。リンクやボタンなど操作できる内容には Popover を使います。',
      ],
      en: [
        'A tooltip is not a name. Name an icon-only button with `isIconOnly` and `aria-label`.',
        'Pass the `Button` to `Tooltip.Trigger`’s `render` so they become one button. Do not nest buttons.',
        'The tooltip opens on hover and keyboard focus and closes with Escape. It may not appear on touch, so do not put information needed to operate only in the tooltip.',
        'Keep tooltips to short text. Use Popover for interactive content such as links or buttons.',
      ],
    },
  },
  {
    id: 'field-label-description',
    components: ['Field', 'Input', 'Textarea'],
    title: {
      ja: '入力欄にラベルと説明文を付ける',
      en: 'Add a label and help text to a field',
    },
    description: {
      ja: '可視ラベルと説明文を持つ1行と複数行の入力欄の例です。ラベルと説明文は入力欄に関連付けられます。',
      en: 'A single-line and a multi-line field, each with a visible label and help text that are associated with the control.',
    },
    responsibilities: {
      ja: [
        '`Field.Root` の中では `Field.Control` の代わりに `Input` または `Textarea` を使います。`Field.Label` と `Field.Description` は自動で入力欄に関連付けられます。',
        'ラベルは常に表示します。プレースホルダーはラベルや説明文の代わりになりません。',
        '入力の目的が分かる場合は `autoComplete` を指定します。説明文の内容や文字数などの制約はアプリが決めます。',
        'この例は値を状態で持たない非制御の入力欄です。値の送信や保存はアプリが用意します。',
      ],
      en: [
        'Inside `Field.Root`, use `Input` or `Textarea` instead of `Field.Control`. `Field.Label` and `Field.Description` are associated with the control automatically.',
        'Always show the label. A placeholder is not a label or help text.',
        'Set `autoComplete` when the purpose of the input is known. Your app decides the help text and limits such as length.',
        'These fields are uncontrolled; the example keeps no value in state. Your app provides submission and storage.',
      ],
    },
  },
  {
    id: 'field-required',
    components: ['Field', 'Input'],
    title: { ja: '必須項目を示す', en: 'Mark required fields' },
    description: {
      ja: '必須と任意をラベルの文言で示し、未入力のまま送信するとエラーを表示して入力欄へ戻る例です。',
      en: 'Mark required and optional fields in the label text, and show an error and return to the field when it is submitted empty.',
    },
    responsibilities: {
      ja: [
        '必須かどうかはラベルの文言（「必須」「任意」）で示します。記号や色で示す場合は、その意味をフォームの先頭で説明します。',
        '`required` を指定すると、必須であることが支援技術に伝わります。この例は `noValidate` でブラウザー標準のエラー表示を止め、`Field.Error` で文言を表示します。',
        '検証ルール、エラー文言、送信処理、サーバー側の検証はアプリが用意します。この例は実際には送信しません。',
        'エラー時は入力欄にフォーカスを戻しています。複数の欄にエラーがある場合の移動先はアプリが決めます。',
      ],
      en: [
        'Say whether a field is required in the label text (“required”, “optional”). If you use a symbol or color, explain it at the start of the form.',
        '`required` tells assistive technology the field is required. This example turns off the browser’s own error bubbles with `noValidate` and shows text with `Field.Error`.',
        'Your app provides validation rules, error text, submission and server-side validation. This example does not actually send anything.',
        'On error the example returns focus to the input. With errors in several fields, your app decides where focus goes.',
      ],
    },
  },
  {
    id: 'field-disabled-readonly',
    components: ['Field', 'Input', 'Textarea'],
    title: {
      ja: '編集できない値を表示する（無効・読み取り専用）',
      en: 'Show values that cannot be edited (disabled and read-only)',
    },
    description: {
      ja: '確認やコピーはできるが変更できない値には読み取り専用、今は使えない入力欄には無効を使い分ける例です。',
      en: 'Use read-only for values people can review and copy but not change, and disabled for fields that are unavailable right now.',
    },
    responsibilities: {
      ja: [
        '`readOnly` の入力欄はフォーカスと選択ができ、フォーム送信に値が含まれます。確認やコピーが必要な値に使います。',
        '`Field.Root` の `disabled` は中の入力欄をまとめて無効にします。無効な入力欄は Tab キーで移動できず、フォーム送信にも含まれません。',
        '使えない理由は `Field.Description` などの見える文章で示します。無効な部品の文字はコントラスト要件の対象外なので、薄い表示だけに頼らないでください。',
        'どの値を編集できるか（権限やプラン）の判定はアプリが担当します。',
      ],
      en: [
        'A `readOnly` field can be focused and selected, and its value is submitted with the form. Use it for values people need to review or copy.',
        '`disabled` on `Field.Root` disables the controls inside it. A disabled field is skipped by Tab and not submitted with the form.',
        'Explain why a field is unavailable in visible text such as `Field.Description`. Text in disabled controls is exempt from contrast requirements, so do not rely on the faded look.',
        'Your app decides which values can be edited (permissions, plans).',
      ],
    },
  },
  {
    id: 'field-validation-errors',
    components: ['Field'],
    title: { ja: '入力エラーを表示する', en: 'Show form validation errors' },
    description: {
      ja: '可視ラベルと説明を持つ入力欄で、不正な値のエラーを表示し、修正後に再送信する例です。',
      en: 'A field with a visible label and description that shows an error for an invalid value, then lets the user fix it and submit again.',
    },
    responsibilities: {
      ja: [
        '可視の `Field.Label` を必ず置きます。プレースホルダーはラベルの代わりになりません。',
        '検証ルール、エラー文言、翻訳、サーバー側の検証と保存はアプリが用意します。この例のモックは検証後に常に成功します。',
        'エラー時は入力欄にフォーカスを戻しています。複数の欄がある場合の移動先はアプリが決めます。',
      ],
      en: [
        'Always provide a visible `Field.Label`. A placeholder is not a label.',
        'Your app provides validation rules, error text, translation, and server-side validation and storage. The mock here always succeeds after validation.',
        'On error the example returns focus to the input. With several fields, your app decides where focus goes.',
      ],
    },
  },
  {
    id: 'dialog-basic',
    components: ['Dialog'],
    title: {
      ja: 'ダイアログで情報を表示する',
      en: 'Show information in a dialog',
    },
    description: {
      ja: 'タイトル、説明、閉じるボタンを持つ基本構成のダイアログで、補足情報を表示する例です。',
      en: 'A dialog with the basic structure (a title, a description and a close button) that shows supporting information.',
    },
    responsibilities: {
      ja: [
        '`Dialog.Title` を必ず置きます。ダイアログの名前になり、`Dialog.Description` は説明として関連付けられます。',
        'フォーカスの移動と、Escape キー・背景のクリック・`Dialog.Close` で閉じる動作は Base UI が扱います。同じ処理を独自に実装しないでください。',
        '閉じるとフォーカスはトリガーへ戻ります。',
        '読むだけの情報は、ダイアログに隠さずページに直接書けないかを先に検討します。どちらに置くかはアプリが決めます。',
      ],
      en: [
        'Always include `Dialog.Title`. It names the dialog, and `Dialog.Description` is associated as its description.',
        'Base UI handles focus and closing with Escape, a backdrop click or `Dialog.Close`. Do not implement these again.',
        'Closing returns focus to the trigger.',
        'For information that only needs reading, first consider putting it on the page instead of in a dialog. Your app decides where it goes.',
      ],
    },
  },
  {
    id: 'dialog-controlled',
    components: ['Dialog'],
    title: {
      ja: 'アプリの状態でダイアログを開閉する',
      en: 'Open and close a dialog from your own state',
    },
    description: {
      ja: '一覧の各項目のボタンから1つのダイアログを開き、open と onOpenChange で開閉を制御する例です。',
      en: 'Open one dialog from a button on each list item, controlling it with open and onOpenChange.',
    },
    responsibilities: {
      ja: [
        '`Dialog.Root` に `open` と `onOpenChange` を渡します。Escape キーや背景のクリックで閉じるときも `onOpenChange` が呼ばれるため、必ず状態に反映します。',
        '`Dialog.Trigger` を使わずに開いた場合も、閉じた後のフォーカスは開く前にフォーカスしていた要素（この例では押したボタン）へ戻ります。',
        'ボタンの文言には項目名を入れ、どの項目の詳細かが名前だけで分かるようにします。',
        '表示する項目の選択とデータの取得はアプリが担当します。閉じる途中で内容が消えないよう、選択した項目は閉じるときに消去しません。',
      ],
      en: [
        'Pass `open` and `onOpenChange` to `Dialog.Root`. `onOpenChange` is also called when Escape or a backdrop click closes the dialog, so always update your state.',
        'Even without `Dialog.Trigger`, focus returns after closing to the element that had focus before opening (the pressed button here).',
        'Include the item name in each button’s text so the name alone tells which item it opens.',
        'Your app selects the item and loads its data. Do not clear the selection on close, so the content does not disappear while the dialog closes.',
      ],
    },
  },
  {
    id: 'dialog-form',
    components: ['Dialog'],
    title: {
      ja: 'ダイアログ内のフォームで入力する',
      en: 'Edit with a form in a dialog',
    },
    description: {
      ja: 'ダイアログ内の入力欄で値を編集し、未入力ならエラーを表示して開いたままにし、保存に成功したら閉じる例です。キャンセルした入力は保存しません。',
      en: 'Edit a value in a form inside a dialog: an empty value shows an error and keeps the dialog open, a successful save closes it, and cancelling discards the input.',
    },
    responsibilities: {
      ja: [
        '開くと最初の入力欄にフォーカスが移ります（Base UI の既定）。入力欄より前に操作できる要素を置く場合は `initialFocus` で指定します。',
        'キャンセルは `type="button"` の `Dialog.Close`、保存は `type="submit"` のボタンにします。入力欄で Enter キーを押すと保存ボタンが押されます。',
        '保存中は `onOpenChange` で閉じる操作を止め、ボタンを無効にして二重送信を防ぎます。',
        '検証ルール、エラー文言、保存リクエスト、失敗時の扱いはアプリが用意します。この例のモックは常に成功します。',
      ],
      en: [
        'Opening moves focus to the first input (the Base UI default). If you place an interactive element before it, set `initialFocus`.',
        'Make Cancel a `Dialog.Close` with `type="button"` and Save a `type="submit"` button. Pressing Enter in the input presses Save.',
        'While saving, ignore close requests in `onOpenChange` and disable the buttons to prevent double submission.',
        'Your app provides validation rules, error text, the save request and failure handling. The mock here always succeeds.',
      ],
    },
  },
  {
    id: 'dialog-long-content',
    components: ['Dialog', 'ScrollArea'],
    title: {
      ja: '長い内容をダイアログ内でスクロールする',
      en: 'Scroll long content in a dialog',
    },
    description: {
      ja: 'タイトルと閉じるボタンを表示したまま本文だけをスクロールさせ、キーボードでも読み進められる長いダイアログの例です。',
      en: 'A long dialog whose body scrolls while the title and Close button stay visible, and that can be read with the keyboard.',
    },
    responsibilities: {
      ja: [
        'スクロールする本文は `ScrollArea` で囲み、`aria-label` などで名前を付けます。`ScrollArea` は常に Tab キーで移動でき、キーボードでもスクロールできます。',
        '`initialFocus` で本文を指定すると、開いた直後から矢印キーで読み進められます。',
        '`Dialog.Popup` 自体も画面の高さの 80% を超えるとスクロールします。本文の最大の高さは、狭い画面や拡大表示でも閉じるボタンが見えるようアプリで調整します。',
      ],
      en: [
        'Wrap the scrolling body in `ScrollArea` and name it (for example with `aria-label`). `ScrollArea` is always in the Tab order, so it can be scrolled with the keyboard.',
        'With `initialFocus` set to the body, arrow keys scroll it as soon as the dialog opens.',
        '`Dialog.Popup` itself scrolls when it exceeds 80% of the viewport height. Your app tunes the body’s maximum height so the Close button stays visible on narrow or zoomed screens.',
      ],
    },
  },
  {
    id: 'dialog-focus-return',
    components: ['Dialog'],
    title: {
      ja: 'ダイアログを閉じた後のフォーカス先を指定する',
      en: 'Choose where focus goes after a dialog closes',
    },
    description: {
      ja: '確定するとトリガーが消えるダイアログで、閉じた後のフォーカスを finalFocus で結果の文へ移す例です。キャンセルしたときはトリガーへ戻ります。',
      en: 'When confirming removes the trigger, move focus to the result text with finalFocus after the dialog closes. Cancelling returns focus to the trigger.',
    },
    responsibilities: {
      ja: [
        '閉じた後のフォーカスは、既定でトリガー（または開く前にフォーカスしていた要素）へ戻ります。通常は変更しません。',
        '確定などでトリガーが消える場合は、`Dialog.Popup` の `finalFocus` に残る要素の ref を渡します。この例では結果の文に `tabIndex={-1}` を付けてフォーカスできるようにしています。',
        'フォーカス先には、操作の結果が分かる要素か次に操作する要素を選びます。どこへ移すかはアプリが決めます。',
        'トリガーが消えても `Dialog.Root` は描画したままにします。Root ごと外すと閉じた後のフォーカス先を制御できません。',
      ],
      en: [
        'By default focus returns to the trigger (or the element that had focus before opening). Usually leave it as is.',
        'When confirming removes the trigger, pass a ref to an element that stays to `Dialog.Popup`’s `finalFocus`. Here the result text has `tabIndex={-1}` so it can take focus.',
        'Move focus to an element that shows the result or to the next control. Your app decides which.',
        'Keep `Dialog.Root` rendered even when the trigger goes away. Removing the Root loses control over where focus goes after closing.',
      ],
    },
  },
  {
    id: 'settings-form',
    components: ['TextField', 'TextareaField', 'Alert'],
    title: {
      ja: '設定フォームの入力を検証して保存する',
      en: 'Validate and save a settings form',
    },
    description: {
      ja: '複数の欄を検証して最初のエラーへ移動し、送信中・成功・失敗を知らせ、失敗しても入力を残して再送信できる設定フォームの例です。',
      en: 'A settings form that checks several fields, moves to the first error, reports saving, success and failure, and keeps the input so a failed save can be sent again.',
    },
    responsibilities: {
      ja: [
        'ラベル・説明・エラーを持つ 1 行の入力欄なら `TextField` を使うと、関連付けを自分で書かずに済みます。ラベルや入力部品を独自に組み立てる場合は `Field` を使います。',
        '検証ルール、エラー文言、保存処理、認可、サーバー側の検証はアプリが用意します。この例のモックは 1 回目の保存に失敗します。',
        '入力欄のエラーは `error` で欄に関連付け、フォーム全体の結果は `Alert.Feedback` で知らせます。`Alert.Feedback` は送信前から描画しておきます。',
        '保存中は入力欄を `readOnly` にしています。`disabled` にするとフォーカスが失われることがあります。',
      ],
      en: [
        'For a one-line input with a label, help and error, `TextField` makes the associations for you. Use `Field` when the label or control needs custom markup.',
        'Your app provides validation rules, error text, saving, authorization and server-side validation. The mock here fails on the first save.',
        'Tie field errors to the field with `error`, and report the result of the whole form with `Alert.Feedback`. Keep `Alert.Feedback` rendered before submitting.',
        'Fields are `readOnly` while saving. Making them `disabled` can lose focus.',
      ],
    },
  },
  {
    id: 'compact-filter-bar',
    components: ['Input', 'NativeSelect'],
    title: {
      ja: '一覧を絞り込む入力欄を1行に並べる',
      en: 'Lay out a compact filter bar',
    },
    description: {
      ja: '検索語と状態を小さいサイズの入力欄・選択欄・ボタンにそろえて並べ、狭い画面では折り返す例です。',
      en: 'Line up a keyword input, a status select and a button at the small size, wrapping on narrow screens.',
    },
    responsibilities: {
      ja: [
        '同じ行の `Input`・`NativeSelect`・`Button` には同じ `size` を指定します。通常のフォームは既定の `md` のままにします。',
        '小さくしても可視ラベルは残します。プレースホルダーはラベルの代わりになりません。',
        '選択肢が少なく、OS 標準の選択画面でよい場合は `NativeSelect` を使います。選択肢の見た目を合わせたい場合は `Select`、検索が必要な場合は `Combobox` を使います。',
        '絞り込みの実行と、件数などの結果の通知はアプリが担当します。',
      ],
      en: [
        'Give `Input`, `NativeSelect` and `Button` in one row the same `size`. Keep the default `md` for ordinary forms.',
        'Keep visible labels even when compact. A placeholder is not a label.',
        'Use `NativeSelect` when the platform picker is good enough. Use `Select` to style the options and `Combobox` when people need to search them.',
        'Your app runs the filter and announces results such as the number of items.',
      ],
    },
  },
  {
    id: 'required-choice',
    components: ['RadioGroup'],
    title: {
      ja: '選択肢から必ず1つ選んでもらう',
      en: 'Require one choice from a few options',
    },
    description: {
      ja: '選択肢を見比べて1つ選んでもらい、未選択のまま進もうとしたときにエラーを表示して選択肢へ戻る例です。',
      en: 'Let people compare a few options and pick one, and show an error and return to the options when nothing is chosen.',
    },
    responsibilities: {
      ja: [
        '選択肢が少なく、違いを見比べて選ぶときに `RadioGroup` を使います。多い場合は `Select`、複数選べる場合は `Checkbox` を使います。',
        'グループの名前は見える文章を `aria-labelledby` で指します。`Field.Root` と `Field.Label` で囲むと各選択肢の名前が失われます。',
        'エラーは `aria-invalid` と `aria-describedby` でグループに関連付けます。文言と表示の判断はアプリが担当します。',
        '最初から選んでおくのは、多くの人に適した安全な選択肢がある場合だけにします。',
      ],
      en: [
        'Use `RadioGroup` for a few options people compare. Use `Select` for longer lists and `Checkbox` when several can be chosen.',
        'Name the group by pointing `aria-labelledby` at visible text. Wrapping it in `Field.Root` with `Field.Label` loses each option’s own name.',
        'Tie the error to the group with `aria-invalid` and `aria-describedby`. Your app decides the text and when to show it.',
        'Preselect an option only when one is safe and right for most people.',
      ],
    },
  },
  {
    id: 'select-all-items',
    components: ['Checkbox'],
    title: {
      ja: '一覧の項目をまとめて選択する',
      en: 'Select all items in a list',
    },
    description: {
      ja: '「すべて選択」と各項目の選択を連動させ、一部だけ選ばれた状態も示す例です。',
      en: 'Keep “Select all” in step with each item and show when only some are selected.',
    },
    responsibilities: {
      ja: [
        '「すべて選択」の `indeterminate` は表示だけの状態です。`checked` と `indeterminate` は、選択中の項目からアプリが計算します。',
        '項目のグループには `fieldset` と `legend` で名前を付けます。',
        'フォームで送信する場合、`name` を付けるのは各項目だけにし、「すべて選択」には付けません。',
        '選んだらすぐに設定が変わる操作には `Checkbox` ではなく `Switch` を使います。',
      ],
      en: [
        '`indeterminate` on “Select all” is display state. Your app computes `checked` and `indeterminate` from the selected items.',
        'Name the group of items with `fieldset` and `legend`.',
        'When submitting a form, set `name` on the items only, not on “Select all”.',
        'For a setting that changes at once, use `Switch` instead of `Checkbox`.',
      ],
    },
  },
  {
    id: 'switch-saves-immediately',
    components: ['Switch'],
    title: {
      ja: '切り替えた設定をすぐに保存する',
      en: 'Save a setting as soon as it is switched',
    },
    description: {
      ja: '切り替えと同時に保存し、保存できなかったときは元の値へ戻して知らせる例です。',
      en: 'Save as soon as the setting is switched, and restore the old value with a message when saving fails.',
    },
    responsibilities: {
      ja: [
        '`Switch` は切り替えた時点で反映される設定に使います。保存ボタンで確定する選択には `Checkbox` を使います。',
        'ラベルは「オン」「オフ」で書き換えず、何の設定かを示す文言のままにします。',
        '保存処理、認可、失敗時の文言はアプリが用意します。この例のモックは 1 回目の保存に失敗します。',
        '保存できなかったときは表示を実際の値へ戻し、`Alert.Feedback` などの文章でも知らせます。',
      ],
      en: [
        'Use `Switch` for settings that apply at once. Use `Checkbox` for choices confirmed with a save button.',
        'Keep the label naming the setting; do not change it to “On” or “Off”.',
        'Your app provides saving, authorization and failure wording. The mock here fails on the first save.',
        'When saving fails, restore the real value and say so in text, for example with `Alert.Feedback`.',
      ],
    },
  },
  {
    id: 'select-sort-order',
    components: ['Select'],
    title: { ja: '一覧の並べ替え順を選ぶ', en: 'Choose how a list is sorted' },
    description: {
      ja: '決まった選択肢から並べ替え順を1つ選び、選んだ値をアプリの状態で管理して一覧へ反映する例です。',
      en: 'Pick a sort order from fixed options, keep the value in app state and apply it to the list.',
    },
    responsibilities: {
      ja: [
        '`Select` は、検索の要らない決まった選択肢から1つ選ぶときに使います。検索が必要なら `Combobox`、OS 標準の選択画面でよければ `NativeSelect` を使います。',
        '`Select.Label` で選択欄に名前を付けます。選択中の値は名前の代わりになりません。',
        '`items` に値と表示名の組を渡すと、開く前から選択中の表示名が出ます。',
        '選んだだけでページ移動や送信をしないでください。その場で変えるのは、この例の並べ替えのように予想できる範囲にします。',
      ],
      en: [
        'Use `Select` to pick one of a fixed set without searching. Use `Combobox` when people need to search and `NativeSelect` when the platform picker is good enough.',
        'Name the control with `Select.Label`. The selected value is not a name.',
        'Pass value and label pairs as `items` so the selected label shows before the list opens.',
        'Do not navigate or submit just because a value was chosen. Keep immediate changes predictable, like the sorting here.',
      ],
    },
  },
  {
    id: 'search-and-choose',
    components: ['Combobox'],
    title: { ja: '候補を検索して1つ選ぶ', en: 'Search options and choose one' },
    description: {
      ja: '入力した文字で候補を絞り込み、該当なしを知らせ、候補を選ばずに進もうとしたときにエラーを表示する例です。',
      en: 'Filter options by typing, say when nothing matches, and show an error when no option was chosen.',
    },
    responsibilities: {
      ja: [
        '`Combobox` は候補が多く、名前で探せるときに使います。候補が少なければ `Select` か `RadioGroup` を使います。',
        '入力しただけの文字は選択された値ではありません。`value` で選択中の項目を管理し、未選択の扱いをアプリが決めます。',
        '該当なしの文言は `Combobox.Empty` に書き、次に何をすればよいかを示します。`Combobox.Empty` は条件で外さず、常に描画します。',
        '候補の用意、翻訳、サーバー側の検証はアプリが担当します。',
      ],
      en: [
        'Use `Combobox` when there are many options people can find by name. Use `Select` or `RadioGroup` for a few.',
        'Typed text is not a chosen value. Track the chosen item with `value` and decide what happens when nothing is chosen.',
        'Write the no-results text in `Combobox.Empty` and say what to try next. Always render `Combobox.Empty`; do not remove it conditionally.',
        'Your app supplies the options, translation and server-side validation.',
      ],
    },
  },
  {
    id: 'loading-empty-error',
    components: ['Skeleton', 'Empty', 'Alert'],
    title: {
      ja: '読み込み中・0件・失敗を表示し分ける',
      en: 'Show loading, empty and failed states',
    },
    description: {
      ja: '一覧の読み込み中、取得の失敗と再試行、該当が 0 件のときの案内を、それぞれ別の表示にする例です。',
      en: 'Give a list separate displays for loading, a failure with a retry, and no results.',
    },
    responsibilities: {
      ja: [
        '配置が分かっている内容の読み込みには `Skeleton`、配置が決まらない処理には `Spinner` を使います。',
        '`Skeleton` は支援技術に伝わりません。`role="status"` の文章で読み込み中と結果を知らせ、読み込む範囲に `aria-busy` を付けます。',
        '0 件と失敗を区別します。0 件は `Empty` で次の操作を示し、失敗は `Alert.Feedback` で原因と再試行を示します。',
        '取得処理、タイムアウト、古い応答の破棄はアプリが担当します。この例のモックは 1 回目に失敗し、2 回目は 0 件を返します。',
      ],
      en: [
        'Use `Skeleton` when the layout of the content is known, and `Spinner` for work without a known layout.',
        '`Skeleton` is hidden from assistive technology. Announce loading and the result in a `role="status"` text and set `aria-busy` on the loading region.',
        'Keep “nothing found” and “failed” apart: use `Empty` with a next step for no results, and `Alert.Feedback` with a way to retry for failures.',
        'Your app handles the request, timeouts and stale responses. The mock here fails first, then finds nothing.',
      ],
    },
  },
  {
    id: 'undo-notification',
    components: ['Toast'],
    title: {
      ja: '通知から直前の操作を元に戻す',
      en: 'Undo an action from a notification',
    },
    description: {
      ja: '操作の完了を通知で知らせ、通知の「元に戻す」と画面内のボタンの両方から取り消せる例です。',
      en: 'Report a finished action in a notification and let people undo it from the notification or from the page.',
    },
    responsibilities: {
      ja: [
        '操作を含む通知は `timeout: 0` にして、自動では閉じないようにします。',
        '通知を閉じた後も取り消せるよう、同じ操作を画面にも残します。',
        '取り消せる操作なら、事前の確認より通知と取り消しが向いています。元に戻せない操作は `ConfirmDialog` で先に確認します。',
        '`Toast.Provider` と `Toast.Viewport` はアプリに 1 つだけ置きます。入力エラーは通知ではなく入力欄に表示します。',
      ],
      en: [
        'Set `timeout: 0` on a notification with an action so it does not close by itself.',
        'Keep the same action on the page so it is available after the notification is closed.',
        'For actions that can be undone, a notification with undo works better than asking first. For actions that cannot, ask first with `ConfirmDialog`.',
        'Place one `Toast.Provider` and one `Toast.Viewport` per app. Show input errors at the field, not in a notification.',
      ],
    },
  },
  {
    id: 'link-or-button',
    components: ['LinkButton', 'Button'],
    title: {
      ja: 'リンクとボタンを使い分ける',
      en: 'Choose between a link and a button',
    },
    description: {
      ja: '別の場所へ移動する操作はボタンの見た目のリンクにし、画面内で実行する操作はボタンにする例です。',
      en: 'Use a link that looks like a button to go somewhere, and a button to do something on the page.',
    },
    responsibilities: {
      ja: [
        '押すと URL が変わる、または別のページが開くなら `LinkButton`、それ以外は `Button` を使います。',
        '`LinkButton` に無効状態はありません。移動できないときは、リンクを出さずに理由を文章で示します。',
        '新しいタブで開くときは、そのことをリンクの文言に書きます。',
        'リンク先の URL と、ルーターを使った画面遷移はアプリが用意します。',
      ],
      en: [
        'If activating it changes the URL or opens another page, use `LinkButton`; otherwise use `Button`.',
        '`LinkButton` has no disabled state. When people cannot go there, leave the link out and explain why in text.',
        'When a link opens in a new tab, say so in its text.',
        'Your app provides the URLs and any client-side routing.',
      ],
    },
  },
  {
    id: 'menu-item-with-confirm',
    components: ['DropdownMenu', 'ConfirmDialog'],
    title: {
      ja: 'メニューから選んだ操作を確認してから実行する',
      en: 'Confirm an action chosen from a menu',
    },
    description: {
      ja: '操作メニューの項目を選んだら確認ダイアログを開き、キャンセルした後はメニューのボタンへ戻る例です。',
      en: 'Open a confirmation dialog from an item in an actions menu, and return to the menu button after cancelling.',
    },
    responsibilities: {
      ja: [
        '確認ダイアログはメニューの外に置き、`open` と `onOpenChange` で開閉します。メニューの項目は閉じると画面から消えます。',
        '続けて確認が入る項目は、文言の末尾に「…」を付けるなどして区別します。',
        '権限の確認、削除処理、失敗時の文言はアプリが用意します。',
        '削除によってメニューのボタン自体が消える場合は、閉じた後のフォーカス先をアプリが決めます。',
      ],
      en: [
        'Place the dialog outside the menu and control it with `open` and `onOpenChange`. Menu items are removed when the menu closes.',
        'Mark items that ask for confirmation, for example with “…” at the end.',
        'Your app provides authorization, the delete request and failure wording.',
        'If deleting removes the menu button itself, your app decides where focus goes after closing.',
      ],
    },
  },
  {
    id: 'unsaved-changes-dialog',
    components: ['AlertDialog'],
    title: {
      ja: '保存していない変更があるときに確認する',
      en: 'Warn about unsaved changes',
    },
    description: {
      ja: '編集を終えるときに保存していない変更があれば、続ける・保存する・破棄するの 3 つから選んでもらう例です。',
      en: 'When people finish editing with unsaved changes, let them keep editing, save, or discard.',
    },
    responsibilities: {
      ja: [
        '選択肢が「実行」と「キャンセル」だけなら `ConfirmDialog` を使います。3 つ以上の選択肢や独自の配置が必要なときに `AlertDialog` を組み立てます。',
        '何も失わない操作を先頭に置き、最初のフォーカスを受け取らせます。Escape で閉じたときも編集を続けます。',
        'ボタンの文言は「はい」「いいえ」ではなく、「変更を破棄」のように結果を書きます。',
        'タブを閉じる操作やブラウザーの「戻る」はこの例では扱いません。必要ならアプリが `beforeunload` やルーターの機能で対応します。',
      ],
      en: [
        'With only a confirm and a cancel action, use `ConfirmDialog`. Compose `AlertDialog` when you need three choices or a custom layout.',
        'Put the choice that loses nothing first so it gets the initial focus. Escape also keeps editing.',
        'Label buttons with the outcome, such as “Discard changes”, not “Yes” or “No”.',
        'Closing the tab and the browser’s Back button are not covered. If needed, your app handles them with `beforeunload` or its router.',
      ],
    },
  },
  {
    id: 'confirm-before-delete',
    components: ['ConfirmDialog', 'AlertDialog'],
    title: { ja: '削除する前に確認する', en: 'Confirm before deleting' },
    description: {
      ja: '削除の前に ConfirmDialog で確認し、処理中の二重実行を防ぎ、失敗したときは開いたまま再試行できる例です。',
      en: 'Ask for confirmation with ConfirmDialog before deleting, block double execution while the request runs, and keep the dialog open for a retry when it fails.',
    },
    responsibilities: {
      ja: [
        '`title` に操作、`description` に結果を具体的に書きます。開く・キャンセル・Escape では削除しません。',
        '最初のフォーカスはキャンセルに置かれます。確定ボタンは `onConfirm` の処理中に `aria-disabled` になり、二重には実行されません。',
        '削除リクエスト、認可、失敗時の文言はアプリが用意します。`onConfirm` から Promise を返すと、失敗したときに `confirmErrorMessage` を示して開いたままになります。この例のモックは 1 回目に失敗します。',
        '本番でトリガー自体が削除により消える場合は、`open` を制御し、閉じた後のフォーカス先をアプリが決めます。',
      ],
      en: [
        'Name the action in `title` and the consequence in `description`. Opening, cancelling and Escape never delete.',
        'Initial focus goes to Cancel. While `onConfirm` runs the confirm button is `aria-disabled` and cannot run twice.',
        'Your app provides the delete request, authorization and failure wording. Return a Promise from `onConfirm` so a failure shows `confirmErrorMessage` and keeps the dialog open. The mock here fails on the first attempt.',
        'If deleting removes the trigger in production, control `open` and decide where focus goes after the dialog closes.',
      ],
    },
  },
];

export const recipeFile = (locale, id) =>
  new URL(
    locale === 'ja'
      ? `../examples/recipes/${id}.tsx`
      : `../examples/en/recipes/${id}.tsx`,
    import.meta.url,
  );

export const recipePath = (locale, id) =>
  locale === 'ja' ? `recipes/${id}` : `en/recipes/${id}`;

export const recipesFor = (name) =>
  recipes.filter((recipe) => recipe.components.includes(name));

/** TSX files under examples/recipes that no recipe publishes. */
export async function unregisteredRecipeFiles(list = recipes) {
  const ids = new Set(list.map((recipe) => recipe.id));
  const found = [];
  for (const locale of ['ja', 'en'])
    for (const file of await readdir(new URL('.', recipeFile(locale, 'any'))))
      if (!ids.has(file.replace(/\.tsx$/, '')))
        found.push(`${recipePath(locale, file)} is not registered`);
  return found;
}

/** Reads each recipe's executable source. Missing or empty files are errors. */
export async function loadRecipeCode(locales = ['ja', 'en']) {
  const code = {};
  for (const recipe of recipes)
    for (const locale of locales) {
      const text = (
        await readFile(recipeFile(locale, recipe.id), 'utf8')
      ).trim();
      if (!text.includes('export default'))
        throw new Error(
          `Recipe ${recipe.id} (${locale}) has no default export`,
        );
      code[`${locale}/${recipe.id}`] = text;
    }
  return code;
}
