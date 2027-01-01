import type { QualityRule } from '../quality.js';

export const confirmDialogQualityRules = [
  {
    id: 'confirm-dialog.semantics',
    requirement:
      'An open ConfirmDialog exposes role="alertdialog" named by the required `title` and described by the required `description`, with Cancel and the confirming button labelled by `cancelLabel` and `confirmLabel`.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Pass a question as `title`, the consequence as `description` and both action labels; do not pass children or aria naming attributes.',
  },
  {
    id: 'confirm-dialog.cancel-never-confirms',
    requirement:
      'Opening moves focus to Cancel. Opening, Cancel and Escape never call `onConfirm`; Cancel and Escape close the dialog and return focus to the trigger.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Keep Cancel as the initial focus and run the action only from the confirming button.',
  },
  {
    id: 'confirm-dialog.async-confirmation',
    requirement:
      'While the Promise returned by `onConfirm` is pending, repeated activation does not call it again, the confirming button stays focused with aria-disabled, and Cancel and Escape do not close the dialog. A resolved Promise closes the dialog and returns focus to the trigger; a rejected Promise or a throw keeps it open and shows `confirmErrorMessage` in a role="alert" element, and confirming again retries.',
    verification: 'automated',
    severity: 'error',
    remediation:
      'Return the Promise of the confirmed work from `onConfirm` and pass an `confirmErrorMessage` that explains the failure.',
  },
  {
    id: 'confirm-dialog.initial-focus-containment',
    requirement:
      'In a real browser opening with the keyboard moves focus to Cancel, and Tab and Shift+Tab keep focus inside the popup.',
    verification: 'browser',
    severity: 'error',
    remediation:
      'Keep the AlertDialog focus management and the Cancel initial focus.',
  },
  {
    id: 'confirm-dialog.dismissal-focus-return',
    requirement:
      'In a real browser Cancel and Escape close the dialog without confirming, outside presses do not close it, and after a failed then successful confirmation the dialog closes and focus returns to the trigger.',
    verification: 'browser',
    severity: 'error',
    remediation:
      'Keep AlertDialog dismissal and close only from Cancel, Escape or a resolved confirmation.',
  },
  {
    id: 'confirm-dialog.platform-manual',
    requirement:
      'The alert dialog and error announcements, real 200% browser zoom and real high-contrast modes are verified in real browsers with screen readers.',
    verification: 'manual',
    severity: 'error',
    remediation:
      'Record browser, assistive technology, theme and findings before release; leave unverified until performed.',
  },
] as const satisfies readonly QualityRule[];

export const confirmDialogManifest = {
  qualityRules: confirmDialogQualityRules,
  description:
    'A confirmation dialog built on AlertDialog that requires its title, consequence, action labels and confirming handler.',
  props: {
    title: {
      type: 'string; required dialog name',
      default: undefined,
    },
    description: {
      type: 'string; required consequence of confirming',
      default: undefined,
    },
    confirmLabel: {
      type: 'string; required confirming button text',
      default: undefined,
    },
    cancelLabel: {
      type: 'string; required cancel button text',
      default: undefined,
    },
    pendingLabel: {
      type: 'string; confirming button text while onConfirm is pending',
      default: undefined,
    },
    onConfirm: {
      type: '() => void | Promise<unknown>; required',
      default: undefined,
    },
    confirmErrorMessage: {
      type: 'string | ((error: unknown) => string); required failure message',
      default: undefined,
    },
    errorMessage: {
      type: 'string | ((error: unknown) => string); deprecated, use confirmErrorMessage; removed in v2',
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
    variant: {
      type: 'solid | destructive',
      default: 'solid',
    },
  },
  composition:
    'ConfirmDialog renders an AlertDialog with the `trigger`, a Title from `title`, a Description from `description`, an alert area for `confirmErrorMessage`, then Cancel and the confirming button. Pass the trigger as an element, usually a Button with visible text, or control the dialog with `open` and `onOpenChange`. Return a Promise from `onConfirm` for asynchronous work: the dialog closes only when it resolves and stays open with the error message when it rejects. Use the AlertDialog parts for layouts this entry does not cover.',
  avoid: [
    'Do not pass children, aria-label, aria-labelledby or aria-describedby; use `title` and `description`.',
    'Do not write a vague title or description such as "Are you sure?"; name the action and its consequence.',
    'Do not close the dialog yourself from `onConfirm`; return the Promise and let ConfirmDialog close it when it resolves.',
    'Do not use the destructive variant for actions that are not dangerous.',
  ],
  example:
    '<ConfirmDialog trigger={<Button variant="outline">report.pdf を削除</Button>} title="report.pdf を削除しますか？" description="ファイルは完全に削除され、元に戻せません。" cancelLabel="キャンセル" confirmLabel="削除する" pendingLabel="削除中…" confirmErrorMessage="削除できませんでした。もう一度お試しください。" variant="destructive" onConfirm={() => deleteFile()} />',
  accessibility:
    'The types require `title`, `description`, `confirmLabel`, `cancelLabel`, `onConfirm` and `confirmErrorMessage`, and reject children and aria naming attributes, so the dialog always has a name, a description and labelled actions. Focus starts on Cancel, opening, Cancel and Escape never confirm, and outside presses do not close it. A pending confirmation keeps focus on the aria-disabled confirming button and blocks a second call; a failure is shown in a role="alert" element. Types cannot check wording, translation or blank strings; a blank title triggers a development warning. When confirming removes the trigger, the consumer decides where focus goes.',
} as const;
