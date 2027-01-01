import { accordionQualityRules } from './components/Accordion.js';
import { actionButtonQualityRules } from './components/ActionButton.js';
import { alertQualityRules } from './components/Alert.js';
import { alertDialogQualityRules } from './components/AlertDialog.js';
import { avatarQualityRules } from './components/Avatar.js';
import { badgeQualityRules } from './components/Badge.js';
import { breadcrumbQualityRules } from './components/Breadcrumb.js';
import { buttonGroupQualityRules } from './components/ButtonGroup.js';
import { calendarQualityRules } from './components/Calendar.js';
import { cardQualityRules } from './components/Card.js';
import { carouselQualityRules } from './components/Carousel.js';
import { chartQualityRules } from './components/Chart.js';
import { checkboxQualityRules } from './components/Checkbox.js';
import { collapsibleQualityRules } from './components/Collapsible.js';
import { comboboxQualityRules } from './components/Combobox.js';
import { commandQualityRules } from './components/Command.js';
import { confirmDialogQualityRules } from './components/ConfirmDialog.js';
import { contextMenuQualityRules } from './components/ContextMenu.js';
import { datePickerQualityRules } from './components/DatePicker.js';
import { drawerQualityRules } from './components/Drawer.js';
import { dropdownMenuQualityRules } from './components/DropdownMenu.js';
import { hoverCardQualityRules } from './components/HoverCard.js';
import { iconButtonQualityRules } from './components/IconButton.js';
import { inputQualityRules } from './components/Input.js';
import { inputGroupQualityRules } from './components/InputGroup.js';
import { inputOTPQualityRules } from './components/InputOTP.js';
import { itemQualityRules } from './components/Item.js';
import { kbdQualityRules } from './components/Kbd.js';
import { linkButtonQualityRules } from './components/LinkButton.js';
import { menubarQualityRules } from './components/Menubar.js';
import { nativeSelectQualityRules } from './components/NativeSelect.js';
import { navigationMenuQualityRules } from './components/NavigationMenu.js';
import { paginationQualityRules } from './components/Pagination.js';
import { popoverQualityRules } from './components/Popover.js';
import { progressQualityRules } from './components/Progress.js';
import { radioGroupQualityRules } from './components/RadioGroup.js';
import { resizableQualityRules } from './components/Resizable.js';
import { scrollAreaQualityRules } from './components/ScrollArea.js';
import { selectQualityRules } from './components/Select.js';
import { separatorQualityRules } from './components/Separator.js';
import { sheetQualityRules } from './components/Sheet.js';
import { sidebarQualityRules } from './components/Sidebar.js';
import { skeletonQualityRules } from './components/Skeleton.js';
import { sliderQualityRules } from './components/Slider.js';
import { spinnerQualityRules } from './components/Spinner.js';
import { switchQualityRules } from './components/Switch.js';
import { tableQualityRules } from './components/Table.js';
import { tabsQualityRules } from './components/Tabs.js';
import { textareaQualityRules } from './components/Textarea.js';
import { textareaFieldQualityRules } from './components/TextareaField.js';
import { textFieldQualityRules } from './components/TextField.js';
import { titledDialogQualityRules } from './components/TitledDialog.js';
import { toastQualityRules } from './components/Toast.js';
import { toggleQualityRules } from './components/Toggle.js';
import { toggleGroupQualityRules } from './components/ToggleGroup.js';
import { tooltipQualityRules } from './components/Tooltip.js';

/**
 * One accessibility quality requirement for a component, as listed in the manifest.
 *
 * @remarks
 * `verification` says how the rule is checked: `automated` (jsdom/axe),
 * `browser` (real browser gate) or `manual` (human or assistive-technology
 * review that is never reported as passed). `severity` is `error` or `warning`.
 * `applicability`, `residual` and `criteria` (WCAG success criteria) are
 * optional and state the scope, the part that remains unchecked and the
 * related criteria. Rule `id`s must be unique within one evaluation.
 */
export interface QualityRule {
  id: string;
  requirement: string;
  verification: 'automated' | 'browser' | 'manual';
  severity: 'error' | 'warning';
  remediation: string;
  /** Scope and limits of independently measured properties. */
  applicability?: string;
  residual?: string;
  criteria?: readonly string[];
}

/**
 * Quality rules grouped by component name, plus a `shared` group that applies
 * across components.
 *
 * @remarks
 * The same rules appear in {@link componentManifest} as each component's
 * `qualityRules` and as `sharedQualityRules`. Pass a group (or a combination)
 * to `evaluateQuality` together with checks keyed by rule `id`. The rules
 * describe requirements and what is verified; they do not by themselves make a
 * consumer's application conformant.
 */
