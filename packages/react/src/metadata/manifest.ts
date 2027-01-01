import { accordionManifest } from './components/Accordion.js';
import { actionButtonManifest } from './components/ActionButton.js';
import { alertManifest } from './components/Alert.js';
import { alertDialogManifest } from './components/AlertDialog.js';
import { avatarManifest } from './components/Avatar.js';
import { badgeManifest } from './components/Badge.js';
import { breadcrumbManifest } from './components/Breadcrumb.js';
import { buttonGroupManifest } from './components/ButtonGroup.js';
import { calendarManifest } from './components/Calendar.js';
import { cardManifest } from './components/Card.js';
import { carouselManifest } from './components/Carousel.js';
import { chartManifest } from './components/Chart.js';
import { checkboxManifest } from './components/Checkbox.js';
import { collapsibleManifest } from './components/Collapsible.js';
import { comboboxManifest } from './components/Combobox.js';
import { commandManifest } from './components/Command.js';
import { confirmDialogManifest } from './components/ConfirmDialog.js';
import { contextMenuManifest } from './components/ContextMenu.js';
import { datePickerManifest } from './components/DatePicker.js';
import { drawerManifest } from './components/Drawer.js';
import { dropdownMenuManifest } from './components/DropdownMenu.js';
import { emptyManifest } from './components/Empty.js';
import { hoverCardManifest } from './components/HoverCard.js';
import { iconButtonManifest } from './components/IconButton.js';
import { inputManifest } from './components/Input.js';
import { inputGroupManifest } from './components/InputGroup.js';
import { inputOTPManifest } from './components/InputOTP.js';
import { itemManifest } from './components/Item.js';
import { kbdManifest } from './components/Kbd.js';
import { linkButtonManifest } from './components/LinkButton.js';
import { menubarManifest } from './components/Menubar.js';
import { nativeSelectManifest } from './components/NativeSelect.js';
import { navigationMenuManifest } from './components/NavigationMenu.js';
import { paginationManifest } from './components/Pagination.js';
import { popoverManifest } from './components/Popover.js';
import { progressManifest } from './components/Progress.js';
import { radioGroupManifest } from './components/RadioGroup.js';
import { resizableManifest } from './components/Resizable.js';
import { scrollAreaManifest } from './components/ScrollArea.js';
import { selectManifest } from './components/Select.js';
import { separatorManifest } from './components/Separator.js';
import { sheetManifest } from './components/Sheet.js';
import { sidebarManifest } from './components/Sidebar.js';
import { skeletonManifest } from './components/Skeleton.js';
import { sliderManifest } from './components/Slider.js';
import { spinnerManifest } from './components/Spinner.js';
import { switchManifest } from './components/Switch.js';
import { tableManifest } from './components/Table.js';
import { tabsManifest } from './components/Tabs.js';
import { textareaManifest } from './components/Textarea.js';
import { textareaFieldManifest } from './components/TextareaField.js';
import { textFieldManifest } from './components/TextField.js';
import { titledDialogManifest } from './components/TitledDialog.js';
import { toastManifest } from './components/Toast.js';
import { toggleManifest } from './components/Toggle.js';
import { toggleGroupManifest } from './components/ToggleGroup.js';
import { tooltipManifest } from './components/Tooltip.js';
import { qualityRules } from './quality.js';
import { packageName, packageVersion } from './release.js';
import { withVerificationStates } from './verification.js';

