import { readFile } from 'node:fs/promises';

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
    id: 'confirm-before-delete',
    components: ['ConfirmDialog'],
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

// Which components have examples. Everything else is listed as pending so the
// table stays complete; the unit test fails when a component is in neither.
export const pendingComponents = [
  'Accordion',
  'ActionButton',
  'Alert',
  'AlertDialog',
  'Avatar',
  'Badge',
  'Breadcrumb',
  'ButtonGroup',
  'Calendar',
  'Card',
  'Carousel',
  'Chart',
  'Checkbox',
  'Collapsible',
  'Combobox',
  'Command',
  'ContextMenu',
  'DatePicker',
  'Drawer',
  'DropdownMenu',
  'Empty',
  'HoverCard',
  'InputGroup',
  'InputOTP',
  'Item',
  'Kbd',
  'LinkButton',
  'Menubar',
  'NativeSelect',
  'NavigationMenu',
  'Pagination',
  'Popover',
  'Progress',
  'RadioGroup',
  'Resizable',
  'Select',
  'Separator',
  'Sheet',
  'Sidebar',
  'Skeleton',
  'Slider',
  'Switch',
  'Table',
  'Tabs',
  'TextField',
  'TextareaField',
  'TitledDialog',
  'Toast',
  'Toggle',
  'ToggleGroup',
];

// Usage-example coverage table for components that have recipes. Each aspect
// lists the recipe ids that cover it, `{ na: reason }` when it does not apply,
// or 'pending' when examples are still to be written. Components without any
// recipe are listed in pendingComponents; the audit keeps both lists complete.
export const coverageAspects = [
  'basic', // the minimal everyday use
  'variants', // public variant / size choices
  'states', // disabled, loading, error and similar states
  'control', // controlled / uncontrolled use
  'composition', // combined with other components
  'naming', // accessible name, label and description
];

const noOpenState = (name) => ({
  na: `${name} has no open or value state to control.`,
});

export const coverage = {
  Button: {
    basic: ['button-basic'],
    variants: ['button-variants-sizes'],
    states: ['button-disabled-reason', 'button-pending'],
    control: noOpenState('Button'),
    composition: ['button-pending', 'button-with-tooltip', 'icon-only-save'],
    naming: ['button-basic', 'icon-only-save', 'button-with-tooltip'],
  },
  IconButton: {
    basic: ['icon-only-save'],
    variants: 'pending',
    states: ['icon-only-save'],
    control: noOpenState('IconButton'),
    composition: 'pending',
    naming: ['icon-only-save'],
  },
  Spinner: {
    basic: 'pending',
    variants: 'pending',
    states: 'pending',
    control: noOpenState('Spinner'),
    composition: ['button-pending'],
    naming: 'pending',
  },
  Tooltip: {
    basic: ['button-with-tooltip'],
    variants: { na: 'Tooltip has no public variant or size.' },
    states: 'pending',
    control: 'pending',
    composition: ['button-with-tooltip'],
    naming: ['button-with-tooltip'],
  },
  Field: {
    basic: ['field-label-description'],
    variants: { na: 'Field has no variant or size; its controls do.' },
    states: [
      'field-required',
      'field-disabled-readonly',
      'field-validation-errors',
    ],
    control: ['field-label-description', 'field-validation-errors'],
    composition: ['field-validation-errors'],
    naming: ['field-label-description'],
  },
  Input: {
    basic: ['field-label-description'],
    variants: 'pending',
    states: ['field-required', 'field-disabled-readonly'],
    control: ['field-label-description'],
    composition: ['field-required'],
    naming: ['field-label-description'],
  },
  Textarea: {
    basic: ['field-label-description'],
    variants: 'pending',
    states: ['field-disabled-readonly'],
    control: ['field-label-description'],
    composition: 'pending',
    naming: ['field-label-description'],
  },
  Dialog: {
    basic: ['dialog-basic'],
    variants: { na: 'Dialog has no public variant or size.' },
    states: ['dialog-form'],
    control: ['dialog-controlled', 'dialog-form', 'dialog-focus-return'],
    composition: ['dialog-form', 'dialog-long-content'],
    naming: ['dialog-basic'],
  },
  ScrollArea: {
    basic: 'pending',
    variants: 'pending',
    states: { na: 'ScrollArea has no disabled, loading or error state.' },
    control: { na: 'ScrollArea has no open or value state to control.' },
    composition: ['dialog-long-content'],
    naming: ['dialog-long-content'],
  },
  ConfirmDialog: {
    basic: ['confirm-before-delete'],
    variants: 'pending',
    states: ['confirm-before-delete'],
    control: ['confirm-before-delete'],
    composition: ['confirm-before-delete'],
    naming: ['confirm-before-delete'],
  },
};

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