export const qualityRules = {
  Button: [
    {
      id: 'button.accessible-name',
      requirement: 'Every button has an accessible name.',
      verification: 'automated',
      severity: 'error',
      remediation:
        'Provide visible text or use isIconOnly with aria-label or aria-labelledby; resolve development diagnostics and verify computed names with axe.',
    },
    {
      id: 'button.disabled',
      requirement: 'A disabled button cannot activate its action.',
      verification: 'automated',
      severity: 'error',
      remediation: 'Preserve Base UI disabled behavior and native semantics.',
    },
    {
      id: 'button.destructive-text',
      requirement:
        'A destructive button states its action in text and is not the only safeguard; confirmation is the consumer responsibility.',
      verification: 'manual',
      severity: 'error',
      remediation:
        'Name the destructive action in visible text, do not rely on color, and confirm irreversible actions (for example with AlertDialog).',
      applicability: 'Consumer content using variant="destructive".',
      residual:
        'Whether the label and confirmation are understandable is not machine-verifiable.',
    },
    {
      id: 'button.control-size',
      requirement:
        'Button sizes follow --ui-control-min-sm/md/lg, square buttons stay square, and no token override makes an enabled Button smaller than 24 CSS px high (square: 24 by 24).',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Override the public control tokens instead of the component selectors, and keep the 24px floor.',
    },
    {
      id: 'button.width-fill',
      requirement:
        'width="fill" takes the container width and wraps long text without horizontal overflow; omitting width adds no width CSS.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Use width="fill" or the Lism sizing props, not both, and recheck custom CSS at 320 CSS px.',
    },
  ],
  Field: [
    {
      id: 'field.label-description',
      requirement: 'The control is associated with its label and description.',
      verification: 'automated',
      severity: 'error',
      remediation: 'Compose Label, Control and Description inside Field.Root.',
    },
    {
      id: 'field.control-size',
      requirement:
        'Field.Control follows controlSize, takes the container width without overflow (except checkbox and radio), keeps the native size attribute and stays at least 24 CSS px high.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Use controlSize for the size step and Lism w or local CSS only when the control needs its own width.',
    },
  ],
  Dialog: [
    {
      id: 'dialog.accessible-name',
      requirement:
        'An open dialog has an accessible name and, when useful, a description.',
      verification: 'automated',
      severity: 'error',
      remediation: 'Provide Dialog.Title and a useful Dialog.Description.',
    },
    {
      id: 'dialog.escape-focus-return',
      requirement:
        'Escape closes the dialog and restores focus to its trigger.',
      verification: 'automated',
      severity: 'error',
      remediation: 'Preserve Base UI dismissal and focus management.',
    },
    {
      id: 'dialog.browser-keyboard',
      requirement:
        'Real Tab and Shift+Tab remain in the open modal; Escape and Close restore focus to the trigger.',
      verification: 'browser',
      severity: 'error',
      remediation: 'Preserve Base UI keyboard and modal focus behavior.',
      applicability: 'Open modal with a connected trigger and a Close button.',
      residual: 'Trigger removal and nested modals require separate evidence.',
      criteria: ['2.1.1', '2.1.2', '2.4.3'],
    },
    {
      id: 'dialog.assistive-output',
      requirement:
        'Verify title, description, entry and return announcements using the supported screen-reader/browser combinations.',
      verification: 'manual',
      severity: 'error',
      remediation:
        'Record browser, assistive technology and findings before release.',
    },
  ],
  IconButton: iconButtonQualityRules,
  LinkButton: linkButtonQualityRules,
  ActionButton: actionButtonQualityRules,
  Item: itemQualityRules,
  Kbd: kbdQualityRules,
  ScrollArea: scrollAreaQualityRules,
  Separator: separatorQualityRules,
  Sheet: sheetQualityRules,
  Drawer: drawerQualityRules,
  Badge: badgeQualityRules,
  Skeleton: skeletonQualityRules,
  Spinner: spinnerQualityRules,
  Card: cardQualityRules,
  Carousel: carouselQualityRules,
  Alert: alertQualityRules,
  Avatar: avatarQualityRules,
  Progress: progressQualityRules,
  Table: tableQualityRules,
  Chart: chartQualityRules,
  Breadcrumb: breadcrumbQualityRules,
  Pagination: paginationQualityRules,
  Sidebar: sidebarQualityRules,
  Input: inputQualityRules,
  Textarea: textareaQualityRules,
  TextField: textFieldQualityRules,
  TextareaField: textareaFieldQualityRules,
  NativeSelect: nativeSelectQualityRules,
  Checkbox: checkboxQualityRules,
  Switch: switchQualityRules,
  RadioGroup: radioGroupQualityRules,
  Select: selectQualityRules,
  InputOTP: inputOTPQualityRules,
  Combobox: comboboxQualityRules,
  Command: commandQualityRules,
  Slider: sliderQualityRules,
  Collapsible: collapsibleQualityRules,
  Accordion: accordionQualityRules,
  Tabs: tabsQualityRules,
  Toggle: toggleQualityRules,
  Tooltip: tooltipQualityRules,
  Popover: popoverQualityRules,
  HoverCard: hoverCardQualityRules,
  DropdownMenu: dropdownMenuQualityRules,
  ContextMenu: contextMenuQualityRules,
  Menubar: menubarQualityRules,
  NavigationMenu: navigationMenuQualityRules,
  AlertDialog: alertDialogQualityRules,
  ConfirmDialog: confirmDialogQualityRules,
  TitledDialog: titledDialogQualityRules,
  Toast: toastQualityRules,
  InputGroup: inputGroupQualityRules,
  ToggleGroup: toggleGroupQualityRules,
  ButtonGroup: buttonGroupQualityRules,
  Calendar: calendarQualityRules,
  DatePicker: datePickerQualityRules,
  Resizable: resizableQualityRules,
  shared: [
    {
      id: 'lism.rendered-props',
      requirement:
        'Responsive Lism styling reaches the existing DOM element while actions, modal dismissal and focus return remain operable.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Translate Lism props before rendering, preserve refs and handlers, and load the library stylesheet with the documented layer order.',
      applicability:
        'Representative Button, Card, Field and Dialog fixture at 320px and 1280px in standard themes.',
      residual:
        'Arbitrary Lism overrides and consumer content require their own contrast, motion and assistive-technology verification.',
      criteria: ['1.4.10', '2.1.1', '2.4.3'],
    },
    {
      id: 'lism.aspect-ratio-frame',
      requirement:
        'A Lism frame (`Frame ar`) reserves its ratio before media loads, keeps it when the width changes or content overflows, and the media fills the frame.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Keep `ar` on the `Frame` element, put only the img, video or iframe inside it, and do not override aspect-ratio or overflow with custom CSS.',
      applicability:
        'Representative 16/9, container-responsive 1/1 to 16/9 and 4/3 frames with an image whose intrinsic ratio differs, a 320px container and overflowing text, in standard themes.',
      residual:
        'Alternative text, captions, transcripts, iframe titles, cropping of essential content and ratio strings accepted by Lism stay consumer responsibilities. Types do not validate ratio strings.',
      criteria: ['1.4.10'],
    },
    {
      id: 'theme.reduced-motion',
      requirement:
        'Reduced motion disables Button transitions and animation while Dialog remains operable.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Keep the prefers-reduced-motion override and keyboard dismissal.',
      applicability:
        'Every Button variant × size in both standard themes; media emulation.',
      residual:
        'OS preference propagation and physical device perception stay manual.',
      criteria: ['2.3.3 (product requirement)'],
    },
    {
      id: 'theme.target-size',
      requirement:
        'Enabled Button variants/sizes and Field controls have hit-testable targets of at least 24×24 CSS px.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Keep actual interactive areas at least 24×24 CSS px and unobscured.',
      applicability:
        'Standard Button and Field fixture; no spacing exceptions are used.',
      residual:
        'Physical touch effort and custom controls require separate verification.',
      criteria: ['2.5.8'],
    },
    {
      id: 'theme.reflow',
      requirement:
        'Button, Field and Dialog content remains available at 320 CSS px.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Allow wrapping and flexible control widths without clipping text or actions.',
      applicability:
        'English/Japanese long content, invalid Field, open/closed Dialog.',
      residual:
        'Text scaling is not actual browser zoom; physical zoom remains manual.',
      criteria: ['1.4.10'],
    },
    {
      id: 'theme.text-size',
      requirement:
        'Button, Field and Dialog retain content and operation with 200% text size at 320 CSS px.',
      verification: 'browser',
      severity: 'error',
      remediation: 'Wrap content without clipping text or actions.',
      applicability:
        'English/Japanese long content, invalid Field and open/closed Dialog.',
      residual: 'Text scaling does not establish actual browser zoom behavior.',
      criteria: ['1.4.4'],
    },
    {
      id: 'theme.text-spacing',
      requirement:
        'Specified line, paragraph, letter and word spacing does not lose content or operation.',
      verification: 'browser',
      severity: 'error',
      remediation: 'Allow text to grow and wrap with user spacing overrides.',
      applicability: 'Button and invalid Field content at 320 CSS px.',
      residual:
        'Arbitrary consumer content and custom CSS require revalidation.',
      criteria: ['1.4.12'],
    },
    {
      id: 'theme.interaction-contrast',
      requirement:
        'Enabled Button text retains 4.5:1 rendered contrast while hovered and keyboard focused.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Keep foreground/background contrast through interaction states.',
      applicability: 'Every Button variant × size in both standard themes.',
      residual:
        'Disabled controls are exempt from contrast; custom CSS needs revalidation.',
      criteria: ['1.4.3'],
    },
    {
      id: 'theme.interaction-states',
      requirement:
        'Hover and press on enabled controls change their appearance without the selected treatment, keep rendered contrast (text 4.5:1, control shape 3:1) in light and dark, and do not shift layout.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Use a neutral tint for hover and press, keep selected, checked and pressed marks separate, and avoid size or border-width changes.',
      applicability:
        'Button variant × size, Collapsible/Accordion triggers, Tabs.Tab, Toggle and ToggleGroup items, Select.Trigger, Checkbox, Switch, RadioGroup.Item and Slider.Thumb with real mouse hover and press in both standard themes.',
      residual:
        'Keyboard focus, touch input, physical devices, custom CSS and states not in the fixture need separate evidence.',
      criteria: ['1.4.3', '1.4.11', '1.4.1'],
    },
    {
      id: 'theme.interaction-disabled',
      requirement:
        'Disabled and read-only controls render identically at rest, on hover and while pressed.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Exclude :disabled, [data-disabled], [aria-disabled="true"] and [data-readonly] from hover and press rules.',
      applicability:
        'Disabled Button variant × size, triggers, tabs, toggles, Select, Checkbox, Switch, RadioGroup.Item and Slider.Thumb, plus a read-only Switch, in standard and forced colors.',
      residual:
        'Disabled controls are exempt from contrast; consumer-defined disabled styling needs revalidation.',
      criteria: ['4.1.2'],
    },
    {
      id: 'theme.interaction-forced-colors',
      requirement:
        'In forced colors hover shows a Highlight border, press a Highlight fill, and selected or checked controls keep their Highlight pairs.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Keep the forced-colors overrides for hover, press and selected states; author tints are ignored there.',
      applicability:
        'The same controls as theme.interaction-states in Chromium forced-colors emulation.',
      residual:
        'Physical OS high-contrast modes and system palettes other than the emulated one stay manual.',
      criteria: ['1.4.1', '1.4.11'],
    },
    {
      id: 'theme.interaction-reduced-motion',
      requirement:
        'With reduced motion, hover and press still change enabled controls but no transition or animation runs on them.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Add every new state transition to the prefers-reduced-motion override.',
      applicability:
        'The same controls as theme.interaction-states, including their ::before and ::after, with prefers-reduced-motion emulated.',
      residual:
        'OS preference propagation and physical device perception stay manual.',
      criteria: ['2.3.3 (product requirement)'],
    },
    {
      id: 'theme.hover-touch',
      requirement:
        'Every Utakata hover style applies only under (hover: hover) so a tap on a device without hover leaves no sticky hover.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Wrap :hover declarations in @media (hover: hover) and keep information and operations independent of hover.',
      applicability:
        'Every .ui- rule in the shipped stylesheet, plus a tap in a Chromium touch context that reports no hover support.',
      residual:
        'Physical touch devices, hybrid pointer/touch devices and hover-only information in consumer CSS are not covered.',
    },
    {
      id: 'theme.rendered-contrast',
      requirement:
        'Rendered enabled Button variants and Field text meet 4.5:1 in light and dark themes.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Fix rendered foreground/background combinations, not only tokens.',
      applicability: 'Standard themes, Button variant/size and Field fixture.',
      residual: 'Custom CSS, gradients and consumer content need revalidation.',
      criteria: ['1.4.3'],
    },
    {
      id: 'theme.unstyled-control-contrast',
      requirement:
        'Buttons without their own variant keep 4.5:1 rendered text contrast in light and dark color schemes, and application styles still choose their fill.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Give a button part a ui-* class or the data-ui-control marker so the dark color scheme tint applies, and keep that rule at zero specificity.',
      applicability:
        'Dialog, AlertDialog, Sheet, Drawer and Popover Trigger/Close, Tooltip.Trigger and DropdownMenu.Trigger without render, and native buttons inside their popups and Card, with the library stylesheet alone, token page colors and the dark mode guide themes.',
      residual:
        'Native buttons directly on an application page, native inputs and selects, custom page colors and browsers without light-dark() need their own styles or checks.',
      criteria: ['1.4.3'],
    },
    {
      id: 'theme.focus-visibility',
      requirement:
        'Keyboard focus retains its ring in the light and dark themes.',
      verification: 'browser',
      severity: 'error',
      remediation:
        'Retain the focus-visible outline on Button and Field controls.',
      applicability: 'Button, Field control and Dialog Close fixture.',
      residual:
        'Physical OS high contrast and complex occlusion require manual evidence.',
      criteria: ['2.4.7'],
    },
    {
      id: 'theme.forced-colors-focus',
      requirement:
        'Keyboard focus retains a solid outline at least 2px wide in emulated forced colors.',
      verification: 'browser',
      severity: 'error',
      remediation: 'Preserve the forced-colors focus-visible outline.',
      applicability: 'Button, Field control and Dialog Close fixture.',
      residual: 'Physical OS high contrast requires manual evidence.',
      criteria: ['2.4.7'],
    },
    {
      id: 'theme.interaction-platform',
      requirement:
        'Verify hover, press, focus and selection on physical touch devices, with a real keyboard, in OS high-contrast modes and with assistive-technology state announcements.',
      verification: 'manual',
      severity: 'error',
      remediation:
        'Record browser, OS, device, procedure and findings before release.',
    },
    {
      id: 'theme.platform-rendering',
      requirement:
        'Verify real browser zoom, OS high contrast and user perception on supported devices.',
      verification: 'manual',
      severity: 'error',
      remediation:
        'Check rendered colors and focus indicators in a real browser.',
    },
    {
      id: 'content.labels-headings',
      requirement:
        'Review label wording and page heading structure in context.',
      verification: 'manual',
      severity: 'warning',
      remediation:
        'Use meaningful labels and headings that reflect page structure.',
    },
  ],
} as const satisfies Record<string, readonly QualityRule[]>;