const manifest = {
  version: 1,
  framework: 'Utakata-UI',
  package: { name: packageName, version: packageVersion },
  styling: {
    propsType: 'LismStyleProps',
    responsive:
      'Ancestor container queries; use Box isContainer. Standard sm/md/lg: 480/800/1120px; xl requires custom CSS.',
    examples: ['p', 'g', 'w', 'fz', 'bgc', 'layout'],
    applicability:
      'DOM-producing components and parts; not state roots, providers, portals or collections.',
    precedence:
      'Component-specific props and accessibility constraints take precedence over Lism styling props.',
    responsibility:
      'Reverify contrast, focus, target sizes, reflow and reduced motion after changing styling.',
  },
  sharedQualityRules: qualityRules.shared,
  components: {
    Button: {
      qualityRules: qualityRules.Button,
      description:
        'An action control built on the native button behavior from Base UI.',
      props: {
        variant: {
          type: 'solid | secondary | outline | ghost | destructive | link',
          default: 'solid',
        },
        size: {
          type: 'sm | md | lg',
          default: 'md',
        },
        isIconOnly: {
          type: 'boolean; true requires aria-label or aria-labelledby',
          default: false,
        },
        isSquare: {
          type: 'boolean; allowed only with isIconOnly, not with width',
          default: false,
        },
        iconOnly: {
          type: 'boolean; deprecated, use isIconOnly; removed in v2',
          default: false,
        },
        square: {
          type: 'boolean; deprecated, use isSquare; removed in v2',
          default: false,
        },
        width: {
          type: 'hug | fill; excludes the Lism w, min-w, max-w, sz, min-sz and max-sz props',
          default: 'hug',
        },
        disabled: {
          type: 'boolean',
          default: false,
        },
      },
      variants: [
        'solid',
        'secondary',
        'outline',
        'ghost',
        'destructive',
        'link',
      ],
      sizes: ['sm', 'md', 'lg'],
      widths: ['hug', 'fill'],
      composition:
        'Place visible text inside Button. For icon-only content use isIconOnly with aria-label or aria-labelledby; add isSquare for an equal-width target (sm 32px, md 40px, lg 48px from --ui-control-min-sm/md/lg; there is no xs). width="hug" (default) follows the content; width="fill" takes the container width and wraps long text, and excludes the Lism sizing props. Use secondary for supporting actions and destructive for dangerous actions, with the consequence stated in text; confirmation (for example AlertDialog) is the consumer\'s responsibility. link styles an action as text but stays a button; for navigation use a real link element (an anchor with href), not a Button. Development diagnostics warn about missing name sources and dangling label/description references.',
      avoid: [
        'Do not replace an action button with a non-semantic element.',
        'Do not use destructive for navigation or rely on its color alone; state the action in text.',
        'Do not use variant="link" on a button for navigation; render a link element instead.',
        'Do not pass unsupported visual props; use variant, size, className, and CSS custom properties.',
      ],
      example: '<Button variant="solid" size="md">Save</Button>',
      accessibility:
        'Retains Base UI native button semantics, disabled behavior, and keyboard support. isIconOnly requires an explicit name source at typecheck time; empty or unresolved names need runtime and axe checks.',
    },
    Field: {
      qualityRules: qualityRules.Field,
      description: 'A form field composed from Base UI Field parts.',
      parts: ['Root', 'Label', 'Control', 'Description', 'Error'],
      partProps: {
        Root: 'Base UI FieldRootProps',
        Label: 'Base UI FieldLabelProps',
        Control:
          'Base UI FieldControlProps and controlSize (sm | md | lg, default md)',
        Description: 'Base UI FieldDescriptionProps',
        Error: 'Base UI FieldErrorProps',
      },
      defaults: {
        disabled: false,
        validationMode: 'onSubmit',
        controlSize: 'md',
      },
      controlSizes: ['sm', 'md', 'lg'],
      composition:
        'Field.Root contains Field.Label, Field.Control, and optional Description or Error parts. controlSize matches the text and padding of the Input step and does not change the width; the native size attribute stays an HTML attribute.',
      avoid: [
        'Do not use placeholder text as the only label.',
        'Do not omit Field.Label when composing a control.',
      ],
      example:
        '<Field.Root><Field.Label>Email</Field.Label><Field.Control type="email" /></Field.Root>',
      accessibility:
        'Associate every control with a visible Field.Label; use Description and Error for additional context. Development diagnostics warn about missing name sources and dangling label/description references.',
    },
    Dialog: {
      qualityRules: qualityRules.Dialog,
      description: 'A modal dialog composed from Base UI Dialog parts.',
      parts: [
        'Root',
        'Trigger',
        'Portal',
        'Backdrop',
        'Popup',
        'Title',
        'Description',
        'Close',
      ],
      partProps: {
        Root: 'Base UI DialogRootProps',
        Trigger: 'Base UI DialogTriggerProps',
        Portal: 'Base UI DialogPortalProps',
        Backdrop: 'Base UI DialogBackdropProps',
        Popup: 'Base UI DialogPopupProps',
        Title: 'Base UI DialogTitleProps',
        Description: 'Base UI DialogDescriptionProps',
        Close: 'Base UI DialogCloseProps',
      },
      defaults: { open: false },
      composition:
        'Dialog.Root contains a Trigger and a Portal with Backdrop and Popup; Popup should include a Title.',
      avoid: [
        'Do not create a modal without a Dialog.Title.',
        'Do not duplicate Base UI open state, focus management, or Escape dismissal.',
      ],
      example:
        '<Dialog.Root><Dialog.Trigger>Open</Dialog.Trigger><Dialog.Portal><Dialog.Popup><Dialog.Title>Details</Dialog.Title></Dialog.Popup></Dialog.Portal></Dialog.Root>',
      accessibility:
        'Base UI manages modal focus, dismissal, and dialog semantics; provide a Title and an optional useful Description. Development diagnostics warn about missing name sources and dangling label/description references.',
    },
    IconButton: iconButtonManifest,
    LinkButton: linkButtonManifest,
    ActionButton: actionButtonManifest,
    Item: itemManifest,
    Kbd: kbdManifest,
    ScrollArea: scrollAreaManifest,
    Separator: separatorManifest,
    Sheet: sheetManifest,
    Drawer: drawerManifest,
    Badge: badgeManifest,
    Skeleton: skeletonManifest,
    Spinner: spinnerManifest,
    Card: cardManifest,
    Empty: emptyManifest,
    Carousel: carouselManifest,
    Alert: alertManifest,
    Avatar: avatarManifest,
    Progress: progressManifest,
    Table: tableManifest,
    Chart: chartManifest,
    Breadcrumb: breadcrumbManifest,
    Pagination: paginationManifest,
    NavigationMenu: navigationMenuManifest,
    Sidebar: sidebarManifest,
    Input: inputManifest,
    Textarea: textareaManifest,
    TextField: textFieldManifest,
    TextareaField: textareaFieldManifest,
    NativeSelect: nativeSelectManifest,
    Checkbox: checkboxManifest,
    Switch: switchManifest,
    RadioGroup: radioGroupManifest,
    Select: selectManifest,
    InputOTP: inputOTPManifest,
    Combobox: comboboxManifest,
    Command: commandManifest,
    Slider: sliderManifest,
    Collapsible: collapsibleManifest,
    Accordion: accordionManifest,
    Tabs: tabsManifest,
    Toggle: toggleManifest,
    Tooltip: tooltipManifest,
    Popover: popoverManifest,
    HoverCard: hoverCardManifest,
    DropdownMenu: dropdownMenuManifest,
    ContextMenu: contextMenuManifest,
    Menubar: menubarManifest,
    AlertDialog: alertDialogManifest,
    ConfirmDialog: confirmDialogManifest,
    TitledDialog: titledDialogManifest,
    Toast: toastManifest,
    InputGroup: inputGroupManifest,
    ToggleGroup: toggleGroupManifest,
    ButtonGroup: buttonGroupManifest,
    Calendar: calendarManifest,
    DatePicker: datePickerManifest,
    Resizable: resizableManifest,
  },
} as const;