function auditRecipeEntries(list, componentNames) {
  const problems = [];
  const ids = new Set();
  for (const recipe of list) {
    if (ids.has(recipe.id)) problems.push(`duplicate recipe id ${recipe.id}`);
    ids.add(recipe.id);
    for (const name of recipe.components)
      if (!componentNames.includes(name))
        problems.push(`${recipe.id}: unknown component ${name}`);
    problems.push(...auditRecipeText(recipe));
  }
  return problems;
}

function auditRecipeText(recipe) {
  const problems = [];
  for (const locale of ['ja', 'en']) {
    if (!recipe.title[locale]) problems.push(`${recipe.id}: ${locale} title`);
    if (!recipe.description[locale])
      problems.push(`${recipe.id}: ${locale} description`);
    if (!recipe.responsibilities[locale]?.length)
      problems.push(`${recipe.id}: ${locale} responsibilities`);
  }
  return problems;
}

function auditCoverage(list, pendingList, componentNames) {
  const problems = [];
  const covered = new Set(list.flatMap((recipe) => recipe.components));
  for (const name of componentNames) {
    const pending = pendingList.includes(name);
    if (covered.has(name) && pending)
      problems.push(`${name} has recipes but is still listed as pending`);
    if (!covered.has(name) && !pending)
      problems.push(`${name} is in neither recipes nor pendingComponents`);
  }
  for (const name of pendingList)
    if (!componentNames.includes(name))
      problems.push(`pendingComponents lists unknown ${name}`);
  return problems;
}

function auditAspect(name, aspect, value, list) {
  if (value === 'pending') return [];
  if (value && typeof value === 'object' && !Array.isArray(value))
    return typeof value.na === 'string' && value.na.trim()
      ? []
      : [`${name}.${aspect}: not-applicable needs a reason`];
  if (!Array.isArray(value) || !value.length)
    return [`${name}.${aspect}: list recipe ids, { na }, or 'pending'`];
  return value.flatMap((id) => {
    const recipe = list.find((entry) => entry.id === id);
    if (!recipe) return [`${name}.${aspect}: unknown recipe ${id}`];
    return recipe.components.includes(name)
      ? []
      : [`${name}.${aspect}: ${id} is not published for ${name}`];
  });
}

// Every component with recipes has a complete coverage row, and every row
// belongs to a component with recipes.
function auditCoverageTable(list, table) {
  const problems = [];
  const covered = new Set(list.flatMap((recipe) => recipe.components));
  for (const name of covered)
    if (!table[name]) problems.push(`${name} has recipes but no coverage row`);
  for (const [name, row] of Object.entries(table)) {
    if (!covered.has(name))
      problems.push(`coverage row ${name} has no recipes`);
    for (const key of Object.keys(row))
      if (!coverageAspects.includes(key))
        problems.push(`${name}: unknown coverage aspect ${key}`);
    for (const aspect of coverageAspects)
      problems.push(...auditAspect(name, aspect, row[aspect], list));
  }
  return problems;
}

export function auditRecipes(
  componentNames,
  { list = recipes, pending = pendingComponents, table = coverage } = {},
) {
  return [
    ...auditRecipeEntries(list, componentNames),
    ...auditCoverage(list, pending, componentNames),
    ...auditCoverageTable(list, table),
  ];
}
