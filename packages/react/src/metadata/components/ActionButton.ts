import type { QualityRule } from '../quality.js';

export const actionButtonQualityRules = [
  {
    id: 'action-button.name',
    requirement:
      'ActionButton renders its required `label` as visible text and exposes it as the accessible name of a native button, in every variant and size.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass a non-empty `label` that describes the action; do not rely on an icon or a tooltip for the name.',
  },
  {
    id: 'action-button.decorative-icons',
    requirement:
      '`startIcon` and `endIcon` are hidden from assistive technology and never add to or replace the name, and the button accepts no children, aria-label or aria-labelledby.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass only graphics as `startIcon`/`endIcon` and put the words in `label`.',
  },
  {
    id: 'action-button.behavior',
    requirement:
      'ActionButton keeps Base UI button behavior: click, disabled, focusableWhenDisabled, type and ref forwarding, and it stays a normal Tab stop.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Keep the Base UI button as the rendered element and do not add tabIndex or key handlers.',
  },
  {
    id: 'action-button.browser-keyboard',
    requirement:
      'In a real browser Tab reaches an enabled ActionButton and skips a disabled one, and Enter and Space each activate it once.',
    verification: 'browser',
    severity: 'error',
    remediation:
      'Keep the native button element and do not add tabIndex or key handlers.',
  },
  {
    id: 'action-button.manual-rendering',
    requirement:
      'Verify text and icon contrast, that long or translated labels wrap without clipping, actual 200% browser zoom and appearance in operating system forced-color modes.',
    verification: 'manual',
    severity: 'warning',
    remediation:
      'Check the rendered button in supported themes and on the target platforms at actual browser zoom, with the labels your app ships.',
  },
] as const satisfies readonly QualityRule[];

export const actionButtonManifest = {
  qualityRules: actionButtonQualityRules,
  description:
    'An action whose visible text is a required `label` string, with optional decorative icons before and after it, built on the same Base UI button as Button.',
  props: {
    label: {
      type: 'string; required visible text and accessible name',
      default: undefined,
    },
    startIcon: {
      type: 'ReactNode; decorative, hidden from assistive technology',
      default: undefined,
    },
    endIcon: {
      type: 'ReactNode; decorative, hidden from assistive technology',
      default: undefined,
    },
    variant: {
      type: 'solid | secondary | outline | ghost | destructive | link',
      default: 'solid',
    },
    size: {
      type: 'sm | md | lg',
      default: 'md',
    },
    disabled: {
      type: 'boolean',
      default: false,
    },
  },
  variants: ['solid', 'secondary', 'outline', 'ghost', 'destructive', 'link'],
  sizes: ['sm', 'md', 'lg'],
  composition:
    'ActionButton renders one native button with Button classes. `label` is rendered as text, so it is both the visible text and the accessible name; `startIcon` and `endIcon` are wrapped in aria-hidden elements. You pass no children and no aria-label or aria-labelledby. aria-describedby stays available, for example to explain why the button is disabled. Use IconButton when there is no room for text, LinkButton when activating it goes to another page, and Button when the content is richer than one string.',
  avoid: [
    'Do not pass children, aria-label or aria-labelledby; use `label`.',
    'Do not put words inside `startIcon` or `endIcon`; they are hidden from assistive technology.',
    'Do not use a vague label such as "OK" or "Click"; describe the action ("Save draft").',
    'Do not use it for navigation; use LinkButton.',
  ],
  example:
    '<ActionButton label="下書きを保存" startIcon={<SaveIcon />} variant="outline" onClick={saveDraft} />',
  accessibility:
    'The type requires `label` and rejects children and aria-label/aria-labelledby, so the visible text cannot be left out and an icon cannot become the name. Both icon wrappers are aria-hidden. Types cannot check that the string is meaningful, translated or non-blank at runtime: development diagnostics warn about a blank label, but wording, contrast and zoom remain consumer and manual checks.',
} as const;
