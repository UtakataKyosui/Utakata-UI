import type { QualityRule } from '../quality.js';

export const titledDialogQualityRules = [
  {
    id: 'titled-dialog.semantics',
    requirement:
      'An open TitledDialog exposes role="dialog" named by the required `title`, described by `description` when it is given, with the body and a close button labelled by `closeLabel`.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass a heading as `title`, the close button text as `closeLabel` and the body as children; do not pass aria naming attributes or role.',
  },
  {
    id: 'titled-dialog.dismissal',
    requirement:
      'The close button and Escape close the dialog and return focus to the trigger (or `finalFocus`); `initialFocus` and controlled `open`/`onOpenChange` are honored.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Keep the Dialog focus management and close only through Base UI dismissal or your controlled state.',
  },
  {
    id: 'titled-dialog.browser-keyboard',
    requirement:
      'In a real browser opening with the keyboard moves focus into the popup, Tab and Shift+Tab keep it inside, and Escape and the close button close the dialog and return focus to the trigger.',
    verification: 'browser',
    severity: 'error',
    remediation: 'Keep the Base UI Dialog focus trap and focus return.',
  },
  {
    id: 'titled-dialog.platform-manual',
    requirement:
      'The dialog announcement, reading order of title, description and body, real 200% browser zoom and real high-contrast modes are verified in real browsers with screen readers.',
    verification: 'manual',
    severity: 'error',
    remediation:
      'Record browser, assistive technology, theme and findings before release; leave unverified until performed.',
  },
] as const satisfies readonly QualityRule[];

export const titledDialogManifest = {
  qualityRules: titledDialogQualityRules,
  description:
    'A modal dialog built on Dialog that requires its title, body and close button text, and builds the title, description and close button itself.',
  props: {
    title: {
      type: 'string; required dialog name',
      default: undefined,
    },
    description: {
      type: 'ReactNode; optional description under the title',
      default: undefined,
    },
    children: {
      type: 'ReactNode; required dialog body',
      default: undefined,
    },
    closeLabel: {
      type: 'string; required close button text',
      default: undefined,
    },
    actions: {
      type: 'ReactNode; further actions after the close button',
      default: undefined,
    },
    trigger: {
      type: 'ReactElement; required unless open is controlled',
      default: undefined,
    },
    open: {
      type: 'boolean; controlled, together with onOpenChange',
      default: undefined,
    },
    defaultOpen: {
      type: 'boolean; uncontrolled only',
      default: false,
    },
    onOpenChange: {
      type: '(open: boolean) => void; required when open is controlled',
      default: undefined,
    },
    initialFocus: {
      type: 'Dialog.Popup initialFocus',
      default: undefined,
    },
    finalFocus: {
      type: 'Dialog.Popup finalFocus',
      default: undefined,
    },
  },
  composition:
    'TitledDialog renders a modal Dialog with the `trigger`, a Title from `title`, an optional Description from `description`, the children as the body, then the close button and `actions`. Pass the trigger as an element, usually a Button with visible text, or control the dialog with `open` and `onOpenChange`. Base UI keeps the focus trap, Escape, outside press, scroll lock and focus return; long bodies scroll inside the popup. Use ConfirmDialog to confirm an action and the Dialog parts for layouts this entry does not cover.',
  avoid: [
    'Do not pass aria-label, aria-labelledby, aria-describedby or role; use `title` and `description`.',
    'Do not write a vague title such as "Dialog" or "Info"; name what the dialog is for.',
    'Do not use it to confirm a destructive action; use ConfirmDialog.',
    'Do not put a second close button in the body; the dialog already has one.',
  ],
  example:
    '<TitledDialog trigger={<Button variant="outline">プロフィールを編集</Button>} title="プロフィールを編集" description="変更はチームのメンバーに表示されます。" closeLabel="キャンセル" actions={<Button type="submit" form="profile">保存</Button>}><form id="profile">…</form></TitledDialog>',
  accessibility:
    'The types require `title`, `closeLabel`, the body and a way to open, and reject aria naming attributes and role, so the dialog always has a name and a visible way to close. Base UI keeps the focus trap, Escape, focus return and inert background. Types cannot check wording, translation or blank strings; a blank title triggers a development warning. The meaning of arbitrary body content and of `actions` stays with the consumer.',
} as const;