/**
 * A {@link QualityRule} together with its evaluation outcome.
 *
 * @remarks
 * `status` is `passed` only when an automated or browser check ran and did not
 * throw. It is `failed` when the check threw (the message is in `detail`) and
 * `unverified` when the rule is manual or no check was supplied.
 */
export interface QualityResult extends QualityRule {
  status: 'passed' | 'failed' | 'unverified';
  detail?: string;
}

/**
 * A check for one {@link QualityRule}: it passes by returning (or resolving)
 * and fails by throwing or rejecting.
 *
 * @remarks
 * The thrown error's message becomes `detail` on the {@link QualityResult}.
 */
export type QualityCheck = () => void | Promise<void>;

async function evaluateRule(
  rule: QualityRule,
  check: QualityCheck | undefined,
): Promise<QualityResult> {
  if (rule.verification === 'manual' || !check) {
    return { ...rule, status: 'unverified' };
  }
  try {
    await check();
    return { ...rule, status: 'passed' };
  } catch (error) {
    return {
      ...rule,
      status: 'failed',
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Missing checks never count as passes. Manual review stays unverified. */
export async function evaluateQuality(
  rules: readonly QualityRule[],
  checks: Readonly<Record<string, QualityCheck>>,
) {
  const results: QualityResult[] = [];
  const ids = new Set<string>();
  for (const rule of rules) {
    if (ids.has(rule.id)) throw new Error(`Duplicate quality rule: ${rule.id}`);
    ids.add(rule.id);
    const check = Object.hasOwn(checks, rule.id) ? checks[rule.id] : undefined;
    results.push(await evaluateRule(rule, check));
  }
  for (const id of Object.keys(checks)) {
    if (!ids.has(id)) throw new Error(`Unknown quality check: ${id}`);
  }
  return {
    results,
    automatedPassed: results.every(
      (result) =>
        result.verification === 'manual' ||
        result.severity !== 'error' ||
        result.status === 'passed',
    ),
    complete: results.every((result) => result.status === 'passed'),
  };
}

/**
 * Formats evaluation results as plain text, one entry per rule.
 *
 * @remarks
 * Each entry shows `[status] [severity] id: requirement`, the failure `detail`
 * when present, and a `Fix / review:` line with the rule's remediation.
 * Results are joined by newlines; an empty list yields an empty string.
 */
export function formatQualityReport(results: readonly QualityResult[]) {
  return results
    .map(
      (result) =>
        `[${result.status}] [${result.severity}] ${result.id}: ${result.requirement}${result.detail ? `\n${result.detail}` : ''}\nFix / review: ${result.remediation}`,
    )
    .join('\n');
}
