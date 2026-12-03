import type { QualityRule } from '../quality.js';

export const iconButtonQualityRules = [
  {
    id: 'icon-button.name',
    requirement:
      'IconButton exposes its required `label` as the accessible name of a native button, in every variant and size.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass a non-empty `label` that describes the action; do not rely on the icon, a tooltip or the title attribute for the name.',
  },
  {
    id: 'icon-button.decorative-icon',
    requirement:
      'The `icon` is hidden from assistive technology and never contributes to or replaces the name, and the button does not accept children.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass only a graphic as `icon`; put words in `label`, or use Button with visible text.',
  },
  {
    id: 'icon-button.behavior',
    requirement:
      'IconButton keeps Base UI button behavior: click, disabled, type and ref forwarding, and it stays a normal Tab stop.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Keep the Base UI button as the rendered element and do not add tabIndex or key handlers.',
  },
  {
    id: 'icon-button.rendering',
    requirement:
      'In a real browser the target size, focus ring, forced-colors outline and 200% zoom of every variant and size are checked in each supported theme, including the icon contrast against its background.',
    verification: 'manual',
    severity: 'warning',
    remediation:
      'Inspect the rendered IconButton in a real browser, theme and zoom; leave unverified until performed.',
  },
] as const satisfies readonly QualityRule[];

export const iconButtonManifest = {
  qualityRules: iconButtonQualityRules,
  description:
    'An icon-only action whose accessible name is a required `label` string, built on the same Base UI button as Button.',
  props: {
    icon: {
      type: 'ReactNode; required decorative graphic',
      default: undefined,
    },
    label: {
      type: 'string; required accessible name',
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
    'IconButton renders one square native button. `label` becomes aria-label and `icon` is wrapped in an aria-hidden element, so you pass no aria attributes and no children. It shares Button variants, sizes and CSS. Use Button with visible text when the action can show a word, and Button iconOnly when the name must come from an existing element through aria-labelledby. A Tooltip may repeat the label for sighted users but is not the name. A custom `render` element is accepted, but the element you supply must remain a button or link that keeps the name.',
  avoid: [
    'Do not pass children, aria-label or aria-labelledby; use `label`.',
    'Do not use the icon alone, a tooltip or title as the name.',
    'Do not use a vague label such as "Button" or "Icon"; describe the action ("Save draft").',
    'Do not use it for navigation; render a link with an href instead.',
  ],
  example:
    '<IconButton icon={<SaveIcon />} label="下書きを保存" variant="outline" onClick={saveDraft} />',
  accessibility:
    'The type requires `label` and rejects children and aria-label/aria-labelledby, so the name cannot be omitted or come from the icon. The icon wrapper is aria-hidden. Types cannot check that the string is meaningful or non-blank at runtime: development diagnostics warn about a blank label, but label quality, translation, contrast and zoom remain consumer and manual checks.',
} as const;
