import type { QualityRule } from '../quality.js';

export const linkButtonQualityRules = [
  {
    id: 'link-button.link-semantics',
    requirement:
      'LinkButton renders a native link with its required href in every variant and size, and its visible text is the accessible name.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass href and visible link text that describes the destination; use Button for actions that do not navigate.',
  },
  {
    id: 'link-button.no-button-semantics',
    requirement:
      'LinkButton never exposes button semantics: it has no button role, type, disabled or aria-disabled attribute, stays a normal Tab stop, forwards its ref and still runs onClick.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Do not add role, type, disabled, aria-disabled or tabIndex; render text or a disabled Button when there is no destination.',
  },
  {
    id: 'link-button.new-window',
    requirement:
      'With target="_blank" the rel attribute always contains noopener and keeps the tokens the consumer passed.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Keep the rendered element an anchor that receives the rel Prop, and state in the link text that it opens a new tab.',
  },
  {
    id: 'link-button.target-size',
    requirement:
      'Every variant and size has a hit target at least 24 by 24 CSS pixels in the built-in light and dark themes.',
    verification: 'browser',
    severity: 'error',
    remediation: 'Keep the Button sizes and do not overlap the link.',
  },
  {
    id: 'link-button.focus-visible',
    requirement:
      'Every variant and size shows a focus ring on Tab focus in the built-in light and dark themes.',
    verification: 'browser',
    severity: 'error',
    remediation: 'Preserve the shared Button focus-visible ring.',
  },
  {
    id: 'link-button.forced-colors-focus',
    requirement:
      'Every variant and size shows a solid focus outline of at least 2 CSS pixels in forced-colors emulation.',
    verification: 'browser',
    severity: 'error',
    remediation: 'Preserve the shared Button outline in forced colors.',
  },
  {
    id: 'link-button.manual-rendering',
    requirement:
      'Verify text and boundary contrast, that people recognize the control as a link to another location, the new-window wording, actual 200% browser zoom and appearance in operating system forced-color modes.',
    verification: 'manual',
    severity: 'warning',
    remediation:
      'Check the rendered link in supported themes and on the target platforms at actual browser zoom, and with screen readers that announce it as a link.',
  },
] as const satisfies readonly QualityRule[];

export const linkButtonManifest = {
  qualityRules: linkButtonQualityRules,
  description:
    'A navigation link that looks like a Button: a native anchor with a required `href`, sharing Button variants and sizes.',
  props: {
    href: {
      type: 'string; required destination',
      default: undefined,
    },
    children: {
      type: 'ReactNode; required visible link text',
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
    target: {
      type: 'string; `_blank` adds noopener to rel',
      default: undefined,
    },
    render: {
      type: 'ReactElement | function; must render an anchor',
      default: undefined,
    },
  },
  variants: ['solid', 'secondary', 'outline', 'ghost', 'destructive', 'link'],
  sizes: ['sm', 'md', 'lg'],
  composition:
    'LinkButton renders one native anchor with Button classes. Use it when the control goes to another page or location, and use Button for actions on the current page. Its children are the visible text and the accessible name. If you add aria-label or aria-labelledby, start it with the visible text; development builds warn when the name does not contain it (WCAG 2.5.3). Button-only Props (type, disabled, aria-disabled, form attributes, name, value and role) are rejected by type, so a link cannot pretend to be a button. onClick stays available, for example for analytics. With target="_blank" the component adds noopener to rel and keeps your other rel tokens. Pass `render` to use a router link; the element you supply must still render an anchor that receives href and the other Props.',
  avoid: [
    'Do not use it for an action that does not navigate; use Button.',
    'Do not try to disable it; render text or a disabled Button when there is no destination.',
    'Do not use vague text such as "Click here" or "More"; describe the destination.',
    'Do not open a new tab without saying so in the link text.',
  ],
  example: '<LinkButton href="/signup">アカウントを作成</LinkButton>',
  accessibility:
    'The type requires href and visible children and rejects button-only Props, so the control is always announced and operated as a link: Enter follows it, and the browser link menu and new-tab behavior keep working. Types cannot check that the text describes the destination or that a new tab is announced: development diagnostics warn when no name source is found, but wording, translation, contrast and zoom remain consumer and manual checks.',
} as const;
