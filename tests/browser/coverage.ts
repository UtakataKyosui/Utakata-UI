/** Rule of the test that renders the `props` values registered below. */
const publicProps = 'coverage.public-props';

function checkedBy<const V extends string>(check: string, values: V[]) {
  return Object.fromEntries(values.map((value) => [value, check])) as Record<
    V,
    string
  >;
}
const actionVariants = checkedBy(publicProps, [
  'solid',
  'secondary',
  'outline',
  'ghost',
  'destructive',
  'link',
]);
const controlSizes = checkedBy(publicProps, ['sm', 'md', 'lg']);

/** Explicit review contract. Never derive expected values from the manifest:
 * adding a public value must require a deliberate fixture/coverage review. */
export const coverage = {
  Button: {
    axes: {
      variants: [
        'solid',
        'secondary',
        'outline',
        'ghost',
        'destructive',
        'link',
      ],
      sizes: ['sm', 'md', 'lg'],
    },
    selector: '.ui-button',
    states: {
      enabled: 'baseline.rendered-axe',
      keyboard: 'baseline.keyboard-focus',
      disabled: 'coverage.public-configurations',
    },
  },
  IconButton: {
    axes: {
      variants: [
        'solid',
        'secondary',
        'outline',
        'ghost',
        'destructive',
        'link',
      ],
      sizes: ['sm', 'md', 'lg'],
    },
    selector: '.ui-icon-button',
    states: {
      enabled: 'baseline.rendered-axe',
      keyboard: 'icon-button.focus-visible',
      forcedColors: 'icon-button.forced-colors-focus',
    },
  },
  LinkButton: {
    axes: {
      variants: [
        'solid',
        'secondary',
        'outline',
        'ghost',
        'destructive',
        'link',
      ],
      sizes: ['sm', 'md', 'lg'],
    },
    selector: '.ui-link-button',
    states: {
      enabled: 'baseline.rendered-axe',
      keyboard: 'link-button.focus-visible',
      forcedColors: 'link-button.forced-colors-focus',
    },
  },
  ActionButton: {
    axes: {
      variants: [
        'solid',
        'secondary',
        'outline',
        'ghost',
        'destructive',
        'link',
      ],
      sizes: ['sm', 'md', 'lg'],
    },
    selector: '.ui-action-button',
    states: {
      enabled: 'baseline.rendered-axe',
      keyboard: 'action-button.browser-keyboard',
      disabled: 'coverage.public-configurations',
    },
  },
  Field: {
    axes: {},
    selector: '.ui-field',
    states: {
      labelled: 'baseline.rendered-axe',
      focus: 'baseline.forced-colors',
    },
  },
  Dialog: {
    axes: {},
    selector: '.ui-dialog',
    states: {
      open: 'dialog.browser-keyboard',
      closed: 'dialog.browser-keyboard',
    },
  },
  Kbd: {
    axes: { sizes: ['sm', 'md'] },
    selector: '.ui-kbd',
    states: { static: 'coverage.public-configurations' },
  },
  Separator: {
    axes: { orientations: ['horizontal', 'vertical'] },
    selector: '.ui-separator',
    states: {
      decorative: 'coverage.public-configurations',
      semantic: 'coverage.public-configurations',
    },
  },
  Sheet: {
    axes: { sides: ['top', 'right', 'bottom', 'left'] },
    selector: '.ui-sheet__popup',
    states: {
      open: 'sheet.focus-containment',
      closed: 'sheet.dismissal-focus-return',
    },
  },
  Drawer: {
    axes: { sides: ['top', 'right', 'bottom', 'left'] },
    selector: '.ui-drawer__popup',
    states: {
      open: 'drawer.focus-containment',
      closed: 'drawer.dismissal-focus-return',
    },
  },
  Badge: {
    axes: { variants: ['solid', 'outline', 'subtle', 'destructive'] },
    selector: '.ui-badge',
    states: {
      short: 'badge.visual-theme',
      long: 'badge.visual-theme',
      icon: 'badge.visual-theme',
    },
  },
  Skeleton: {
    axes: { shapes: ['rect', 'circle'] },
    selector: '.ui-skeleton',
    states: {
      loading: 'skeleton.motion-theme',
      reducedMotion: 'skeleton.motion-theme',
      forcedColors: 'skeleton.motion-theme',
    },
  },
  Spinner: {
    axes: { sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-spinner',
    states: {
      running: 'spinner.motion-theme',
      reducedMotion: 'spinner.motion-theme',
    },
    props: {
      contentEditable: {
        excluded:
          'Native HTML attribute passed through unchanged; Spinner has no editable design or behavior.',
      },
    },
  },
  Card: {
    axes: { headingLevels: ['1', '2', '3', '4', '5', '6'] },
    selector: '.ui-card',
    states: { longContent: 'card.layout-theme' },
  },
  Empty: {
    axes: { headingLevels: ['1', '2', '3', '4', '5', '6'] },
    selector: '.ui-empty',
    states: {
      longContent: 'empty.reflow-actions',
      namedActions: 'empty.reflow-actions',
    },
  },
  Carousel: {
    axes: {},
    selector: '.ui-carousel',
    states: {
      first: 'carousel.navigation',
      last: 'carousel.navigation',
      scroll: 'carousel.navigation',
      focused: 'carousel.visual',
    },
  },
  Item: {
    axes: {},
    selector: '.ui-item',
    states: {
      static: 'item.layout-focus',
      link: 'item.layout-focus',
      button: 'item.layout-focus',
      longContent: 'item.layout-focus',
    },
  },
  Alert: {
    axes: { variants: ['default', 'destructive'] },
    selector: '.ui-alert',
    states: { static: 'alert.visual-theme', longContent: 'alert.visual-theme' },
    props: {
      'Root.role': checkedBy(publicProps, ['status', 'alert']),
      'Feedback.role': checkedBy(publicProps, ['status', 'alert']),
      'Feedback.variant': checkedBy(publicProps, ['default', 'destructive']),
    },
  },
  Avatar: {
    axes: { sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-avatar',
    states: { image: 'avatar.visual-theme', fallback: 'avatar.visual-theme' },
  },
  Progress: {
    axes: {},
    selector: '.ui-progress',
    states: {
      determinate: 'progress.visual-motion',
      indeterminate: 'progress.visual-motion',
    },
  },
  ScrollArea: {
    axes: {},
    selector: '.ui-scroll-area',
    states: { overflow: 'scroll-area.native-scroll' },
    props: {
      scrollbar: checkedBy(publicProps, ['auto', 'hidden']),
    },
  },
  Table: {
    axes: {},
    selector: '.ui-table',
    states: { overflow: 'table.reflow-focus' },
  },
  Chart: {
    axes: { series: ['1', '2', '3', '4', '5', '6'] },
    selector: '.ui-chart__marker',
    states: {
      closed: 'chart.keyboard-theme-motion',
      open: 'chart.keyboard-theme-motion',
      reducedMotion: 'chart.keyboard-theme-motion',
    },
    props: {
      // Every legend item renders the Marker that the `series` axis measures.
      'LegendItem.series': checkedBy('coverage.public-configurations', [
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
      ]),
    },
  },
  Breadcrumb: {
    axes: {},
    selector: '.ui-breadcrumb',
    states: {
      current: 'breadcrumb.reflow-focus',
      wrapping: 'breadcrumb.reflow-focus',
    },
  },
  Pagination: {
    axes: {},
    selector: '.ui-pagination',
    states: {
      disabled: 'pagination.disabled-direction',
      current: 'pagination.target-reflow',
    },
  },
  Sidebar: {
    axes: {},
    selector: '.ui-sidebar',
    states: {
      expanded: 'sidebar.keyboard',
      collapsed: 'sidebar.responsive-focus',
    },
    props: {
      'Trigger.variant': actionVariants,
      'Trigger.size': controlSizes,
    },
  },
  Input: {
    axes: { sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-input',
    states: {
      enabled: 'input.visual-theme',
      disabled: 'input.visual-theme',
      readOnly: 'input.visual-theme',
      invalid: 'input.visual-theme',
    },
  },
  TextField: {
    axes: { sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-text-field',
    states: {
      labelled: 'baseline.rendered-axe',
      described: 'baseline.rendered-axe',
      invalid: 'baseline.rendered-axe',
      disabled: 'baseline.rendered-axe',
    },
    props: {
      type: checkedBy(publicProps, [
        'text',
        'email',
        'password',
        'search',
        'tel',
        'url',
      ]),
    },
  },
  TextareaField: {
    axes: { sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-textarea-field',
    states: {
      labelled: 'baseline.rendered-axe',
      described: 'baseline.rendered-axe',
      invalid: 'baseline.rendered-axe',
      disabled: 'baseline.rendered-axe',
    },
  },
  Textarea: {
    axes: { sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-textarea',
    states: {
      enabled: 'textarea.keyboard-input',
      disabled: 'textarea.keyboard-input',
      readOnly: 'textarea.keyboard-input',
      invalid: 'textarea.keyboard-input',
    },
  },
  NativeSelect: {
    axes: { sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-native-select',
    states: {
      enabled: 'native-select.browser-behavior',
      disabled: 'native-select.browser-behavior',
      invalid: 'native-select.browser-behavior',
    },
  },
  Checkbox: {
    axes: {},
    selector: '.ui-checkbox',
    states: {
      checked: 'checkbox.reset-browser',
      unchecked: 'checkbox.reset-browser',
      resetCanceled: 'checkbox.reset-browser',
    },
  },
  Switch: {
    axes: {},
    selector: '.ui-switch',
    states: {
      enabled: 'switch.keyboard-pointer',
      disabled: 'switch.keyboard-pointer',
      readOnly: 'switch.keyboard-pointer',
    },
  },
  RadioGroup: {
    axes: { orientations: ['vertical', 'horizontal'] },
    selector: '.ui-radio-group',
    states: {
      selected: 'radio-group.keyboard',
      disabled: 'radio-group.keyboard',
    },
  },
  Select: {
    axes: {},
    selector: '.ui-select__trigger',
    states: {
      open: 'select.keyboard-selection',
      dismissed: 'select.popup-position-dismiss',
    },
  },
  InputOTP: {
    axes: {},
    selector: '.ui-input-otp',
    states: {
      empty: 'input-otp.keyboard-paste',
      complete: 'input-otp.keyboard-paste',
      invalid: 'input-otp.invalid-state',
      disabled: 'input-otp.target-size',
    },
  },
  Combobox: {
    axes: {},
    selector: '.ui-combobox__input',
    states: {
      open: 'combobox.keyboard-selection',
      dismissed: 'combobox.dismiss-focus',
      composing: 'combobox.ime-browser',
      focused: 'combobox.visual-forced',
    },
  },
  Command: {
    axes: {},
    selector: '.ui-command',
    states: {
      open: 'command.keyboard-execute',
      dismissed: 'command.dialog-focus',
      focused: 'command.visual-forced',
    },
  },
  Slider: {
    axes: {},
    selector: '.ui-slider',
    states: { minimum: 'slider.keyboard', maximum: 'slider.keyboard' },
  },
  Collapsible: {
    axes: {},
    selector: '.ui-collapsible',
    states: {
      open: 'collapsible.keyboard-focus',
      closed: 'collapsible.keyboard-focus',
    },
  },
  Accordion: {
    axes: { headingLevels: [2, 3, 4, 5, 6] },
    selector: '.ui-accordion',
    states: {
      open: 'accordion.keyboard-focus',
      closed: 'accordion.keyboard-focus',
      disabled: 'accordion.keyboard-focus',
    },
  },
  Tabs: {
    axes: { orientations: ['horizontal', 'vertical'] },
    selector: '.ui-tabs',
    states: { selected: 'tabs.keyboard', disabled: 'tabs.keyboard' },
  },
  Toggle: {
    axes: { variants: ['outline', 'ghost'], sizes: ['sm', 'md', 'lg'] },
    selector: '.ui-toggle',
    states: {
      pressed: 'toggle.visual-theme',
      unpressed: 'toggle.visual-theme',
      disabled: 'toggle.keyboard',
    },
  },
  Tooltip: {
    axes: {},
    selector: '.ui-tooltip__trigger',
    states: {
      hover: 'tooltip.hoverable',
      focus: 'tooltip.focus-hover-escape',
      dismissed: 'tooltip.focus-hover-escape',
    },
  },
  HoverCard: {
    axes: {},
    selector: '.ui-hover-card__trigger',
    states: {
      hover: 'hover-card.hoverable',
      focus: 'hover-card.focus-hover-escape',
      dismissed: 'hover-card.focus-hover-escape',
    },
  },
  Popover: {
    axes: {},
    selector: '.ui-popover__trigger',
    states: {
      open: 'popover.open-dismiss-focus',
      closed: 'popover.open-dismiss-focus',
    },
  },
  DropdownMenu: {
    axes: {},
    selector: '.ui-dropdown-menu__trigger',
    states: {
      open: 'dropdown-menu.keyboard',
      closed: 'dropdown-menu.activate-dismiss',
    },
  },
  ContextMenu: {
    axes: {},
    selector: '.ui-context-menu__trigger',
    states: {
      open: 'context-menu.keyboard',
      closed: 'context-menu.activate-dismiss',
    },
  },
  Menubar: {
    axes: { orientations: ['horizontal', 'vertical'] },
    selector: '.ui-menubar',
    states: {
      open: 'menubar.keyboard',
      closed: 'menubar.activate-dismiss',
    },
  },
  NavigationMenu: {
    axes: {},
    selector: '.ui-navigation-menu',
    states: {
      open: 'navigation-menu.keyboard',
      closed: 'navigation-menu.pointer',
      current: 'navigation-menu.forced-colors',
    },
  },
  AlertDialog: {
    axes: {},
    selector: '.ui-alert-dialog__trigger',
    states: {
      open: 'alert-dialog.initial-focus-containment',
      closed: 'alert-dialog.dismissal-focus-return',
    },
  },
  ConfirmDialog: {
    axes: {},
    selector: '.ui-confirm-dialog',
    states: {
      open: 'confirm-dialog.initial-focus-containment',
      closed: 'confirm-dialog.dismissal-focus-return',
    },
    props: {
      variant: checkedBy(publicProps, ['solid', 'destructive']),
    },
  },
  TitledDialog: {
    axes: {},
    selector: '.ui-titled-dialog',
    states: {
      open: 'titled-dialog.browser-keyboard',
      closed: 'titled-dialog.browser-keyboard',
    },
  },
  Toast: {
    axes: {},
    selector: '.ui-toast',
    states: {
      visible: 'toast.viewport-layout',
      paused: 'toast.pause-on-hover-focus',
      dismissed: 'toast.close-action-keyboard',
    },
  },
  InputGroup: {
    axes: {
      aligns: ['inline-start', 'inline-end', 'block-start', 'block-end'],
    },
    selector: '.ui-input-group__addon',
    states: {
      invalid: 'input-group.visual-states',
      disabled: 'input-group.visual-states',
      readOnly: 'input-group.visual-states',
    },
    props: {
      'Button.variant': actionVariants,
      'Button.size': controlSizes,
    },
  },
  ToggleGroup: {
    axes: { orientations: ['horizontal', 'vertical'] },
    selector: '.ui-toggle-group',
    states: {
      single: 'toggle-group.keyboard',
      multiple: 'toggle-group.keyboard',
      disabled: 'toggle-group.keyboard',
    },
    props: {
      'Item.variant': checkedBy(publicProps, ['outline', 'ghost']),
      'Item.size': controlSizes,
    },
  },
  DatePicker: {
    axes: {},
    selector: '.ui-date-picker',
    states: {
      empty: 'date-picker.keyboard',
      selected: 'date-picker.keyboard',
      invalid: 'date-picker.keyboard',
      disabled: 'date-picker.keyboard',
      open: 'date-picker.visual-states',
    },
  },
  Calendar: {
    axes: {},
    selector: '.ui-calendar',
    states: {
      single: 'calendar.keyboard',
      range: 'calendar.visual-states',
      disabled: 'calendar.keyboard',
      today: 'calendar.visual-states',
    },
    props: {
      mode: { single: 'calendar.keyboard', range: 'calendar.visual-states' },
    },
  },
  Resizable: {
    axes: { orientations: ['horizontal', 'vertical'] },
    selector: '.ui-resizable',
    states: {
      horizontal: 'resizable.keyboard-pointer-browser',
      vertical: 'resizable.keyboard-pointer-browser',
      rtl: 'resizable.keyboard-pointer-browser',
      constrained: 'resizable.keyboard-pointer-browser',
    },
  },
  ButtonGroup: {
    axes: { orientations: ['horizontal', 'vertical'] },
    selector: '.ui-button-group',
    states: {
      disabled: 'button-group.keyboard',
      wrapping: 'button-group.visual-layout',
    },
  },
} as const;

type Entry = {
  axes: Record<string, readonly (string | number)[]>;
  selector: string;
  states: Record<string, string>;
  /** Enumerated props that no axis measures, keyed by `Part.prop` or `prop`. */
  props?: Record<string, Record<string, string> | Excluded>;
};
/** A value set left out of the guarantee. The ledger keeps the reason. */
type Excluded = { excluded: string };
type Component = {
  qualityRules: readonly { id: string; verification: string }[];
  verificationStates: readonly string[];
  [key: string]: unknown;
};

export function validateCoverage(
  components: Record<string, Component>,
  registry: Record<string, Entry> = coverage,
) {
  const ignored = new Set([
    'parts',
    'qualityRules',
    'avoid',
    'verificationStates',
  ]);
  if (
    Object.keys(components).sort().join() !==
    Object.keys(registry).sort().join()
  )
    throw new Error(
      'Public component coverage registration differs from manifest',
    );
  for (const [name, component] of Object.entries(components)) {
    const entry = registry[name];
    if (!entry || !Object.keys(entry.states).length)
      throw new Error(`Missing states: ${name}`);
    if (
      Object.keys(entry.states).sort().join() !==
      [...component.verificationStates].sort().join()
    )
      throw new Error(`Missing or stale state definitions: ${name}`);
    const axes = Object.fromEntries(
      Object.entries(component).filter(
        ([key, value]) =>
          !ignored.has(key) &&
          Array.isArray(value) &&
          value.every((v) => typeof v === 'string' || typeof v === 'number'),
      ),
    );
    if (
      Object.keys(axes).sort().join() !==
        Object.keys(entry.axes).sort().join() ||
      Object.entries(axes).some(
        ([key, values]) =>
          JSON.stringify(values) !== JSON.stringify(entry.axes[key]),
      )
    )
      throw new Error(`Public axes need fixture review: ${name}`);
    validateChecks(name, entry, component);
  }
}

const sharedChecks = ['coverage.public-configurations', publicProps];

function validateChecks(name: string, entry: Entry, component: Component) {
  const own = component.qualityRules
    .filter(({ verification }) => verification === 'browser')
    .map(({ id }) => id);
  const known = [...sharedChecks, ...own];
  const unknown = [...Object.values(entry.states), ...propChecks(entry)].find(
    (rule) => !rule.startsWith('baseline.') && !known.includes(rule),
  );
  if (unknown)
    throw new Error(`Unknown browser state check: ${name}: ${unknown}`);
}

type InspectedProp = {
  name: string;
  own: boolean;
  branches: readonly { literals: readonly string[] }[];
};
type InspectedComponent = {
  component: string;
  props: readonly InspectedProp[];
};

const axisOfProp: Record<string, string> = {
  variant: 'variants',
  size: 'sizes',
  orientation: 'orientations',
  side: 'sides',
  shape: 'shapes',
  align: 'aligns',
  series: 'series',
  level: 'headingLevels',
};

const isExcluded = (values: object): values is Excluded => 'excluded' in values;
const sameValues = (
  left: readonly (string | number)[],
  right: readonly (string | number)[],
) => [...left].map(String).sort().join() === [...right].sort().join();

/** Own props with string literal values, such as `InputGroup` `Button.size`. */
function enumeratedProps(components: readonly InspectedComponent[]) {
  return components.flatMap(({ component, props }) => {
    const [name = '', ...parts] = component.split('.');
    return props
      .filter(({ own }) => own)
      .map((prop) => ({
        name,
        key: [...parts, prop.name].join('.'),
        axis: axisOfProp[prop.name],
        values: [...new Set(prop.branches.flatMap((item) => item.literals))],
      }))
      .filter(({ values }) => values.length > 0);
  });
}

function registeredValues(values: Record<string, string> | Excluded) {
  if (!isExcluded(values)) return Object.keys(values);
  if (!values.excluded.trim()) throw new Error('Excluded values need a reason');
  return undefined;
}

/**
 * Compares the string literal values that the public types accept with this
 * registry, so a value added only to a type cannot pass unreviewed. One axis
 * measures one part; the same prop on another part needs its own entry.
 * Numeric literals, booleans and open strings are not enumerated here.
 */
export function validatePublicProps(
  components: readonly InspectedComponent[],
  registry: Record<string, Entry> = coverage,
) {
  const unused = new Set(
    Object.entries(registry).flatMap(([name, { props = {} }]) =>
      Object.keys(props).map((key) => `${name}: ${key}`),
    ),
  );
  const measured = new Set<string>();
  for (const { name, key, axis, values } of enumeratedProps(components)) {
    const entry = registry[name];
    const id = `${name}: ${key}`;
    const explicit = entry?.props?.[key];
    let registered: readonly (string | number)[] | undefined;
    if (explicit) {
      unused.delete(id);
      registered = registeredValues(explicit);
      if (!registered) continue;
    } else if (axis && !measured.has(`${name}: ${axis}`)) {
      measured.add(`${name}: ${axis}`);
      registered = entry?.axes[axis];
    }
    if (!registered || !sameValues(registered, values))
      throw new Error(
        `Public prop values need fixture review: ${id} accepts ${values.join(' | ')}`,
      );
  }
  if (unused.size > 0)
    throw new Error(
      `Stale public prop registration: ${[...unused].join(', ')}`,
    );
}

const propChecks = (entry: Entry) =>
  Object.values(entry.props ?? {}).flatMap((values) =>
    isExcluded(values) ? [] : Object.values(values),
  );

export const requiredStateRuleIds = [
  ...new Set(
    Object.values<Entry>(coverage).flatMap((entry) => [
      ...Object.values(entry.states),
      ...propChecks(entry),
    ]),
  ),
];
