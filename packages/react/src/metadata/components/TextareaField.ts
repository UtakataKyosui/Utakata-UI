import type { QualityRule } from '../quality.js';

export const textareaFieldQualityRules = [
  {
    id: 'textarea-field.label',
    requirement:
      'TextareaField renders one native textarea whose accessible name is the required `label`, shown as a visible label element that points at the textarea, including when an `id` is passed.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass a non-empty `label` that names the field; do not rely on placeholder text, a nearby heading or a tooltip for the name.',
  },
  {
    id: 'textarea-field.description-error',
    requirement:
      'A `description` and a non-blank `errorMessage` are linked to the textarea with aria-describedby; a non-blank `errorMessage` sets aria-invalid, and an omitted or blank `errorMessage` leaves the textarea valid with no error text.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass help as `description` and the fix for an invalid value as `errorMessage`; do not add aria-describedby, aria-errormessage or aria-invalid yourself.',
  },
  {
    id: 'textarea-field.value-form',
    requirement:
      'Controlled and uncontrolled values, including line breaks, reach onValueChange and onChange unchanged, maxLength and rows reach the native textarea, and the value is submitted with the form under `name`.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass either `value` with a change handler or `defaultValue`, pass `name` for form submission and state any `maxLength` limit in visible text.',
  },
  {
    id: 'textarea-field.states',
    requirement:
      'required, disabled and readOnly reach the native textarea: a disabled field cannot be focused or edited and a read-only field keeps its value and stays focusable.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Use the TextareaField Props for these states instead of attributes on a wrapper element.',
  },
  {
    id: 'textarea-field.manual-output',
    requirement:
      'Verify the label, description and error announcements with screen readers, actual 200% browser zoom, operating system forced-color modes and whether users understand the label and error text.',
    verification: 'manual',
    severity: 'warning',
    remediation:
      'Check the rendered field in supported themes and on the target platforms, and review label and error wording with users.',
  },
] as const satisfies readonly QualityRule[];

export const textareaFieldManifest = {
  qualityRules: textareaFieldQualityRules,
  description:
    'A labeled multi-line text input whose visible label is a required `label` string, built from Field and a native textarea.',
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
      type: 'string; a non-blank message marks the textarea invalid',
      default: undefined,
    },
    error: {
      type: 'string; deprecated, use errorMessage; removed in v2',
      default: undefined,
    },
    rows: { type: 'number; visible text lines', default: 3 },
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
    maxLength: {
      type: 'number; state the limit in visible text',
      default: undefined,
    },
    name: { type: 'string', default: undefined },
    required: { type: 'boolean', default: false },
    disabled: { type: 'boolean', default: false },
    readOnly: { type: 'boolean', default: false },
  },
  sizes: ['sm', 'md', 'lg'],
  composition:
    'TextareaField renders Field.Root with a visible Field.Label, one textarea, an optional Field.Description and a Field.Error, and Base UI generates the IDs that connect them, so you pass no aria attributes and no children. A non-blank `errorMessage` shows the message and sets aria-invalid; without it, Field validation such as `required` still shows the browser message after submit. Line breaks stay in the value. `ref` targets the textarea, while className, style and Lism Props style the field container. Use TextField for single-line text, and Field with Textarea when the label, help or control need custom markup.',
  avoid: [
    'Do not pass aria-label, aria-labelledby, aria-describedby, aria-errormessage or aria-invalid; use `label`, `description` and `errorMessage`.',
    'Do not use placeholder text instead of `label`, and do not hide the label.',
    'Do not pass both `value` and `defaultValue`.',
    'Do not show an error only with color; write how to fix the value in `errorMessage`.',
    'Do not rely on maxLength alone; state the limit in `description` or `label`.',
    'Do not use it for single-line text; use TextField.',
  ],
  example:
    '<TextareaField label="お問い合わせ内容" name="message" rows={5} maxLength={500} required description="500 文字以内で入力してください。" />',
  accessibility:
    'The type requires `label` and rejects competing name, description and invalid-state attributes, so the field cannot lose its label or its links to help and error text. Types cannot check that strings are meaningful or non-blank at runtime: development diagnostics warn about a blank label, and a blank `errorMessage` counts as no error. State that a field is required and any length limit in the label or description text, and write errors that explain the fix; wording, translation, zoom and screen reader output remain consumer and manual checks.',
} as const;
