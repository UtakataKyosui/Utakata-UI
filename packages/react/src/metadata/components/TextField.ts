import type { QualityRule } from '../quality.js';

export const textFieldQualityRules = [
  {
    id: 'text-field.label',
    requirement:
      'TextField renders one native input whose accessible name is the required `label`, shown as a visible label element that points at the input, including when an `id` is passed.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass a non-empty `label` that names the field; do not rely on placeholder text, a nearby heading or a tooltip for the name.',
  },
  {
    id: 'text-field.description-error',
    requirement:
      'A `description` and a non-blank `errorMessage` are linked to the input with aria-describedby; a non-blank `errorMessage` sets aria-invalid, and an omitted or blank `errorMessage` leaves the input valid with no error text.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass help as `description` and the fix for an invalid value as `errorMessage`; do not add aria-describedby, aria-errormessage or aria-invalid yourself.',
  },
  {
    id: 'text-field.value-form',
    requirement:
      'Controlled and uncontrolled values reach onValueChange and onChange unchanged, and the value is submitted with the form under `name`.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass either `value` with a change handler or `defaultValue`, and pass `name` for form submission.',
  },
  {
    id: 'text-field.states',
    requirement:
      'required, disabled and readOnly reach the native input: a disabled field cannot be focused or edited and a read-only field keeps its value and stays focusable.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Use the TextField Props for these states instead of attributes on a wrapper element.',
  },
  {
    id: 'text-field.manual-output',
    requirement:
      'Verify the label, description and error announcements with screen readers, actual 200% browser zoom, operating system forced-color modes and whether users understand the label and error text.',
    verification: 'manual',
    severity: 'warning',
    remediation:
      'Check the rendered field in supported themes and on the target platforms, and review label and error wording with users.',
  },
] as const satisfies readonly QualityRule[];

export const textFieldManifest = {
  qualityRules: textFieldQualityRules,
  description:
    'A labeled single-line text input whose visible label is a required `label` string, built from Field and the Base UI Input.',
  props: {
    label: {
      type: 'string; required visible label and accessible name',
      default: undefined,
    },
    description: {
      type: 'ReactNode; optional help text linked with aria-describedby',
      default: undefined,
    },
    errorMessage: {
      type: 'string; a non-blank message marks the input invalid',
      default: undefined,
    },
    error: {
      type: 'string; deprecated, use errorMessage; removed in v2',
      default: undefined,
    },
    type: {
      type: 'text | email | password | search | tel | url',
      default: 'text',
    },
    size: { type: 'sm | md | lg', default: 'md' },
    value: {
      type: 'string; controlled value, not with defaultValue',
      default: undefined,
    },
    defaultValue: {
      type: 'string; uncontrolled initial value, not with value',
      default: undefined,
    },
    onValueChange: {
      type: '(value: string, eventDetails) => void',
      default: undefined,
    },
    name: { type: 'string', default: undefined },
    required: { type: 'boolean', default: false },
    disabled: { type: 'boolean', default: false },
    readOnly: { type: 'boolean', default: false },
  },
  sizes: ['sm', 'md', 'lg'],
  composition:
    'TextField renders Field.Root with a visible Field.Label, one input, an optional Field.Description and a Field.Error, and Base UI generates the IDs that connect them, so you pass no aria attributes and no children. A non-blank `errorMessage` shows the message and sets aria-invalid; without it, Field validation such as `required` still shows the browser message after submit. `ref` targets the input, while className, style and Lism Props style the field container. Use TextareaField for multi-line text, and Field with Input or another control when the label, help or control need custom markup.',
  avoid: [
    'Do not pass aria-label, aria-labelledby, aria-describedby, aria-errormessage or aria-invalid; use `label`, `description` and `errorMessage`.',
    'Do not use placeholder text instead of `label`, and do not hide the label.',
    'Do not pass both `value` and `defaultValue`.',
    'Do not show an error only with color; write how to fix the value in `errorMessage`.',
    'Do not use it for multi-line text, numbers, dates or choices; use TextareaField for multi-line text and compose Field with the matching control otherwise.',
  ],
  example:
    '<TextField label="メールアドレス" type="email" name="email" autoComplete="email" required description="領収書の送付にのみ使います。" />',
  accessibility:
    'The type requires `label` and rejects competing name, description and invalid-state attributes, so the field cannot lose its label or its links to help and error text. Types cannot check that strings are meaningful or non-blank at runtime: development diagnostics warn about a blank label, and a blank `errorMessage` counts as no error. State that a field is required in the label or description text, set autoComplete for personal data and write errors that explain the fix; wording, translation, zoom and screen reader output remain consumer and manual checks.',
} as const;
