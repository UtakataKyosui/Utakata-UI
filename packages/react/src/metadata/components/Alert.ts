import type { QualityRule } from '../quality.js';

export const alertQualityRules = [
  {
    id: 'alert.role',
    requirement:
      'Alert.Root adds no live-region role by default, keeps a consumer-specified role="alert" or role="status", and variant never changes role or focus.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Leave role unset for static messages; set role="alert" only for urgent dynamic messages and role="status" for non-urgent updates.',
  },
  {
    id: 'alert.feedback',
    requirement:
      'Alert.Feedback keeps the same atomic live region mounted when the message changes or clears. It shows non-empty messages immediately and leaves focus where it is.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Mount Alert.Feedback before a submission and update message in place. Use its default status role for ordinary failures and alert for urgent updates.',
  },
  {
    id: 'alert.text-meaning',
    requirement:
      'Each variant conveys its meaning in Title or Description text; icons are decorative and hidden.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Write the outcome, such as an error, in Alert.Title and add aria-hidden="true" to decorative icons.',
  },
  {
    id: 'alert.visual-theme',
    requirement:
      'In a real browser both variants keep at least 4.5:1 text contrast against the alert background in every supported theme and in forced colors, long content wraps without clipping or overflow at 320 CSS px and 200% text size, and the alert keeps a visible border in forced colors.',
    verification: 'browser',
    severity: 'error',
    remediation:
      'Keep overflow-wrap on Alert.Root; check --ui-alert-background and --ui-alert-border overrides and the destructive color against the surface.',
  },
  {
    id: 'alert.announcement',
    requirement:
      'Dynamic role="alert" messages are announced once by screen readers, role="status" messages politely, and static alerts are read in document order.',
    verification: 'manual',
    severity: 'warning',
    remediation:
      'Record screen reader, browser and observed announcement; leave unverified until performed.',
  },
] as const satisfies readonly QualityRule[];

export const alertManifest = {
  qualityRules: alertQualityRules,
  description:
    'An in-page message with a title, description and optional decorative icon.',
  parts: ['Root', 'Title', 'Description', 'Feedback'],
  partProps: {
    Root: 'native div props + variant; role limited to "alert" | "status"',
    Title: 'native div props',
    Description: 'native div props',
    Feedback: 'message (string | null), variant, role, id, className and style',
  },
  props: {
    variant: { type: 'default | destructive', default: 'default' },
    role: { type: '"alert" | "status" (optional)', default: 'none' },
  },
  defaults: { variant: 'default' },
  variants: ['default', 'destructive'],
  composition:
    'Alert.Root contains an optional leading svg icon with aria-hidden="true", Alert.Title and Alert.Description; both text parts are optional. Alert.Title is a div so it fits any heading outline; place a Heading inside it when the message needs a heading. Alert.Feedback is standalone. Mount it before an action and update its message as soon as the result is known. It has no dismissal or auto-hide. Keep field validation errors associated with their controls using Field.Error.',
  avoid: [
    'Do not add role="alert" to static content present on page load.',
    'Do not signal an error with the destructive color or icon alone; state it in the Title.',
  ],
  example: '<Alert.Feedback variant="destructive" message={saveError} />',
  accessibility:
    'Alert.Root has no role by default. Alert.Feedback keeps an atomic live region mounted with role="status" by default. Set role="alert" only for urgent updates. Variant only changes appearance; focus is never moved.',
} as const;

/** Visual styles accepted by Alert's `variant` prop; derived from the manifest. */
export type AlertVariant = (typeof alertManifest.variants)[number];
