import { readFile } from 'node:fs/promises';

// Usage examples ("recipes") published on component pages. The executable TSX
// under examples/recipes (ja) and examples/en/recipes (en) is the single source
// of both the interactive preview and the code block in Markdown.
export const recipes = [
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
    id: 'confirm-before-delete',
    components: ['AlertDialog'],
    title: { ja: '削除する前に確認する', en: 'Confirm before deleting' },
    description: {
      ja: '削除の前に確認ダイアログを出し、処理中の二重実行を防ぎ、失敗したときは開いたまま再試行できる例です。',
      en: 'Ask for confirmation before deleting, block double execution while the request runs, and keep the dialog open for a retry when it fails.',
    },
    responsibilities: {
      ja: [
        '`AlertDialog.Title` と `AlertDialog.Description` で結果を具体的に伝えます。開く・キャンセル・Escape では削除しません。',
        'キャンセルを確定ボタンより前に置き、最初のフォーカスを受け取らせます（`initialFocus` でも指定できます）。',
        '削除リクエスト、認可、失敗時の扱いはアプリが用意します。この例のモックは 1 回目に失敗します。',
        '本番でトリガー自体が削除により消える場合、閉じた後のフォーカス先はアプリが決めます。',
      ],
      en: [
        'State the consequence concretely with `AlertDialog.Title` and `AlertDialog.Description`. Opening, cancelling and Escape never delete.',
        'Place Cancel before the confirm button so it receives the initial focus (you can also use `initialFocus`).',
        'Your app provides the delete request, authorization and failure handling. The mock here fails on the first attempt.',
        'If deleting removes the trigger in production, your app decides where focus goes after the dialog closes.',
      ],
    },
  },
];

// Which components have examples. Everything else is listed as pending so the
// table stays complete; the unit test fails when a component is in neither.
export const pendingComponents = [
  'Accordion',
  'Alert',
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
  'ConfirmDialog',
  'ContextMenu',
  'DatePicker',
  'Dialog',
  'Drawer',
  'DropdownMenu',
  'Empty',
  'HoverCard',
  'Input',
  'InputGroup',
  'InputOTP',
  'Item',
  'Kbd',
  'Menubar',
  'NativeSelect',
  'NavigationMenu',
  'Pagination',
  'Popover',
  'Progress',
  'RadioGroup',
  'Resizable',
  'ScrollArea',
  'Select',
  'Separator',
  'Sheet',
  'Sidebar',
  'Skeleton',
  'Slider',
  'Spinner',
  'Switch',
  'Table',
  'Tabs',
  'Textarea',
  'Toast',
  'Toggle',
  'ToggleGroup',
  'Tooltip',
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

export function auditRecipes(
  componentNames,
  { list = recipes, pending = pendingComponents } = {},
) {
  return [
    ...auditRecipeEntries(list, componentNames),
    ...auditCoverage(list, pending, componentNames),
  ];
}
