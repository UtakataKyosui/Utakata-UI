import { recipes } from './recipes.mjs';

// Usage-example coverage table (#173). Every public component has a row, and
// every aspect holds the recipe ids that cover it, `{ na: reason }` when it
// does not apply, or 'pending' when an example is still to be written. A
// component's preview and usage snippet do not count as a recipe.
const coverageAspects = [
  'basic', // the minimal everyday use
  'variants', // public variant, size, orientation, side or heading level
  'states', // disabled, loading, error and similar states
  'control', // controlled / uncontrolled use
  'composition', // combined with other components
  'naming', // accessible name, label and description
];

// The components #173 covers first. They may not regress to 'pending'.
const completeComponents = [
  'Button',
  'Field',
  'Input',
  'Dialog',
  'AlertDialog',
];

const noVariants = {
  variants: { na: 'No public variant, size or orientation to choose.' },
};
const noStates = {
  states: { na: 'No disabled, loading, error or open state of its own.' },
};
const noControl = {
  control: { na: 'No open, value or selection state to control.' },
};
const decorative = {
  naming: { na: 'Decorative; hidden from assistive technology.' },
};

// Starts every aspect as pending, so a row lists only what is decided.
const row = (...decided) =>
  Object.assign(
    Object.fromEntries(coverageAspects.map((aspect) => [aspect, 'pending'])),
    ...decided,
  );

export const coverage = {
  Button: row(noControl, {
    basic: ['button-basic', 'link-or-button'],
    variants: ['button-variants-sizes'],
    states: ['button-disabled-reason', 'button-pending'],
    composition: ['button-pending', 'button-with-tooltip', 'icon-only-save'],
    naming: ['button-basic', 'icon-only-save', 'button-with-tooltip'],
  }),
  IconButton: row(noControl, {
    basic: ['icon-only-save'],
    states: ['icon-only-save'],
    naming: ['icon-only-save'],
  }),
  LinkButton: row(noControl, {
    basic: ['link-or-button'],
    variants: ['link-or-button'],
    states: { na: 'A link has no disabled state; the types reject it.' },
    composition: ['link-or-button'],
    naming: ['link-or-button'],
  }),
  ActionButton: row(noControl),
  ButtonGroup: row(noControl),
  Toggle: row(),
  ToggleGroup: row(),
  Field: row({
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
  }),
  Input: row({
    basic: ['field-label-description'],
    variants: ['compact-filter-bar'],
    states: ['field-required', 'field-disabled-readonly'],
    control: ['field-label-description', 'compact-filter-bar'],
    composition: ['field-required', 'compact-filter-bar'],
    naming: ['field-label-description'],
  }),
  Textarea: row({
    basic: ['field-label-description'],
    states: ['field-disabled-readonly'],
    control: ['field-label-description'],
    naming: ['field-label-description'],
  }),
  TextField: row({
    basic: ['settings-form'],
    states: ['settings-form'],
    control: ['settings-form'],
    composition: ['settings-form'],
    naming: ['settings-form'],
  }),
  TextareaField: row({
    basic: ['settings-form'],
    control: ['settings-form'],
    composition: ['settings-form'],
    naming: ['settings-form'],
  }),
  NativeSelect: row({
    basic: ['compact-filter-bar'],
    variants: ['compact-filter-bar'],
    control: ['compact-filter-bar'],
    composition: ['compact-filter-bar'],
    naming: ['compact-filter-bar'],
  }),
  Select: row(noVariants, {
    basic: ['select-sort-order'],
    control: ['select-sort-order'],
    naming: ['select-sort-order'],
  }),
  Combobox: row(noVariants, {
    basic: ['search-and-choose'],
    states: ['search-and-choose'],
    control: ['search-and-choose'],
    composition: ['search-and-choose'],
    naming: ['search-and-choose'],
  }),
  Checkbox: row(noVariants, {
    basic: ['select-all-items'],
    states: ['select-all-items'],
    control: ['select-all-items'],
    composition: ['select-all-items'],
    naming: ['select-all-items'],
  }),
  Switch: row(noVariants, {
    basic: ['switch-saves-immediately'],
    states: ['switch-saves-immediately'],
    control: ['switch-saves-immediately'],
    composition: ['switch-saves-immediately'],
    naming: ['switch-saves-immediately'],
  }),
  RadioGroup: row({
    basic: ['required-choice'],
    states: ['required-choice'],
    control: ['required-choice'],
    composition: ['required-choice'],
    naming: ['required-choice'],
  }),
  Slider: row(),
  InputOTP: row(noVariants),
  InputGroup: row(noControl),
  Calendar: row(noVariants),
  DatePicker: row(noVariants),
  Command: row(noVariants),
  Dialog: row(noVariants, {
    basic: ['dialog-basic'],
    states: ['dialog-form'],
    control: ['dialog-controlled', 'dialog-form', 'dialog-focus-return'],
    composition: ['dialog-form', 'dialog-long-content'],
    naming: ['dialog-basic'],
  }),
  AlertDialog: row(noVariants, {
    basic: ['unsaved-changes-dialog'],
    states: ['confirm-before-delete'],
    control: ['unsaved-changes-dialog'],
    composition: ['unsaved-changes-dialog'],
    naming: ['unsaved-changes-dialog', 'confirm-before-delete'],
  }),
  ConfirmDialog: row({
    basic: ['confirm-before-delete'],
    states: ['confirm-before-delete'],
    control: ['menu-item-with-confirm'],
    composition: ['confirm-before-delete', 'menu-item-with-confirm'],
    naming: ['confirm-before-delete'],
  }),
  TitledDialog: row(noVariants),
  Sheet: row(),
  Drawer: row(),
  Popover: row(noVariants),
  HoverCard: row(noVariants),
  Tooltip: row(noVariants, {
    basic: ['button-with-tooltip'],
    composition: ['button-with-tooltip'],
    naming: ['button-with-tooltip'],
  }),
  DropdownMenu: row(noVariants, {
    basic: ['menu-item-with-confirm'],
    composition: ['menu-item-with-confirm'],
    naming: ['menu-item-with-confirm'],
  }),
  ContextMenu: row(noVariants),
  Menubar: row(),
  NavigationMenu: row(),
  Breadcrumb: row(noVariants, noControl),
  Pagination: row(noVariants),
  Sidebar: row(noVariants),
  Tabs: row(),
  Accordion: row(),
  Collapsible: row(noVariants),
  Alert: row(noControl, {
    variants: ['settings-form'],
    states: { na: 'Showing or clearing the message is its only state.' },
    composition: ['loading-empty-error', 'settings-form'],
    naming: { na: 'Its text is announced as is; it takes no name.' },
  }),
  Toast: row(noVariants, {
    basic: ['undo-notification'],
    control: ['undo-notification'],
    composition: ['undo-notification'],
    naming: ['undo-notification'],
  }),
  Spinner: row(noControl, { composition: ['button-pending'] }),
  Skeleton: row(noControl, decorative, {
    basic: ['loading-empty-error'],
    states: ['loading-empty-error'],
    composition: ['loading-empty-error'],
  }),
  Progress: row(noVariants),
  Empty: row(noStates, noControl, {
    basic: ['loading-empty-error'],
    composition: ['loading-empty-error'],
    naming: { na: 'A plain container; its heading and text are read as is.' },
  }),
  ScrollArea: row(noStates, noControl, {
    composition: ['dialog-long-content'],
    naming: ['dialog-long-content'],
  }),
  Table: row(noVariants, noControl),
  Chart: row(noControl),
  Item: row(noVariants, noControl),
  Card: row(noStates, noControl),
  Avatar: row(noControl),
  Badge: row(noStates, noControl),
  Kbd: row(noStates, noControl),
  Separator: row(noStates, noControl),
  Carousel: row(noVariants),
  Resizable: row(),
};