/**
 * Public machine-readable manifest of Utakata-UI: package name and version,
 * styling rules, every component's API, composition, accessibility and
 * examples, and the shared quality rules.
 *
 * @remarks
 * It is the source for the generated component reference and MCP output.
 * Each component entry also carries its `qualityRules` and the reviewed
 * `verificationStates`. Treat it as read-only data; changing public API
 * requires updating the manifest alongside the component.
 */
export const componentManifest = {
  ...manifest,
  components: withVerificationStates(manifest.components),
} as const;

/** Visual style names accepted by Button's `variant` prop; derived from the manifest. */
export type ButtonVariant =
  (typeof componentManifest.components.Button.variants)[number];
/** Size names accepted by Button's `size` prop; derived from the manifest. */
export type ButtonSize =
  (typeof componentManifest.components.Button.sizes)[number];
/** Width intents accepted by Button's `width` prop; derived from the manifest. */
export type ButtonWidth =
  (typeof componentManifest.components.Button.widths)[number];
/** Size names accepted by Field.Control's `controlSize`; derived from the manifest. */
export type FieldControlSize =
  (typeof componentManifest.components.Field.controlSizes)[number];
/** Sizes accepted by Kbd's `size` prop; derived from the manifest. */
export type KbdSize = (typeof componentManifest.components.Kbd.sizes)[number];
/** Directions accepted by Separator's `orientation` prop; derived from the manifest. */
export type SeparatorOrientation =
  (typeof componentManifest.components.Separator.orientations)[number];