const aspectStatus = (value) =>
  value === 'pending' ? 'pending' : Array.isArray(value) ? 'covered' : 'na';

/** 'complete', 'partial' or 'pending' for each component, for progress reports. */
export function coverageProgress(table = coverage) {
  return Object.fromEntries(
    Object.entries(table).map(([name, aspects]) => {
      const statuses = Object.values(aspects).map(aspectStatus);
      if (!statuses.includes('pending')) return [name, 'complete'];
      return [name, statuses.includes('covered') ? 'partial' : 'pending'];
    }),
  );
}

function auditText(recipe) {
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

// Metadata of each recipe, and that every component it is published for cites
// it in the table.
function auditEntries(list, table, components) {
  const problems = [];
  const ids = new Set();
  for (const recipe of list) {
    if (ids.has(recipe.id)) problems.push(`duplicate recipe id ${recipe.id}`);
    ids.add(recipe.id);
    for (const name of recipe.components) {
      if (!components[name])
        problems.push(`${recipe.id}: unknown component ${name}`);
      if (
        !Object.values(table[name] ?? {})
          .flat()
          .includes(recipe.id)
      )
        problems.push(`${name}: coverage row does not cite ${recipe.id}`);
    }
    problems.push(...auditText(recipe));
  }
  return problems;
}

const variantAxes = [
  'variants',
  'sizes',
  'orientations',
  'sides',
  'shapes',
  'aligns',
  'headingLevels',
];
const failureStates = ['disabled', 'invalid', 'loading', 'readOnly'];

// The manifest contradicts "not applicable" when it registers such choices.
function contradictsManifest(aspect, component) {
  if (aspect === 'variants')
    return variantAxes.some((axis) => component[axis]?.length > 1);
  if (aspect === 'states')
    return component.verificationStates?.some((state) =>
      failureStates.includes(state),
    );
  return false;
}

function auditAspect(name, aspect, value, { list, component }) {
  const at = `${name}.${aspect}`;
  if (value === 'pending')
    return completeComponents.includes(name)
      ? [`${at}: a required example is missing`]
      : [];
  if (Array.isArray(value) && value.length)
    return value.flatMap((id) => {
      const recipe = list.find((entry) => entry.id === id);
      if (!recipe) return [`${at}: unknown recipe ${id}`];
      return recipe.components.includes(name)
        ? []
        : [`${at}: ${id} is not published for ${name}`];
    });
  if (typeof value?.na !== 'string')
    return [`${at}: list recipe ids, { na }, or 'pending'`];
  if (!value.na.trim()) return [`${at}: not-applicable needs a reason`];
  return contradictsManifest(aspect, component)
    ? [`${at}: not applicable, but the manifest lists choices`]
    : [];
}

function auditTable(list, table, components) {
  const problems = Object.keys(components)
    .filter((name) => !table[name])
    .map((name) => `${name} has no coverage row`);
  for (const [name, aspects] of Object.entries(table)) {
    const component = components[name];
    if (!component) {
      problems.push(`coverage lists unknown component ${name}`);
      continue;
    }
    for (const aspect of new Set([...coverageAspects, ...Object.keys(aspects)]))
      problems.push(
        ...(coverageAspects.includes(aspect)
          ? auditAspect(name, aspect, aspects[aspect], { list, component })
          : [`${name}: unknown coverage aspect ${aspect}`]),
      );
  }
  return problems;
}

/** Problems in recipe metadata and the coverage table for `components`. */
export function auditRecipes(
  components,
  { list = recipes, table = coverage } = {},
) {
  return [
    ...auditEntries(list, table, components),
    ...auditTable(list, table, components),
  ];
}
