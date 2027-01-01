import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { verifyBundledCli } from './verify-bundled-cli.mjs';
import { verifyV2Sizing } from './verify-v2-sizing.mjs';

const archive = resolve(process.argv[2]);
const directory = mkdtempSync(join(tmpdir(), 'utakata-consumer-'));
const run = (command, args) =>
  execFileSync(command, args, { cwd: directory, stdio: 'inherit' });

// Each negative fixture must fail for the intended reason, not by accident:
// compiler diagnostics are matched to a code and message on the expected line.
const expectedDiagnostics = [
  {
    name: 'IconButton without label',
    line: 3,
    code: 'TS2322',
    message: /Property 'label' is missing/,
  },
  {
    name: 'IconButton without icon',
    line: 4,
    code: 'TS2322',
    message: /Property 'icon' is missing/,
  },
  {
    name: 'IconButton children',
    line: 5,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'IconButton aria-label',
    line: 6,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'IconButton aria-labelledby',
    line: 7,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'IconButton spread without label',
    line: 9,
    code: 'TS2741',
    message: /Property 'label' is missing/,
  },
  {
    name: 'TextField without label',
    line: 10,
    code: 'TS2322',
    message: /Property 'label' is missing/,
  },
  {
    name: 'TextField aria-label',
    line: 11,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField aria-labelledby',
    line: 12,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField aria-describedby',
    line: 13,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField aria-invalid',
    line: 14,
    code: 'TS2322',
    message: /Type 'true' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField children',
    line: 15,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField render',
    line: 16,
    code: 'TS2322',
    message: /is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField non-text type',
    line: 17,
    code: 'TS2322',
    message:
      /Type '"number"' is not assignable to type 'TextFieldType \| undefined'/,
  },
  {
    name: 'TextField value with defaultValue',
    line: 18,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField spread without label',
    line: 20,
    code: 'TS2322',
    message: /Property 'label' is missing/,
  },
  {
    name: 'TextField spread with value and defaultValue',
    line: 22,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextField wrapper aria-describedby',
    line: 24,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ConfirmDialog without title',
    line: 27,
    code: 'TS2322',
    message: /Property 'title' is missing/,
  },
  {
    name: 'ConfirmDialog without description',
    line: 28,
    code: 'TS2322',
    message: /Property 'description' is missing/,
  },
  {
    name: 'ConfirmDialog without confirmLabel',
    line: 29,
    code: 'TS2322',
    message: /Property 'confirmLabel' is missing/,
  },
  {
    name: 'ConfirmDialog without onConfirm',
    line: 30,
    code: 'TS2322',
    message: /Property 'onConfirm' is missing/,
  },
  {
    name: 'ConfirmDialog without trigger or controlled open',
    line: 31,
    code: 'TS2322',
    message: /Property 'trigger' is missing/,
  },
  {
    name: 'ConfirmDialog children',
    line: 32,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ConfirmDialog aria-label',
    line: 33,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ConfirmDialog aria-labelledby',
    line: 34,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ConfirmDialog spread without title',
    line: 36,
    code: 'TS2322',
    message: /Property 'title' is missing/,
  },
  {
    name: 'LinkButton without href',
    line: 37,
    code: 'TS2322',
    message: /Property 'href' is missing/,
  },
  {
    name: 'LinkButton without children',
    line: 38,
    code: 'TS2322',
    message: /Property 'children' is missing/,
  },
  ...[
    ['type', 39],
    ['disabled', 40],
    ['aria-disabled', 41],
    ['formAction', 42],
    ['name', 43],
    ['value', 44],
    ['role', 45],
  ].map(([prop, line]) => ({
    name: `LinkButton ${prop}`,
    line,
    code: 'TS2322',
    message: /is not assignable to type '(?:undefined|never)'/,
  })),
  {
    name: 'LinkButton spread with button Props',
    line: 47,
    code: 'TS2322',
    message: /is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'LinkButton spread without href',
    line: 49,
    code: 'TS2741',
    message: /Property 'href' is missing/,
  },
  {
    name: 'LinkButton wrapper disabled',
    line: 51,
    code: 'TS2322',
    message: /is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField without label',
    line: 52,
    code: 'TS2322',
    message: /Property 'label' is missing/,
  },
  {
    name: 'TextareaField aria-label',
    line: 53,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField aria-labelledby',
    line: 54,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField aria-describedby',
    line: 55,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField aria-invalid',
    line: 56,
    code: 'TS2322',
    message: /Type 'true' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField children',
    line: 57,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField render',
    line: 58,
    code: 'TS2322',
    message: /is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField value with defaultValue',
    line: 59,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField spread without label',
    line: 61,
    code: 'TS2322',
    message: /Property 'label' is missing/,
  },
  {
    name: 'TextareaField spread with value and defaultValue',
    line: 63,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TextareaField wrapper aria-describedby',
    line: 65,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'IconButton wrapper aria-label',
    line: 67,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ConfirmDialog without cancelLabel',
    line: 68,
    code: 'TS2322',
    message: /Property 'cancelLabel' is missing/,
  },
  {
    name: 'ConfirmDialog without confirmErrorMessage',
    line: 69,
    code: 'TS2322',
    message: /Property 'confirmErrorMessage' is missing/,
  },
  {
    name: 'ConfirmDialog open without onOpenChange',
    line: 70,
    code: 'TS2322',
    message:
      /onOpenChange|Type 'true' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ConfirmDialog aria-describedby',
    line: 71,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ActionButton without label',
    line: 72,
    code: 'TS2322',
    message: /Property 'label' is missing/,
  },
  {
    name: 'ActionButton non-string label',
    line: 73,
    code: 'TS2322',
    message: /is not assignable to type 'string'/,
  },
  {
    name: 'ActionButton children',
    line: 74,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ActionButton aria-label',
    line: 75,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ActionButton aria-labelledby',
    line: 76,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ActionButton isIconOnly',
    line: 77,
    code: 'TS2322',
    message: /Type 'true' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'ActionButton spread without label',
    line: 79,
    code: 'TS2741',
    message: /Property 'label' is missing/,
  },
  {
    name: 'ActionButton wrapper aria-label',
    line: 81,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TitledDialog without title',
    line: 83,
    code: 'TS2322',
    message: /Property 'title' is missing/,
  },
  {
    name: 'TitledDialog non-string title',
    line: 84,
    code: 'TS2322',
    message: /is not assignable to type 'string'/,
  },
  {
    name: 'TitledDialog without closeLabel',
    line: 85,
    code: 'TS2322',
    message: /Property 'closeLabel' is missing/,
  },
  {
    name: 'TitledDialog without children',
    line: 86,
    code: 'TS2322',
    message: /Property 'children' is missing/,
  },
  {
    name: 'TitledDialog without trigger or controlled open',
    line: 87,
    code: 'TS2322',
    message: /Property 'trigger' is missing/,
  },
  {
    name: 'TitledDialog open without onOpenChange',
    line: 88,
    code: 'TS2322',
    message:
      /onOpenChange|Type 'true' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TitledDialog aria-label',
    line: 89,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TitledDialog aria-describedby',
    line: 90,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TitledDialog role',
    line: 91,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
  {
    name: 'TitledDialog spread without title',
    line: 93,
    code: 'TS2322',
    message: /Property 'title' is missing/,
  },
  {
    name: 'TitledDialog wrapper aria-label',
    line: 95,
    code: 'TS2322',
    message: /Type 'string' is not assignable to type '(?:undefined|never)'/,
  },
];
const negativeSource = `import { ActionButton, ConfirmDialog, IconButton, LinkButton, TextareaField, TextField, TitledDialog, type ActionButtonProps, type ConfirmDialogProps, type IconButtonProps, type LinkButtonProps, type TextareaFieldProps, type TextFieldProps, type TitledDialogProps } from '@utakata-ui/react';
const icon = <svg />;
export const noLabel: IconButtonProps = { icon };
export const noIcon: IconButtonProps = { label: 'Save' };
export const children: IconButtonProps = { icon, label: 'Save', children: 'x' };
export const ariaLabel: IconButtonProps = { icon, label: 'Save', 'aria-label': 'x' };
export const labelledBy: IconButtonProps = { icon, label: 'Save', 'aria-labelledby': 'x' };
const spreadProps = { icon };
export const spread = <IconButton {...spreadProps} />;
export const fieldNoLabel: TextFieldProps = { name: 'email' };
export const fieldAriaLabel: TextFieldProps = { label: 'Email', 'aria-label': 'x' };
export const fieldLabelledBy: TextFieldProps = { label: 'Email', 'aria-labelledby': 'x' };
export const fieldDescribedBy: TextFieldProps = { label: 'Email', 'aria-describedby': 'x' };
export const fieldInvalid: TextFieldProps = { label: 'Email', 'aria-invalid': true };
export const fieldChildren: TextFieldProps = { label: 'Email', children: 'x' };
export const fieldRender: TextFieldProps = { label: 'Email', render: <textarea /> };
export const fieldNumber: TextFieldProps = { label: 'Age', type: 'number' };
export const fieldBoth: TextFieldProps = { label: 'Name', value: 'a', defaultValue: 'b' };
const fieldSpreadProps = { name: 'email' };
export const fieldSpread = <TextField {...fieldSpreadProps} />;
const fieldBothProps = { label: 'Name', value: 'a', defaultValue: 'b' };
export const fieldBothSpread = <TextField {...fieldBothProps} />;
function FieldWrapper(props: TextFieldProps) { return <TextField {...props} />; }
export const fieldWrapped = <FieldWrapper label="Email" aria-describedby="x" />;
const trigger = <button type="button">Delete file</button>;
const text = { title: 'Delete file?', description: 'This cannot be undone.', confirmLabel: 'Delete', cancelLabel: 'Cancel', confirmErrorMessage: 'Failed.', onConfirm: () => {} };
export const confirmNoTitle: ConfirmDialogProps = { trigger, description: 'd', confirmLabel: 'c', cancelLabel: 'x', confirmErrorMessage: 'e', onConfirm: () => {} };
export const confirmNoDescription: ConfirmDialogProps = { trigger, title: 't', confirmLabel: 'c', cancelLabel: 'x', confirmErrorMessage: 'e', onConfirm: () => {} };
export const confirmNoConfirmLabel: ConfirmDialogProps = { trigger, title: 't', description: 'd', cancelLabel: 'x', confirmErrorMessage: 'e', onConfirm: () => {} };
export const confirmNoOnConfirm: ConfirmDialogProps = { trigger, title: 't', description: 'd', confirmLabel: 'c', cancelLabel: 'x', confirmErrorMessage: 'e' };
export const confirmNoTrigger: ConfirmDialogProps = { ...text };
export const confirmChildren: ConfirmDialogProps = { ...text, trigger, children: 'x' };
export const confirmAriaLabel: ConfirmDialogProps = { ...text, trigger, 'aria-label': 'x' };
export const confirmLabelledBy: ConfirmDialogProps = { ...text, trigger, 'aria-labelledby': 'x' };
const confirmSpreadProps = { trigger, description: 'd', confirmLabel: 'c', cancelLabel: 'x', confirmErrorMessage: 'e', onConfirm: () => {} };
export const confirmSpread = <ConfirmDialog {...confirmSpreadProps} />;
export const linkNoHref: LinkButtonProps = { children: 'Docs' };
export const linkNoChildren: LinkButtonProps = { href: '/docs' };
export const linkType: LinkButtonProps = { href: '/', children: 'Home', type: 'submit' };
export const linkDisabled: LinkButtonProps = { href: '/', children: 'Home', disabled: true };
export const linkAriaDisabled: LinkButtonProps = { href: '/', children: 'Home', 'aria-disabled': true };
export const linkFormAction: LinkButtonProps = { href: '/', children: 'Home', formAction: '/save' };
export const linkName: LinkButtonProps = { href: '/', children: 'Home', name: 'go' };
export const linkValue: LinkButtonProps = { href: '/', children: 'Home', value: 'go' };
export const linkRole: LinkButtonProps = { href: '/', children: 'Home', role: 'button' };
const linkButtonProps = { type: 'button' as const, disabled: true };
export const linkSpreadButton = <LinkButton href="/" {...linkButtonProps}>Home</LinkButton>;
const linkNoHrefProps = { children: 'Home' };
export const linkSpreadNoHref = <LinkButton {...linkNoHrefProps} />;
function LinkWrapper(props: LinkButtonProps) { return <LinkButton {...props} />; }
export const linkWrapped = <LinkWrapper href="/" disabled>Home</LinkWrapper>;
export const areaNoLabel: TextareaFieldProps = { name: 'message' };
export const areaAriaLabel: TextareaFieldProps = { label: 'Message', 'aria-label': 'x' };
export const areaLabelledBy: TextareaFieldProps = { label: 'Message', 'aria-labelledby': 'x' };
export const areaDescribedBy: TextareaFieldProps = { label: 'Message', 'aria-describedby': 'x' };
export const areaInvalid: TextareaFieldProps = { label: 'Message', 'aria-invalid': true };
export const areaChildren: TextareaFieldProps = { label: 'Message', children: 'x' };
export const areaRender: TextareaFieldProps = { label: 'Message', render: <input /> };
export const areaBoth: TextareaFieldProps = { label: 'Note', value: 'a', defaultValue: 'b' };
const areaSpreadProps = { name: 'message' };
export const areaSpread = <TextareaField {...areaSpreadProps} />;
const areaBothProps = { label: 'Note', value: 'a', defaultValue: 'b' };
export const areaBothSpread = <TextareaField {...areaBothProps} />;
function AreaWrapper(props: TextareaFieldProps) { return <TextareaField {...props} />; }
export const areaWrapped = <AreaWrapper label="Message" aria-describedby="x" />;
function IconWrapper(props: IconButtonProps) { return <IconButton {...props} />; }
export const iconWrapped = <IconWrapper icon={icon} label="Save" aria-label="x" />;
export const confirmNoCancelLabel: ConfirmDialogProps = { trigger, title: 't', description: 'd', confirmLabel: 'c', confirmErrorMessage: 'e', onConfirm: () => {} };
export const confirmNoErrorMessage: ConfirmDialogProps = { trigger, title: 't', description: 'd', confirmLabel: 'c', cancelLabel: 'x', onConfirm: () => {} };
export const confirmOpenOnly: ConfirmDialogProps = { ...text, trigger, open: true };
export const confirmDescribedBy: ConfirmDialogProps = { ...text, trigger, 'aria-describedby': 'x' };
export const actionNoLabel: ActionButtonProps = { startIcon: icon };
export const actionNodeLabel: ActionButtonProps = { label: <b>Save</b> };
export const actionChildren: ActionButtonProps = { label: 'Save', children: 'Save' };
export const actionAriaLabel: ActionButtonProps = { label: 'Save', 'aria-label': 'x' };
export const actionLabelledBy: ActionButtonProps = { label: 'Save', 'aria-labelledby': 'x' };
export const actionIconOnly: ActionButtonProps = { label: 'Save', isIconOnly: true };
const actionSpreadProps = { startIcon: icon };
export const actionSpread = <ActionButton {...actionSpreadProps} />;
function ActionWrapper(props: ActionButtonProps) { return <ActionButton {...props} />; }
export const actionWrapped = <ActionWrapper label="Save" aria-label="x" />;
const body = <p>Body</p>;
export const titledNoTitle: TitledDialogProps = { trigger, closeLabel: 'Close', children: body };
export const titledNodeTitle: TitledDialogProps = { trigger, title: <b>t</b>, closeLabel: 'Close', children: body };
export const titledNoClose: TitledDialogProps = { trigger, title: 't', children: body };
export const titledNoBody: TitledDialogProps = { trigger, title: 't', closeLabel: 'Close' };
export const titledNoTrigger: TitledDialogProps = { title: 't', closeLabel: 'Close', children: body };
export const titledOpenOnly: TitledDialogProps = { trigger, open: true, title: 't', closeLabel: 'Close', children: body };
export const titledAriaLabel: TitledDialogProps = { trigger, title: 't', closeLabel: 'Close', children: body, 'aria-label': 'x' };
export const titledDescribedBy: TitledDialogProps = { trigger, title: 't', closeLabel: 'Close', children: body, 'aria-describedby': 'x' };
export const titledRole: TitledDialogProps = { trigger, title: 't', closeLabel: 'Close', children: body, role: 'alertdialog' };
const titledSpreadProps = { trigger, closeLabel: 'Close', children: body };
export const titledSpread = <TitledDialog {...titledSpreadProps} />;
function TitledWrapper(props: TitledDialogProps) { return <TitledDialog {...props} />; }
export const titledWrapped = <TitledWrapper trigger={trigger} title="t" closeLabel="Close" aria-label="x"><p>Body</p></TitledWrapper>;
`;
function verifyExpectedDiagnostics() {
  writeFileSync(join(directory, 'negative.tsx'), negativeSource);
  let output = '';
  try {
    execFileSync(
      process.execPath,
      [
        'node_modules/typescript/bin/tsc',
        '--noEmit',
        '--strict',
        '--jsx',
        'react-jsx',
        '--module',
        'ESNext',
        '--moduleResolution',
        'Bundler',
        '--target',
        'ES2022',
        '--pretty',
        'false',
        'negative.tsx',
      ],
      { cwd: directory, encoding: 'utf8', stdio: 'pipe' },
    );
  } catch (error) {
    output = String(error.stdout ?? '');
  }
  // A diagnostic's reason can sit on its indented continuation lines.
  const diagnostics = output
    .split(/\r?\n(?=negative\.tsx\()/)
    .flatMap((block) => {
      const head = /^negative\.tsx\((\d+),\d+\): error (TS\d+):/.exec(block);
      return head
        ? [
            {
              line: Number(head[1]),
              code: head[2],
              message: block.replace(/\s+/g, ' '),
            },
          ]
        : [];
    });
  for (const expected of expectedDiagnostics) {
    const found = diagnostics.filter(({ line }) => line === expected.line);
    assert.ok(
      found.some(
        ({ code, message }) =>
          code === expected.code && expected.message.test(message),
      ),
      `${expected.name}: expected ${expected.code} ${expected.message} on line ${expected.line}, got ${JSON.stringify(found)}`,
    );
  }
  assert.equal(
    diagnostics.length,
    expectedDiagnostics.length,
    `Unexpected extra diagnostics: ${JSON.stringify(diagnostics)}`,
  );
}

// #195: `@utakata-ui/react/components` and `@utakata-ui/react/hooks` must
// resolve through package exports to the same declarations as the root, with
// hooks and components kept apart and no internal module exposed.
const subpathTypesSource = `import { Button, Sidebar, Toast, type ButtonProps } from '@utakata-ui/react/components';
import { type AccessibilityRefTarget, useAccessibilityRef, useSidebar, useToastManager } from '@utakata-ui/react/hooks';
import { createRef, type ComponentPropsWithoutRef, forwardRef } from 'react';
import { Button as RootButton, useSidebar as rootUseSidebar, useToastManager as rootUseToastManager } from '@utakata-ui/react';
// @ts-expect-error Hooks are not exported from the components entry.
import { useToastManager as hookFromComponents } from '@utakata-ui/react/components';
// @ts-expect-error Components are not exported from the hooks entry.
import { Button as componentFromHooks } from '@utakata-ui/react/hooks';
// @ts-expect-error The manifest stays on the root and the manifest entry.
import { componentManifest as manifestFromComponents } from '@utakata-ui/react/components';
// @ts-expect-error Internal modules are not part of the package exports.
import { SidebarContext } from '@utakata-ui/react/components/sidebarState';
// @ts-expect-error useAccessibilityRef is exported from the hooks entry only.
import { useAccessibilityRef as hookFromRoot } from '@utakata-ui/react';
void [hookFromComponents, componentFromHooks, manifestFromComponents, SidebarContext, hookFromRoot];
export const sameButton: typeof RootButton = Button;
export const sameToastManager: typeof rootUseToastManager = useToastManager;
export const sameSidebar: typeof rootUseSidebar = useSidebar;
export const buttonProps: ButtonProps = { variant: 'outline', children: 'Save' };
function Notify() {
  const manager = useToastManager();
  return <Button onClick={() => manager.add({ title: 'Saved' })}>Save</Button>;
}
export const toasts = <Toast.Provider><Notify /></Toast.Provider>;
function SidebarState() {
  const { open, toggle, isMobile } = useSidebar();
  const expanded: boolean = open && !isMobile;
  return <Button onClick={toggle}>{expanded ? 'Hide' : 'Show'}</Button>;
}
export const sidebar = <Sidebar.Provider><SidebarState /></Sidebar.Provider>;
function UnknownSidebarMember() {
  // @ts-expect-error The sidebar state has no member outside its declared contract.
  return useSidebar().collapsed;
}
void UnknownSidebarMember;
const target: AccessibilityRefTarget = { name: 'ColorInput', fix: 'Add a label.', nameFromContent: false };
const ColorInput = forwardRef<HTMLInputElement, Omit<ComponentPropsWithoutRef<'input'>, 'type'>>(function ColorInput(props, ref) {
  return <input {...props} ref={useAccessibilityRef(target, ref)} type="color" />;
});
export const color = <label>Accent <ColorInput ref={createRef<HTMLInputElement>()} /></label>;
function CustomRefs() {
  const withoutRef = useAccessibilityRef<HTMLButtonElement>({ name: 'A', nameFromContent: true });
  const withCallback = useAccessibilityRef({ name: 'B' }, (element: HTMLButtonElement | null) => void element?.id);
  const withNull = useAccessibilityRef<HTMLButtonElement>({ name: 'C' }, null);
  const attach: (element: HTMLButtonElement | null) => void = withCallback;
  return <><button type="button" ref={withoutRef}>A</button><button type="button" ref={attach}>B</button><button type="button" ref={withNull}>C</button></>;
}
void CustomRefs;
function InvalidTargets() {
  // @ts-expect-error The component name is required.
  useAccessibilityRef({ fix: 'Add a label.' });
  // @ts-expect-error Built-in component names are not a public input.
  useAccessibilityRef('Button');
  // @ts-expect-error Unknown options are rejected.
  useAccessibilityRef({ name: 'A', labelInName: true });
  // @ts-expect-error The ref must be a ref.
  useAccessibilityRef({ name: 'A' }, 'legacy-string-ref');
  return null;
}
void InvalidTargets;
`;
function verifySubpathTypes() {
  writeFileSync(join(directory, 'subpaths.tsx'), subpathTypesSource);
  run(process.execPath, [
    'node_modules/typescript/bin/tsc',
    '--noEmit',
    '--strict',
    '--jsx',
    'react-jsx',
    '--module',
    'ESNext',
    '--moduleResolution',
    'Bundler',
    '--target',
    'ES2022',
    'subpaths.tsx',
  ]);
}
const subpathRuntimeSource = `import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as root from '@utakata-ui/react';
import * as components from '@utakata-ui/react/components';
import * as hooks from '@utakata-ui/react/hooks';
const rootHooks = ['useSidebar', 'useToastManager'];
assert.deepEqual(Object.keys(hooks).sort(), ['useAccessibilityRef', ...rootHooks]);
assert.deepEqual(Object.keys(components).filter((name) => /^use[A-Z]/.test(name)), []);
for (const [name, value] of Object.entries(components)) assert.equal(value, root[name], name);
for (const name of rootHooks) assert.equal(hooks[name], root[name], name);
assert.deepEqual(
  Object.keys(root).sort(),
  [...Object.keys(components), ...rootHooks, 'componentManifest', 'evaluateQuality', 'formatQualityReport', 'matchRequest', 'qualityRules'].sort(),
);
function Count() {
  const { toasts } = hooks.useToastManager();
  return createElement('output', null, 'toasts:' + toasts.length);
}
assert.match(renderToStaticMarkup(createElement(components.Toast.Provider, null, createElement(Count))), /toasts:0/);
assert.match(renderToStaticMarkup(createElement(root.Toast.Provider, null, createElement(Count))), /toasts:0/);
function SidebarState() {
  return createElement('output', null, hooks.useSidebar().open ? 'sidebar:open' : 'sidebar:closed');
}
assert.match(renderToStaticMarkup(createElement(components.Sidebar.Provider, null, createElement(SidebarState))), /sidebar:open/);
assert.throws(() => renderToStaticMarkup(createElement(SidebarState)), /Sidebar.Provider/);
function ColorInput() {
  return createElement('input', { type: 'color', ref: hooks.useAccessibilityRef({ name: 'ColorInput' }, () => assert.fail('No ref runs on the server')) });
}
assert.equal(renderToStaticMarkup(createElement(ColorInput)), '<input type="color"/>');
`;
// A hook-only browser build must not bundle component parts. The control
// build imports a component and must contain the marker, proving that the
// check can fail.
function verifyHookOnlyBuild() {
  const marker = /ui-(?:button|sidebar|toast)\b/;
  const diagnostics = /No accessible name source was found/;
  const build = (name, source, mode = 'production') => {
    const app = join(directory, name);
    rmSync(app, { recursive: true, force: true });
    mkdirSync(app, { recursive: true });
    writeFileSync(
      join(app, 'index.html'),
      '<html lang="en"><head><title>Consumer</title></head><body><div id="root"></div><script type="module" src="./app.tsx"></script></body></html>',
    );
    writeFileSync(join(app, 'app.tsx'), source);
    execFileSync(
      process.execPath,
      [
        'node_modules/vite/bin/vite.js',
        'build',
        name,
        '--config',
        'vite.config.mjs',
        '--outDir',
        join(directory, `${name}-dist`),
        '--emptyOutDir',
      ],
      {
        cwd: directory,
        stdio: 'inherit',
        env: { ...process.env, NODE_ENV: mode },
      },
    );
    const assets = join(directory, `${name}-dist`, 'assets');
    return readdirSync(assets)
      .filter((file) => file.endsWith('.js'))
      .map((file) => readFileSync(join(assets, file), 'utf8'))
      .join('\n');
  };
  const hooksSource = `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useAccessibilityRef, useSidebar, useToastManager } from '@utakata-ui/react/hooks';
function Count() {
  const { toasts } = useToastManager();
  const ref = useAccessibilityRef<HTMLOutputElement>({ name: 'Count' });
  return createElement('output', { ref }, String(toasts.length) + String(typeof useSidebar));
}
createRoot(document.getElementById('root')!).render(createElement(Count));
`;
  const hooksOnly = build('hooks-app', hooksSource);
  assert.doesNotMatch(
    hooksOnly,
    marker,
    'A hook-only import must not bundle component parts',
  );
  assert.doesNotMatch(
    hooksOnly,
    diagnostics,
    'A production build must not contain the development diagnostics',
  );
  assert.match(
    build('hooks-development-app', hooksSource, 'development'),
    diagnostics,
    'Control: a development build must contain the diagnostics',
  );
  const control = build(
    'components-app',
    `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@utakata-ui/react/components';
createRoot(document.getElementById('root')!).render(createElement(Button, null, 'Save'));
`,
  );
  assert.match(
    control,
    marker,
    'Control: a components import must bundle the component',
  );
}

try {
  writeFileSync(
    join(directory, 'package.json'),
    JSON.stringify({ private: true, type: 'module' }),
  );
  run('npm', [
    'install',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--prefer-offline',
    archive,
    'react@19.3.1',
    'react-dom@19.3.1',
    '@types/react@19.3.0',
    '@types/react-dom@19.3.0',
    'typescript@5.9.3',
    'vite@8.3.5',
  ]);
  const packageDirectory = join(directory, 'node_modules/@utakata-ui/react');
  const installedPackages = JSON.parse(
    readFileSync(join(directory, 'package-lock.json'), 'utf8'),
  ).packages;
  assert.ok(
    Object.keys(installedPackages).every(
      (path) => !/(?:^|\/)node_modules\/effect$/.test(path),
    ),
    'The packed React package must install without Effect',
  );
  const metadata = JSON.parse(
    readFileSync(join(packageDirectory, 'package.json'), 'utf8'),
  );
  assert.equal(metadata.license, 'MIT');
  // tsc must preserve each client boundary in the archive consumed by Next/RSC.
  const sources = new URL('../packages/react/src/components/', import.meta.url);
  for (const file of readdirSync(sources).filter((name) =>
    /\.tsx?$/.test(name),
  )) {
    const source = readFileSync(new URL(file, sources), 'utf8');
    if (/^['"]use client['"];/.test(source.trimStart())) {
      const output = readFileSync(
        join(
          packageDirectory,
          'dist/components',
          file.replace(/\.tsx?$/, '.js'),
        ),
        'utf8',
      );
      assert.match(
        output.trimStart(),
        /^['"]use client['"];/,
        `${file}: packed client directive was lost`,
      );
    }
  }

  for (const file of [
    'CHANGELOG.md',
    'LICENSE',
    'README.md',
    'src/styles/styles.css',
  ]) {
    assert.ok(readFileSync(join(packageDirectory, file)).length > 0);
  }
  // pnpm links `skills/<name>/SKILL.md` of approved dependencies, so the
  // archive must carry the consumer Skill and nothing else under skills/.
  assert.deepEqual(
    readdirSync(join(packageDirectory, 'skills')),
    ['utakata-ui'],
    'The packed React package must ship only the consumer Skill',
  );
  assert.equal(
    readFileSync(join(packageDirectory, 'skills/utakata-ui/SKILL.md'), 'utf8'),
    readFileSync(
      new URL('../packages/react/skills/utakata-ui/SKILL.md', import.meta.url),
      'utf8',
    ),
    'The packed consumer Skill must match its source',
  );
  // A version-only release bump runs this check, not the Skill's own test.
  const { version: packedVersion } = JSON.parse(
    readFileSync(join(packageDirectory, 'package.json'), 'utf8'),
  );
  const packedSkill = readFileSync(
    join(packageDirectory, 'skills/utakata-ui/SKILL.md'),
    'utf8',
  );
  for (const statement of [
    `\nmetadata: { version: "${packedVersion}" }\n`,
    `ships with \`@utakata-ui/react\` ${packedVersion} `,
  ])
    assert.ok(
      packedSkill.includes(statement),
      `The packed consumer Skill must state version ${packedVersion}`,
    );
  writeFileSync(
    join(directory, 'consumer.tsx'),
    `import { type ComponentProps, createRef } from 'react';
import { Accordion, ActionButton, Alert, AlertDialog, Avatar, Badge, Breadcrumb, Button, ButtonGroup, Calendar, Card, Carousel, Chart, Collapsible, Combobox, Command, ConfirmDialog, ContextMenu, DatePicker, Dialog, DirectionProvider, Drawer, Empty, Field, Frame, getChartSeries, HoverCard, IconButton, Input, InputGroup, InputOTP, Item, Kbd, KbdGroup, LinkButton, matchRequest, Menubar, NativeSelect, NavigationMenu, Pagination, Progress, RadioGroup, readChartTheme, Resizable, ScrollArea, Select, Separator, Sheet, Sidebar, Skeleton, Slider, Spinner, Table, Tabs, Textarea, TextareaField, TextField, TitledDialog, Toast, Toggle, ToggleGroup, Tooltip, type AccordionHeaderProps, type ActionButtonProps, type AlertDialogPopupProps, type BadgeProps, type BreadcrumbLinkProps, type BreadcrumbPageProps, type ButtonGroupProps, type ButtonProps, type CalendarDate, type CalendarProps, type CalendarRange, type CarouselLabels, type CarouselProps, type CarouselSlide, type ChartLegendItemProps, type ChartMarkerProps, type ChartPlotProps, type CollapsibleRootProps, type ComboboxRootProps, type CommandRootProps, type ConfirmDialogProps, type ContextMenuPopupProps, type DatePickerProps, type DrawerPopupProps, type DrawerRootProps, type HoverCardRootProps, type HoverCardTriggerProps, type IconButtonProps, type InputGroupAddonProps, type InputGroupButtonProps, type InputOTPRootProps, type InputProps, type ItemButtonProps, type ItemIconProps, type ItemLinkProps, type ItemRootProps, type LinkButtonProps, type MenubarRootProps, type NativeSelectProps, type NavigationMenuLinkProps, type NavigationMenuRootProps, type PaginationDirectionProps, type PaginationLinkProps, type ProgressRootProps, type RadioGroupRootProps, type ResizableGroupProps, type ResizableHandleProps, type ResizablePanelProps, type ScrollAreaProps, type SelectRootProps, type SheetPopupProps, type SidebarMenuButtonProps, type SidebarRootProps, type SidebarTriggerProps, type SkeletonProps, type SpinnerProps, type TableContainerProps, type TabsRootProps, type TextareaFieldProps, type TextareaProps, type TextFieldProps, type TextFieldType, type TitledDialogProps, type ToastCloseProps, type ToggleGroupItemProps, type ToggleGroupRootProps, type ToggleProps, type TooltipPopupProps, type TooltipRootProps } from '@utakata-ui/react';
import { componentManifest } from '@utakata-ui/react/manifest';
export const view = <><Button>Save</Button><Field.Root><Field.Label>Email</Field.Label><Field.Control /></Field.Root><Dialog.Root><Dialog.Trigger>Open</Dialog.Trigger></Dialog.Root></>;
export const manifest = componentManifest;
export const lismButton: ButtonProps = { p: '1rem', w: { base: '100%', md: 'auto' }, children: 'Save' };
export const lismView = <Card.Root p={{ base: '1rem', md: '2rem' }}><Field.Root g="1rem"><Field.Label>Email</Field.Label><Input w="100%" /></Field.Root><Button {...lismButton} /><Dialog.Root><Dialog.Trigger p="1rem">Open</Dialog.Trigger></Dialog.Root></Card.Root>;
export const aspectFrame = <Frame ar={{ base: '1/1', md: '16/9' }} w="100%"><img alt="Chart" src="chart.png" /></Frame>;
// @ts-expect-error Lism's alternative ref is not part of the shipped Box composition contract.
export const aspectFrameBadRef = <Skeleton forwardedRef={() => {}} ar="16/9" />;
export const requestState: import('@utakata-ui/react').RequestState<readonly string[], 'Unavailable'> = { status: 'rejected', reason: 'Unavailable' };
export const requestViews: import('@utakata-ui/react').RequestViews<readonly string[], 'Unavailable', string> = { idle: () => '', pending: () => 'Searching…', success: (cities) => String(cities.length), rejected: (reason) => reason, failed: () => 'Failed', cancelled: () => 'Cancelled' };
export const requestMessage: string = matchRequest(requestState, requestViews);
// @ts-expect-error Every request state needs a view.
export const requestViewsMissing: import('@utakata-ui/react').RequestViews<readonly string[], 'Unavailable', string> = { idle: () => '', pending: () => '', success: () => '', rejected: () => '', failed: () => '' };
export const lismTypes: import('@utakata-ui/react').LismStyleProps = { g: '1rem', layout: 'flex' };
export const upstreamLismType: import('@utakata-ui/react').LismProps = { p: '1rem' };
export const mergedLismType: import('@utakata-ui/react').WithLismProps<{ required: true }> = { required: true, p: '1rem' };
// @ts-expect-error Styling cannot bypass the icon-only name requirement.
export const lismUnnamedIcon = <Button isIconOnly p="1rem" />;
// @ts-expect-error Component size takes precedence over generic styling.
export const lismInvalidSize = <Button p="1rem" size="xl">Save</Button>;
// @ts-expect-error Alternative Lism refs are excluded from public component Props.
export const lismAlternativeRef = <Button forwardedRef={() => {}}>Save</Button>;
export const verificationStates: readonly string[] = componentManifest.components.Button.verificationStates;
export const nativeSelectProps: NativeSelectProps = { size: 'lg', required: true, defaultValue: 'jp', className: 'country' };
export const country = <NativeSelect {...nativeSelectProps} aria-label="Country"><option value="jp">Japan</option></NativeSelect>;
// @ts-expect-error Numeric listbox size is excluded from the shipped API.
export const nativeSelectNumericSize: NativeSelectProps = { size: 4 };
// @ts-expect-error Multiple selection is not supported.
export const nativeSelectMultiple = <NativeSelect multiple aria-label="Country" />;
const multipleSelectProps = { multiple: true, className: 'country' };
// @ts-expect-error Spreads must preserve the single-selection contract.
export const nativeSelectMultipleSpread = <NativeSelect {...multipleSelectProps} aria-label="Country" />;
export const textareaProps: TextareaProps = { size: 'sm', rows: 4, maxLength: 500, className: 'notes' };
export const notes = <Field.Root><Field.Label>Notes</Field.Label><Textarea {...textareaProps} /></Field.Root>;
// @ts-expect-error Unsupported Textarea sizes fail against shipped declarations.
export const textareaUnsupportedSize: TextareaProps = { size: 'xl' };
// @ts-expect-error Textarea className must be a string.
export const textareaFunctionClass = <Textarea aria-label="Notes" className={() => 'x'} />;
export const inputProps: InputProps = { size: 'lg', type: 'email', readOnly: true, className: 'email' };
export const input = <Field.Root><Field.Label>Email</Field.Label><Input {...inputProps} /></Field.Root>;
// @ts-expect-error Input visual sizes replace the numeric native size.
export const inputNativeSize: InputProps = { size: 20 };
// @ts-expect-error Unsupported sizes must fail in shipped declarations.
export const inputUnsupportedSize = <Input aria-label="Email" size="xl" />;
// @ts-expect-error Input className must be a string.
export const inputFunctionClass: InputProps = { className: () => 'x' };
export const radioGroupProps: RadioGroupRootProps = { orientation: 'horizontal', className: 'plan', name: 'plan' };
export const plan = <RadioGroup.Root {...radioGroupProps} aria-label="Plan"><RadioGroup.Item value="free"><RadioGroup.Indicator />Free</RadioGroup.Item></RadioGroup.Root>;
// @ts-expect-error RadioGroup orientation is limited to the manifest values in shipped declarations.
export const radioGroupDiagonal: RadioGroupRootProps = { orientation: 'diagonal' };
// @ts-expect-error RadioGroup className must be a string in shipped declarations.
export const radioGroupFunctionClass: RadioGroupRootProps = { className: () => 'x' };
export const selectProps: SelectRootProps<string> = { defaultValue: 'system', name: 'theme' };
export const theme = <Select.Root {...selectProps}><Select.Label>Theme</Select.Label><Select.Trigger><Select.Value placeholder="Choose a theme" /><Select.Icon /></Select.Trigger></Select.Root>;
// @ts-expect-error Select is single-selection only in shipped declarations.
export const selectMultiple: SelectRootProps<string> = { multiple: true };
const selectWrongMode = { name: 'theme', multiple: true };
function SelectRootWrapper(props: SelectRootProps<string>) { return <Select.Root {...props} />; }
// @ts-expect-error Reject multiple even through a spread.
export const selectMultipleSpread = <Select.Root {...selectWrongMode} />;
// @ts-expect-error A wrapper preserves single-selection mode.
export const selectMultipleWrapped = <SelectRootWrapper multiple />;
// @ts-expect-error A single Select does not accept an array value in shipped declarations.
export const selectArrayValue: SelectRootProps<string> = { value: ['a'] };
// @ts-expect-error Select.Trigger className must be a string in shipped declarations.
export const selectFunctionClass = <Select.Trigger className={() => 'x'} />;
const otpSlotLabel = (position: number, length: number) => 'Digit ' + position + ' of ' + length;
export const otpProps: InputOTPRootProps = { length: 6, name: 'code', getSlotLabel: otpSlotLabel, validationType: 'numeric' };
export const otp = <Field.Root><Field.Label>Verification code</Field.Label><InputOTP.Root {...otpProps}><InputOTP.Slot /><InputOTP.Slot /><InputOTP.Slot /><InputOTP.Separator /><InputOTP.Slot /><InputOTP.Slot /><InputOTP.Slot /></InputOTP.Root></Field.Root>;
// @ts-expect-error InputOTP.Root requires getSlotLabel in shipped declarations.
export const otpNoSlotLabel: InputOTPRootProps = { length: 6 };
// @ts-expect-error InputOTP does not provide autoSubmit in shipped declarations.
export const otpAutoSubmit: InputOTPRootProps = { length: 6, getSlotLabel: otpSlotLabel, autoSubmit: true };
const otpWrongMode = { length: 6, getSlotLabel: otpSlotLabel, autoSubmit: true };
function OTPRootWrapper(props: InputOTPRootProps) { return <InputOTP.Root {...props} />; }
// @ts-expect-error Automatic submission cannot be enabled through a spread.
export const otpAutoSubmitSpread = <InputOTP.Root {...otpWrongMode} />;
// @ts-expect-error A wrapper does not allow automatic submission.
export const otpAutoSubmitWrapped = <OTPRootWrapper {...otpWrongMode} />;
// @ts-expect-error InputOTP.Root aria-label would leave the first slot unnamed in shipped declarations.
export const otpRootLabel: InputOTPRootProps = { length: 6, getSlotLabel: otpSlotLabel, 'aria-label': 'Code' };
type SlotProps = ComponentProps<typeof InputOTP.Slot>;
function OTPSlotWrapper(props: SlotProps) { return <InputOTP.Slot {...props} />; }
export const otpExternalLabel = <InputOTP.Root length={2} getSlotLabel={otpSlotLabel} aria-labelledby="code-label"><OTPSlotWrapper aria-describedby="code-hint" /><InputOTP.Slot /></InputOTP.Root>;
const slotLabelOverride = { id: 'slot', 'aria-label': 'Override' };
const slotReferenceOverride = { id: 'slot', 'aria-labelledby': 'override' };
// @ts-expect-error Slot does not own its accessible name.
export const otpSlotLabelJsx = <InputOTP.Slot aria-label="Override" />;
// @ts-expect-error Slot does not own its accessible name.
export const otpSlotReferenceJsx = <InputOTP.Slot aria-labelledby="override" />;
// @ts-expect-error Slot does not own its accessible name.
export const otpSlotLabelObject: SlotProps = { 'aria-label': 'Override' };
// @ts-expect-error Slot does not own its accessible name.
export const otpSlotReferenceObject: SlotProps = { 'aria-labelledby': 'override' };
// @ts-expect-error Spread must preserve the name contract.
export const otpSlotLabelSpread = <InputOTP.Slot {...slotLabelOverride} />;
// @ts-expect-error Spread must preserve the name contract.
export const otpSlotReferenceSpread = <InputOTP.Slot {...slotReferenceOverride} />;
// @ts-expect-error A wrapper must preserve the name contract.
export const otpSlotLabelWrapped = <OTPSlotWrapper aria-label="Override" />;
// @ts-expect-error A wrapper must preserve the name contract.
export const otpSlotReferenceWrapped = <OTPSlotWrapper aria-labelledby="override" />;
// @ts-expect-error InputOTP.Root className must be a string in shipped declarations.
export const otpFunctionClass: InputOTPRootProps = { length: 6, getSlotLabel: otpSlotLabel, className: () => 'x' };
export const comboboxProps: ComboboxRootProps<string> = { defaultValue: 'apple', name: 'fruit', items: ['apple', 'banana'] };
export const fruit = <Field.Root><Field.Label>Fruit</Field.Label><Combobox.Root {...comboboxProps}><Combobox.InputGroup><Combobox.Input placeholder="Search fruit" /><Combobox.Clear aria-label="Clear" /><Combobox.Trigger aria-label="Show options" /></Combobox.InputGroup><Combobox.Portal><Combobox.Positioner><Combobox.Popup><Combobox.Empty>No fruit found</Combobox.Empty><Combobox.List>{(item: string) => <Combobox.Item key={item} value={item}>{item}<Combobox.ItemIndicator /></Combobox.Item>}</Combobox.List></Combobox.Popup></Combobox.Positioner></Combobox.Portal></Combobox.Root></Field.Root>;
export const comboboxNamedByContent = <Combobox.Trigger>Show options</Combobox.Trigger>;
export const comboboxNamedByReference = <Combobox.Clear aria-labelledby="clear-name" />;
type ComboTriggerProps = ComponentProps<typeof Combobox.Trigger>;
type ComboClearProps = ComponentProps<typeof Combobox.Clear>;
function ComboTriggerWrapper(props: ComboTriggerProps) { return <Combobox.Trigger {...props} />; }
function ComboClearWrapper(props: ComboClearProps) { return <Combobox.Clear {...props} />; }
const triggerTextProps: ComboTriggerProps = { children: 'Show options' };
const clearRefProps: ComboClearProps = { 'aria-labelledby': 'clear-name' };
export const wrappedComboTrigger = <ComboTriggerWrapper {...triggerTextProps} />;
export const wrappedComboClear = <ComboClearWrapper {...clearRefProps} />;
export const comboTriggerIcon = <ComboTriggerWrapper aria-label="Options"><svg aria-hidden="true" /></ComboTriggerWrapper>;
export const comboMixedText = (name: string, count: number) => <><Combobox.Trigger>Show {name}</Combobox.Trigger><Combobox.Clear>Clear {count} of {name}</Combobox.Clear></>;
// @ts-expect-error Text mixed with an element needs an explicit name.
export const comboMixedIcon = <Combobox.Trigger>Show <svg aria-hidden="true" /></Combobox.Trigger>;
// @ts-expect-error An icon is not sufficient to name the trigger.
export const comboIconOnly = <Combobox.Trigger><svg aria-hidden="true" /></Combobox.Trigger>;
// @ts-expect-error Null cannot name the clear button.
export const comboNull = <Combobox.Clear children={null} />;
// @ts-expect-error An empty array cannot name the clear button.
export const comboEmptyArray: ComboClearProps = { children: [] };
const comboEmptyJsx = { children: <></> };
// @ts-expect-error A rich child supplied by spread needs an explicit name.
export const comboUnnamedWrapper = <ComboClearWrapper {...comboEmptyJsx} />;
// @ts-expect-error Combobox is single-selection only in shipped declarations.
export const comboboxMultiple: ComboboxRootProps<string> = { multiple: true };
// @ts-expect-error A single Combobox does not accept an array value in shipped declarations.
export const comboboxArrayValue: ComboboxRootProps<string> = { value: ['a'] };
// @ts-expect-error Inline lists are not provided in shipped declarations.
export const comboboxInline: ComboboxRootProps<string> = { inline: true };
const comboboxMultipleMode = { items: ['apple'], multiple: true };
const comboboxInlineMode = { items: ['apple'], inline: true };
const comboboxGridMode = { items: ['apple'], grid: true };
const comboboxVirtualMode = { items: ['apple'], virtualized: true };
// @ts-expect-error Combobox is single selection, including via spread.
export const comboboxMultipleSpread = <Combobox.Root {...comboboxMultipleMode} />;
// @ts-expect-error Combobox does not support inline mode.
export const comboboxInlineSpread = <Combobox.Root {...comboboxInlineMode} />;
// @ts-expect-error Combobox does not support grid mode.
export const comboboxGridSpread = <Combobox.Root {...comboboxGridMode} />;
// @ts-expect-error Combobox does not support virtualized mode.
export const comboboxVirtualSpread = <Combobox.Root {...comboboxVirtualMode} />;
const separatorOwnedProps = { isDecorative: true, role: 'button', children: 'x' };
// @ts-expect-error The static separator owns its role and content.
export const separatorOwnedSpread = <Separator {...separatorOwnedProps} />;
const separatorHtmlProps = { dangerouslySetInnerHTML: { __html: '<button>x</button>' } };
// @ts-expect-error Raw HTML cannot bypass the static separator content contract.
export const separatorHtmlSpread = <Separator {...separatorHtmlProps} />;
// @ts-expect-error An unnamed Combobox.Clear is a type error in shipped declarations.
export const comboboxUnnamedClear = <Combobox.Clear />;
// @ts-expect-error An unnamed Combobox.Trigger is a type error in shipped declarations.
export const comboboxUnnamedTrigger = <Combobox.Trigger />;
const comboboxEmptyProps = { className: 'clear' };
// @ts-expect-error Spreads cannot remove the required Clear name in shipped declarations.
export const comboboxUnnamedSpread = <Combobox.Clear {...comboboxEmptyProps} />;
// @ts-expect-error Combobox.Input className must be a string in shipped declarations.
export const comboboxFunctionClass = <Combobox.Input className={() => 'x'} />;
// @ts-expect-error Combobox.Label is not exported: it would label only the trigger in shipped declarations.
export const comboboxLabel = <Combobox.Label>Fruit</Combobox.Label>;
export const commandProps: CommandRootProps<string> = { items: ['home', 'settings'] };
export const palette = <Command.Root {...commandProps}><Command.Panel><Command.Input aria-label="Search commands" /><Command.Empty>No commands found</Command.Empty><Command.List>{(item: string) => <Command.Item key={item} value={item} onClick={() => {}}>{item}<Command.Shortcut aria-hidden="true">K</Command.Shortcut></Command.Item>}</Command.List></Command.Panel></Command.Root>;
// @ts-expect-error Command is always inline: open state is not configurable in shipped declarations.
export const commandOpen: CommandRootProps<string> = { open: false };
// @ts-expect-error Command is always inline in shipped declarations.
export const commandInline: CommandRootProps<string> = { inline: false };
// @ts-expect-error Command is not a form field and has no name in shipped declarations.
export const commandName: CommandRootProps<string> = { name: 'command' };
// @ts-expect-error Command.Input className must be a string in shipped declarations.
export const commandFunctionClass = <Command.Input className={() => 'x'} />;
// @ts-expect-error Command.Popup is not exported: the list is inline in shipped declarations.
export const commandPopup = <Command.Popup />;
type SliderRootProps = ComponentProps<typeof Slider.Root>;
export const sliderProps: SliderRootProps = { defaultValue: 50, min: 0, max: 100, step: 5, name: 'volume' };
export const volume = <Slider.Root {...sliderProps}><Slider.Label>Volume</Slider.Label><Slider.Control><Slider.Track><Slider.Indicator /><Slider.Thumb getAriaValueText={(value) => value + ' percent'} /></Slider.Track></Slider.Control></Slider.Root>;
// @ts-expect-error Slider values are numbers in shipped declarations.
export const sliderStringValue: SliderRootProps = { defaultValue: '50' };
// @ts-expect-error Slider className must be a string in shipped declarations.
export const sliderFunctionClass: SliderRootProps = { className: () => 'x' };
export const badgeProps: BadgeProps = { variant: 'outline', children: 'Draft' };
export const badge = <Badge {...badgeProps} />;
// @ts-expect-error Badge variants are limited to the manifest in shipped declarations.
export const badgeUnsupportedVariant = <Badge variant="loud">Draft</Badge>;
// @ts-expect-error Badge requires visible text children in shipped declarations.
export const badgeMissingText = <Badge />;
// @ts-expect-error Badge className must be a string in shipped declarations.
export const badgeFunctionClass = <Badge className={() => 'x'}>Draft</Badge>;
export const skeletonProps: SkeletonProps = { shape: 'circle', style: { width: 40 } };
export const skeleton = <Skeleton {...skeletonProps} />;
const editableSkeletonProps = { shape: 'circle' as const, contentEditable: true };
function SkeletonWrapper(props: SkeletonProps) { return <Skeleton {...props} />; }
export const wrappedDecorativeSkeleton = <SkeletonWrapper shape="rect" />;
// @ts-expect-error A Skeleton cannot be editable.
export const editableSkeleton = <Skeleton contentEditable />;
// @ts-expect-error A spread cannot make a Skeleton editable.
export const editableSkeletonSpread = <Skeleton {...editableSkeletonProps} />;
// @ts-expect-error A wrapper cannot make a Skeleton editable.
export const editableSkeletonWrapper = <SkeletonWrapper {...editableSkeletonProps} />;
// @ts-expect-error HTML injection could add focusable content.
export const skeletonWithHtml = <Skeleton dangerouslySetInnerHTML={{ __html: '<button>Hidden</button>' }} />;
// @ts-expect-error Skeleton shapes are limited to the manifest in shipped declarations.
export const skeletonUnsupportedShape: SkeletonProps = { shape: 'pill' };
// @ts-expect-error Skeleton never exposes status semantics in shipped declarations.
export const skeletonRole: SkeletonProps = { role: 'status' };
const skeletonFocusProps = { tabIndex: 0, role: 'button' };
// @ts-expect-error Spreads cannot make a Skeleton focusable in shipped declarations.
export const skeletonFocusSpread = <Skeleton {...skeletonFocusProps} />;
const skeletonContentProps = { children: 'Loading' };
// @ts-expect-error Spreads cannot give a Skeleton content in shipped declarations.
export const skeletonContentSpread = <Skeleton {...skeletonContentProps} />;
export const spinnerProps: SpinnerProps = { label: 'Uploading', size: 'sm' };
export const spinner = <Spinner {...spinnerProps} />;
export const decorativeSpinner = <Button><Spinner isDecorative />Saving</Button>;
// @ts-expect-error Decorative spinners announce nothing, so a label is invalid in shipped declarations.
export const spinnerLabelledDecorative: SpinnerProps = { isDecorative: true, label: 'Saving' };
// @ts-expect-error The status role is managed by Spinner in shipped declarations.
export const spinnerRole: SpinnerProps = { role: 'progressbar' };
// @ts-expect-error The name comes from label, including hyphenated JSX attributes.
export const spinnerAriaLabel = <Spinner aria-label="Loading" />;
// @ts-expect-error Spinner sizes are limited to the manifest in shipped declarations.
export const spinnerUnsupportedSize: SpinnerProps = { size: 'xl' };
const spinnerRoleProps = { role: 'progressbar' };
// @ts-expect-error Spreads cannot override the managed status role.
export const spinnerRoleSpread = <Spinner {...spinnerRoleProps} />;
const spinnerNameProps = { 'aria-label': 'Loading' };
// @ts-expect-error Spreads cannot add a second accessible name.
export const spinnerNameSpread = <Spinner {...spinnerNameProps} />;
function SpinnerWrapper(props: SpinnerProps) { return <Spinner {...props} />; }
export const wrappedSpinner = <SpinnerWrapper label="Uploading" />;
const focusableDecoration = { isDecorative: true as const, tabIndex: 0 };
const editableDecoration = { isDecorative: true as const, contentEditable: true };
export const spinnerStatusNativeProps = <Spinner label="Uploading" tabIndex={-1} contentEditable={false} />;
// @ts-expect-error A decorative Spinner cannot be a tab stop.
export const decorativeSpinnerTab = <Spinner isDecorative tabIndex={0} />;
// @ts-expect-error A decorative Spinner cannot be editable.
export const decorativeSpinnerEdit = <Spinner isDecorative contentEditable />;
// @ts-expect-error A spread cannot add a focus stop to an aria-hidden indicator.
export const decorativeSpinnerSpread = <Spinner {...focusableDecoration} />;
// @ts-expect-error A wrapper cannot make a decorative Spinner editable.
export const decorativeSpinnerWrapper = <SpinnerWrapper {...editableDecoration} />;
// @ts-expect-error Wrappers must preserve the decorative and label exclusion.
export const wrappedSpinnerInvalid = <SpinnerWrapper isDecorative label="Uploading" />;
type CardTitleProps = ComponentProps<typeof Card.Title>;
export const cardTitleProps: CardTitleProps = { level: '2', children: 'Profile' };
export const card = <Card.Root><Card.Header><Card.Title {...cardTitleProps} /><Card.Description>Edit</Card.Description></Card.Header><Card.Content>Body</Card.Content><Card.Footer><Button>Save</Button></Card.Footer></Card.Root>;
// @ts-expect-error Card.Title heading levels are limited to 1-6 in shipped declarations.
export const cardInvalidLevel: CardTitleProps = { level: '7', children: 'Profile' };
// @ts-expect-error Card.Title requires heading text in shipped declarations.
export const cardEmptyTitle: CardTitleProps = { level: '2' };
// @ts-expect-error Card className must be a string in shipped declarations.
export const cardFunctionClass = <Card.Root className={() => 'x'} />;

type EmptyTitleProps = ComponentProps<typeof Empty.Title>;
export const empty = <Empty.Root><Empty.Title level="2">No files</Empty.Title><Empty.Description>Upload files to get started.</Empty.Description><Empty.Actions><Button>Upload files</Button></Empty.Actions></Empty.Root>;
// @ts-expect-error Empty.Title requires children in shipped declarations.
export const emptyMissingTitle: EmptyTitleProps = { level: '2' };
// @ts-expect-error Empty.Title restricts the heading level in shipped declarations.
export const emptyInvalidTitle: EmptyTitleProps = { level: '7', children: 'No files' };
// @ts-expect-error Empty.Root is static; dynamic announcements belong in a separate status region.
export const emptyLive = <Empty.Root aria-live="polite" />;
// @ts-expect-error Empty.Root does not accept a live-region role.
export const emptyStatus = <Empty.Root role="status" />;
export const itemLinkProps: ItemLinkProps = { href: '/report', children: 'Report' };
export const itemRouterLink: ItemLinkProps = { render: <a href="/docs">Docs</a>, children: 'Docs' };
export const itemButtonProps: ItemButtonProps = { children: 'Open' };
export const item = <Item.Group aria-label="Files"><Item.Root><Item.Icon><svg aria-hidden="true" /></Item.Icon><Item.Body><Item.Link {...itemLinkProps} /><Item.Description>Detail</Item.Description></Item.Body><Item.Meta>Today</Item.Meta><Item.Actions><Button isIconOnly aria-label="Delete report">x</Button></Item.Actions></Item.Root><Item.Root><Item.Body><Item.Button {...itemButtonProps} /></Item.Body></Item.Root></Item.Group>;
// @ts-expect-error An Item link needs href or a render element in shipped declarations.
export const itemNoDestination: ItemLinkProps = { children: 'Report' };
// @ts-expect-error An Item link needs children as its accessible name in shipped declarations.
export const itemLinkNoName: ItemLinkProps = { href: '/' };
// @ts-expect-error An Item button is always type="button" in shipped declarations.
export const itemSubmit: ItemButtonProps = { children: 'Go', type: 'submit' };
// @ts-expect-error An Item button cannot navigate with href in shipped declarations.
export const itemButtonHref: ItemButtonProps = { children: 'Go', href: '/' };
// @ts-expect-error The Item row itself cannot be clickable in shipped declarations.
export const itemRootClick: ItemRootProps = { onClick: () => {} };
// @ts-expect-error The Item row itself cannot be a tab stop in shipped declarations.
export const itemRootTabIndex: ItemRootProps = { tabIndex: 0 };
// @ts-expect-error The Item icon is decorative and cannot be exposed in shipped declarations.
export const itemIconVisible: ItemIconProps = { 'aria-hidden': false };
const itemFocusableProps = { tabIndex: 0 as const };
// @ts-expect-error Spreads cannot make the Item row focusable in shipped declarations.
export const itemRootSpread = <Item.Root {...itemFocusableProps} />;
type AlertRootProps = ComponentProps<typeof Alert.Root>;
export const alertProps: AlertRootProps = { variant: 'destructive', role: 'alert' };
export const alert = <Alert.Root {...alertProps}><Alert.Title>Could not save</Alert.Title><Alert.Description>Try again.</Alert.Description></Alert.Root>;
export const staticAlert = <Alert.Root><Alert.Title>Notice</Alert.Title></Alert.Root>;
export const feedbackProps: import('@utakata-ui/react').AlertFeedbackProps = { message: 'Could not save', variant: 'destructive' };
export const alertFeedback = <Alert.Feedback {...feedbackProps} />;
export const emptyAlertFeedback = <Alert.Feedback message={null} role="alert" />;
// @ts-expect-error Feedback messages must be text in shipped declarations.
export const nonTextFeedback = <Alert.Feedback message={<button>Retry</button>} />;
// @ts-expect-error Feedback has no children in shipped declarations.
export const feedbackChildren = <Alert.Feedback><button>Retry</button></Alert.Feedback>;
// @ts-expect-error Feedback accepts status and alert roles in shipped declarations.
export const feedbackRole = <Alert.Feedback role="region" />;
// @ts-expect-error Only live-region roles are supported on Alert.Root in shipped declarations.
export const alertRegionRole: AlertRootProps = { role: 'region' };
// @ts-expect-error Alert variants are limited to the manifest in shipped declarations.
export const alertUnsupportedVariant: AlertRootProps = { variant: 'warning' };
const alertRoleProps = { role: 'region' };
// @ts-expect-error Spreads cannot widen the Alert role contract.
export const alertRoleSpread = <Alert.Root {...alertRoleProps} />;
// @ts-expect-error Alert className must be a string in shipped declarations.
export const alertFunctionClass = <Alert.Root className={() => 'x'} />;
type AvatarImageProps = ComponentProps<typeof Avatar.Image>;
export const namedAvatarProps: AvatarImageProps = { src: '/aya.png', alt: 'Aya' };
export const decorativeAvatarProps: AvatarImageProps = { src: '/aya.png', alt: '' };
export const avatar = <Avatar.Root size="lg"><Avatar.Image {...namedAvatarProps} /><Avatar.Fallback>Aya</Avatar.Fallback></Avatar.Root>;
export const adjacentNameAvatar = <Avatar.Root><Avatar.Image {...decorativeAvatarProps} /><Avatar.Fallback aria-hidden="true">A</Avatar.Fallback></Avatar.Root>;
// @ts-expect-error Avatar images require an explicit alt decision in shipped declarations.
export const avatarMissingAlt: AvatarImageProps = { src: '/aya.png' };
// @ts-expect-error Avatar.Image requires alt in JSX in shipped declarations.
export const avatarMissingAltJsx = <Avatar.Image src="/aya.png" />;
const avatarSpreadProps = { src: '/aya.png' };
// @ts-expect-error Spreads cannot bypass the required alt.
export const avatarSpreadMissingAlt = <Avatar.Image {...avatarSpreadProps} />;
function AvatarWrapper(props: AvatarImageProps) { return <Avatar.Image {...props} />; }
export const wrappedAvatar = <AvatarWrapper src="/aya.png" alt="Aya" />;
// @ts-expect-error Wrappers must preserve the required alt.
export const wrappedAvatarInvalid = <AvatarWrapper src="/aya.png" />;
// @ts-expect-error Avatar sizes are limited to the manifest in shipped declarations.
export const avatarUnsupportedSize = <Avatar.Root size="xl" />;
export const labelledProgress: ProgressRootProps = { value: 10, label: 'Upload' };
export const namedProgress: ProgressRootProps = { value: 10, 'aria-label': 'Upload' };
export const indeterminateProgress: ProgressRootProps = { value: null, 'aria-labelledby': 'upload-label' };
export const progress = <Progress.Root {...labelledProgress}><Progress.Value /><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>;
// @ts-expect-error Progress.Root requires a name source in shipped declarations.
export const unnamedProgress: ProgressRootProps = { value: 10 };
// @ts-expect-error label and aria-label are alternative name sources in shipped declarations.
export const doubleNamedProgress: ProgressRootProps = { value: 1, label: 'A', 'aria-label': 'B' };
// @ts-expect-error value is required; use null for indeterminate.
export const progressMissingValue: ProgressRootProps = { label: 'Upload' };
// @ts-expect-error JSX usage must also provide a name source.
export const progressUnnamedJsx = <Progress.Root value={10} />;
const unnamedProgressProps = { value: 10 };
// @ts-expect-error Spreads cannot bypass the required name.
export const progressSpreadUnnamed = <Progress.Root {...unnamedProgressProps} />;
function ProgressWrapper(props: ProgressRootProps) { return <Progress.Root {...props} />; }
export const wrappedProgress = <ProgressWrapper value={5} label="Upload" />;
// @ts-expect-error Wrappers must preserve the required name.
export const wrappedProgressInvalid = <ProgressWrapper value={5} />;
export const scrollRegion: ScrollAreaProps = { 'aria-label': 'Updates' };
export const scrollArea = <ScrollArea {...scrollRegion}>Content</ScrollArea>;
export const referencedScrollArea = <ScrollArea aria-labelledby="updates">Content</ScrollArea>;
// @ts-expect-error ScrollArea requires a name in shipped declarations.
export const unnamedScrollArea = <ScrollArea />;
// @ts-expect-error A ScrollArea must have a single naming source.
export const doublyNamedScrollArea = <ScrollArea aria-label="Updates" aria-labelledby="updates" />;
const scrollAreaRoleProps = { 'aria-label': 'Updates', role: 'none' };
// @ts-expect-error A spread cannot override native region semantics.
export const scrollAreaRoleOverride = <ScrollArea {...scrollAreaRoleProps} />;
const scrollAreaFocusProps = { 'aria-label': 'Updates', tabIndex: -1 };
// @ts-expect-error A spread cannot remove the ScrollArea from the Tab order.
export const scrollAreaFocusOverride = <ScrollArea {...scrollAreaFocusProps} />;

export const labelledTable: TableContainerProps = { 'aria-label': 'Team members' };
export const referencedTable: TableContainerProps = { 'aria-labelledby': 'team-caption' };
export const table = <Table.Container {...labelledTable}><Table.Root><Table.Caption id="team-caption">Team</Table.Caption><Table.Header><Table.Row><Table.Head scope="col">Name</Table.Head></Table.Row></Table.Header></Table.Root></Table.Container>;
// @ts-expect-error Table.Container requires a name in shipped declarations.
export const unnamedTable: TableContainerProps = {};
// @ts-expect-error Container focusability is fixed for keyboard scrolling.
export const untabbableTable: TableContainerProps = { 'aria-label': 'x', tabIndex: -1 };
// @ts-expect-error The region role is fixed.
export const tableRoleOverride: TableContainerProps = { 'aria-label': 'x', role: 'none' };
const tableRoleProps = { 'aria-label': 'x', role: 'none' };
// @ts-expect-error Spreads cannot override the region role.
export const tableRoleSpread = <Table.Container {...tableRoleProps} />;
const tableFocusProps = { 'aria-label': 'x', tabIndex: -1 };
// @ts-expect-error Spreads cannot remove the container from the tab order.
export const tableFocusSpread = <Table.Container {...tableFocusProps} />;
export const chartPlot: ChartPlotProps = { 'aria-label': 'Monthly visits line chart' };
export const chartLegendItem: ChartLegendItemProps = { series: '2', children: 'Signups' };
export const chartMarker: ChartMarkerProps = { series: '3', x: 4, y: 5 };
export const chart = <Chart.Root><Chart.Caption>Visits</Chart.Caption><Chart.Description>Visits rose.</Chart.Description><Chart.Plot {...chartPlot}><svg viewBox="0 0 10 10"><Chart.Marker {...chartMarker} /></svg></Chart.Plot><Chart.Legend><Chart.LegendItem {...chartLegendItem} /></Chart.Legend><Chart.Data summary="Show data table"><Table.Container aria-label="Visits data"><Table.Root><Table.Caption>Visits</Table.Caption></Table.Root></Table.Container></Chart.Data></Chart.Root>;
// @ts-expect-error Chart.Plot requires a name in shipped declarations.
export const unnamedChartPlot: ChartPlotProps = {};
// @ts-expect-error Chart.Plot role is fixed in shipped declarations.
export const chartPlotRole: ChartPlotProps = { 'aria-label': 'x', role: 'none' };
// @ts-expect-error Chart.Plot cannot become a tab stop in shipped declarations.
export const chartPlotFocus: ChartPlotProps = { 'aria-label': 'x', tabIndex: 0 };
const chartPlotSpreadProps = { 'aria-label': 'x', role: 'none' };
// @ts-expect-error Spreads cannot override the Chart.Plot image role.
export const chartPlotSpread = <Chart.Plot {...chartPlotSpreadProps} />;
// @ts-expect-error A legend item needs a series so a marker shape identifies it.
export const chartLegendNoSeries: ChartLegendItemProps = { children: 'Signups' };
// @ts-expect-error A legend item needs visible text.
export const chartLegendNoText: ChartLegendItemProps = { series: '1' };
// @ts-expect-error Only series 1 to 6 are defined.
export const chartLegendBadSeries: ChartLegendItemProps = { series: '7', children: 'x' };
// @ts-expect-error A marker needs a series.
export const chartMarkerNoSeries: ChartMarkerProps = {};
// @ts-expect-error The data disclosure needs visible summary text.
export const chartDataNoSummary = <Chart.Data><Table.Container aria-label="x" /></Chart.Data>;
export const chartSeriesStyle: import('@utakata-ui/react').ChartSeriesStyle = getChartSeries('2');
export const chartSeriesLine = <line stroke={chartSeriesStyle.color} strokeDasharray={chartSeriesStyle.dash} />;
export const chartCanvasDash = (element: Element): number[] => readChartTheme(element).series['2'].dash;
// @ts-expect-error Only series 1 to 6 are defined in shipped declarations.
export const chartSeriesUnknown = () => getChartSeries('7');
// @ts-expect-error Canvas values need an element to resolve against.
export const chartThemeNoElement = () => readChartTheme();
// @ts-expect-error CSS dash references are not canvas dash lengths.
export const chartCssDash: number[] = chartSeriesStyle.dash;
export const hrefLink: BreadcrumbLinkProps = { href: '/' };
export const routerLink: BreadcrumbLinkProps = { render: <a href="/docs">Docs</a> };
export const breadcrumb = <Breadcrumb.Root><Breadcrumb.List><Breadcrumb.Item><Breadcrumb.Link {...hrefLink}>Home</Breadcrumb.Link></Breadcrumb.Item><Breadcrumb.Separator /><Breadcrumb.Item><Breadcrumb.Page>Docs</Breadcrumb.Page></Breadcrumb.Item></Breadcrumb.List></Breadcrumb.Root>;
// @ts-expect-error A breadcrumb link needs href or a render element in shipped declarations.
export const breadcrumbNoDestination: BreadcrumbLinkProps = { children: 'Home' };
// @ts-expect-error JSX usage must also provide a destination.
export const breadcrumbNoDestinationJsx = <Breadcrumb.Link>Home</Breadcrumb.Link>;
// @ts-expect-error The current page always uses aria-current="page" in shipped declarations.
export const breadcrumbWrongCurrent: BreadcrumbPageProps = { 'aria-current': 'step' };
const breadcrumbCurrentProps = { 'aria-current': 'step' as const };
// @ts-expect-error Spreads cannot change the current-page marker.
export const breadcrumbCurrentSpread = <Breadcrumb.Page {...breadcrumbCurrentProps} />;
const breadcrumbVisibleProps = { 'aria-hidden': false as const, role: 'presentation' };
// @ts-expect-error Spreads cannot expose decorative separators.
export const breadcrumbSeparatorSpread = <Breadcrumb.Separator {...breadcrumbVisibleProps} />;
const breadcrumbLinkProps = { children: 'Home' };
// @ts-expect-error Spreads cannot create a link without a destination.
export const breadcrumbLinkSpread = <Breadcrumb.Link {...breadcrumbLinkProps} />;
export const carouselSlides: readonly CarouselSlide[] = [{ id: 'one', content: <p>Slide one</p> }, { id: 'two', content: <p>Slide two</p> }];
export const carouselLabels: CarouselLabels = { name: 'Featured articles', roleDescription: 'carousel', viewport: 'Articles', previous: 'Previous', next: 'Next', position: (current, total) => current + ' of ' + total };
export const carouselProps: CarouselProps = { slides: carouselSlides, labels: carouselLabels, dir: 'rtl', p: '1rem' };
function CarouselWrapper(props: CarouselProps) { return <Carousel {...props} />; }
export const carousel = <CarouselWrapper {...carouselProps} />;
// @ts-expect-error A localized label set is required.
export const carouselMissingLabels = <Carousel slides={carouselSlides} />;
// @ts-expect-error Every slide needs a stable identifier.
export const carouselMissingId = <Carousel slides={[{ content: 'Slide' }]} labels={carouselLabels} />;
// @ts-expect-error Position text needs a formatter.
export const carouselInvalidPosition = <Carousel slides={carouselSlides} labels={{ ...carouselLabels, position: '1 of 2' }} />;
const autoplayCarousel = { ...carouselProps, autoplay: true };
// @ts-expect-error Autoplay stays outside the shipped API through spreads and wrappers.
export const carouselAutoplay = <CarouselWrapper {...autoplayCarousel} />;
// @ts-expect-error Labels own the region name, including through spreads.
export const carouselDuplicateLabel = <Carousel {...{ ...carouselProps, 'aria-label': 'Another name' }} />;
export const paginationPage: PaginationLinkProps = { href: '?page=2', isCurrent: true };
export const paginationEnabled: PaginationDirectionProps = { href: '?page=2' };
export const paginationDisabled: PaginationDirectionProps = { disabled: true };
export const pagination = <Pagination.Root aria-label="Result pages"><Pagination.List><Pagination.Item><Pagination.Previous {...paginationDisabled} /></Pagination.Item><Pagination.Item><Pagination.Link {...paginationPage}>1</Pagination.Link></Pagination.Item><Pagination.Item><Pagination.Ellipsis label="More pages" /></Pagination.Item><Pagination.Item><Pagination.Next {...paginationEnabled} /></Pagination.Item></Pagination.List></Pagination.Root>;
// @ts-expect-error Page links need a URL in shipped declarations.
export const paginationNoHref: PaginationLinkProps = { children: '2' };
// @ts-expect-error An enabled Previous/Next needs a URL in shipped declarations.
export const paginationEnabledNoHref: PaginationDirectionProps = {};
// @ts-expect-error A disabled Previous/Next must not keep its URL in shipped declarations.
export const paginationDisabledHref: PaginationDirectionProps = { disabled: true, href: '?' };
// @ts-expect-error The current page is set with isCurrent, not aria-current.
export const paginationRawCurrent: PaginationLinkProps = { href: '?', 'aria-current': 'page' };
const paginationCurrentProps = { href: '?', 'aria-current': 'page' as const };
// @ts-expect-error Spreads cannot set aria-current directly.
export const paginationCurrentSpread = <Pagination.Link {...paginationCurrentProps} />;
const paginationDisabledProps = { href: '?', 'aria-disabled': false as const };
// @ts-expect-error Spreads cannot override the managed disabled state.
export const paginationDisabledSpread = <Pagination.Next {...paginationDisabledProps} />;
function PaginationWrapper(props: PaginationDirectionProps) { return <Pagination.Next {...props} />; }
export const wrappedPagination = <PaginationWrapper href="?page=3" />;
// @ts-expect-error Wrappers must preserve the href/disabled exclusion.
export const wrappedPaginationInvalid = <PaginationWrapper disabled href="?page=3" />;
export const collapsibleProps: CollapsibleRootProps = { defaultOpen: true, disabled: false };
export const collapsible = <Collapsible.Root {...collapsibleProps}><Collapsible.Trigger>Advanced settings</Collapsible.Trigger><Collapsible.Panel keepMounted>Details</Collapsible.Panel></Collapsible.Root>;
// @ts-expect-error className is a string; state functions are not public API in shipped declarations.
export const collapsibleFunctionClass: CollapsibleRootProps = { className: () => 'x' };
// @ts-expect-error Trigger className must be a string in shipped declarations.
export const collapsibleTriggerFunctionClass = <Collapsible.Trigger className={() => 'x'}>Open</Collapsible.Trigger>;
const collapsibleBadProps = { className: () => 'x' };
// @ts-expect-error Spreads cannot pass a state function as className.
export const collapsibleSpreadClass = <Collapsible.Root {...collapsibleBadProps} />;
function CollapsibleWrapper(props: CollapsibleRootProps) { return <Collapsible.Root {...props} />; }
export const wrappedCollapsible = <CollapsibleWrapper defaultOpen />;
// @ts-expect-error Wrappers must preserve the string className contract.
export const wrappedCollapsibleInvalid = <CollapsibleWrapper className={() => 'x'} />;
export const accordionHeader: AccordionHeaderProps = { level: 2 };
export const accordion = <Accordion.Root defaultValue={['a']}><Accordion.Item value="a"><Accordion.Header {...accordionHeader}><Accordion.Trigger>Account</Accordion.Trigger></Accordion.Header><Accordion.Panel>Details</Accordion.Panel></Accordion.Item></Accordion.Root>;
// @ts-expect-error Heading levels are limited to 2-6 in shipped declarations.
export const accordionPageTitleLevel: AccordionHeaderProps = { level: 1 };
// @ts-expect-error Heading levels are limited to 2-6 in JSX in shipped declarations.
export const accordionInvalidLevelJsx = <Accordion.Header level={7} />;
const accordionBadLevel = { level: 1 };
// @ts-expect-error Spreads cannot bypass the heading level contract.
export const accordionLevelSpread = <Accordion.Header {...accordionBadLevel} />;
// @ts-expect-error Accordion className must be a string in shipped declarations.
export const accordionFunctionClass = <Accordion.Root className={() => 'x'} />;
function AccordionHeaderWrapper(props: AccordionHeaderProps) { return <Accordion.Header {...props} />; }
export const wrappedAccordionHeader = <AccordionHeaderWrapper level={4} />;
// @ts-expect-error Wrappers must preserve the heading level contract.
export const wrappedAccordionHeaderInvalid = <AccordionHeaderWrapper level={1} />;
export const tabsUncontrolled: TabsRootProps = { defaultValue: 'profile' };
export const tabsControlled: TabsRootProps = { value: 'profile' };
export const tabs = <Tabs.Root {...tabsUncontrolled}><Tabs.List aria-label="Settings"><Tabs.Tab value="profile">Profile</Tabs.Tab></Tabs.List><Tabs.Panel value="profile">Details</Tabs.Panel></Tabs.Root>;
// @ts-expect-error The initial tab must be explicit in shipped declarations.
export const tabsImplicitInitial: TabsRootProps = {};
// @ts-expect-error value and defaultValue are mutually exclusive in shipped declarations.
export const tabsBoth: TabsRootProps = { value: 'a', defaultValue: 'b' };
// @ts-expect-error JSX usage must also provide the initial tab.
export const tabsImplicitJsx = <Tabs.Root />;
const tabsNoValueProps = { orientation: 'vertical' as const };
// @ts-expect-error Spreads cannot bypass the explicit initial tab.
export const tabsSpreadImplicit = <Tabs.Root {...tabsNoValueProps} />;
function TabsWrapper(props: TabsRootProps) { return <Tabs.Root {...props} />; }
export const wrappedTabs = <TabsWrapper defaultValue="a" />;
// @ts-expect-error Wrappers must preserve the explicit initial tab.
export const wrappedTabsInvalid = <TabsWrapper />;
export const toggleNamedIcon: ToggleProps = { isIconOnly: true, 'aria-label': 'Bold' };
export const toggleReferencedIcon: ToggleProps = { isIconOnly: true, 'aria-labelledby': 'bold-label' };
export const toggle = <Toggle size="sm" variant="outline" defaultPressed>Bold</Toggle>;
export const toggleIcon = <Toggle {...toggleNamedIcon} />;
// @ts-expect-error Icon-only toggles require an explicit name source in shipped declarations.
export const toggleUnnamedIcon: ToggleProps = { isIconOnly: true };
// @ts-expect-error JSX usage must also provide a name for icon-only toggles.
export const toggleUnnamedIconJsx = <Toggle isIconOnly />;
const toggleSquareProps = { isIconOnly: true as const, isSquare: true as const, 'aria-label': 'Bold' };
// @ts-expect-error Toggle has no square variant in shipped declarations.
export const toggleSquare = <Toggle {...toggleSquareProps} />;
// @ts-expect-error Toggle variants are limited to the manifest in shipped declarations.
export const toggleUnsupportedVariant: ToggleProps = { variant: 'solid' };
// @ts-expect-error Toggle sizes are limited to the manifest in shipped declarations.
export const toggleUnsupportedSize: ToggleProps = { size: 'xl' };
const toggleUnnamedProps = { isIconOnly: true as const };
// @ts-expect-error Spreads cannot bypass the required name.
export const toggleSpreadUnnamed = <Toggle {...toggleUnnamedProps} />;
function ToggleWrapper(props: ToggleProps) { return <Toggle {...props} />; }
export const wrappedToggle = <ToggleWrapper isIconOnly aria-label="Bold" />;
// @ts-expect-error Wrappers must preserve the required name contract.
export const wrappedToggleInvalid = <ToggleWrapper isIconOnly />;
export const tooltipText: TooltipPopupProps = { children: 'Copy to clipboard' };
export const tooltip = <Tooltip.Provider><Tooltip.Root><Tooltip.Trigger render={<Button />}>Copy</Tooltip.Trigger><Tooltip.Portal><Tooltip.Positioner><Tooltip.Popup {...tooltipText} /></Tooltip.Positioner></Tooltip.Portal></Tooltip.Root></Tooltip.Provider>;
// @ts-expect-error Tooltips hold plain text; interactive content belongs in Popover.
export const tooltipElementPopup: TooltipPopupProps = { children: <a href="/">Help</a> };
// @ts-expect-error The popup must stay hoverable (WCAG 1.4.13) in shipped declarations.
export const tooltipNonHoverable: TooltipRootProps = { disableHoverablePopup: true };
// @ts-expect-error className is a string, not a Base UI state function, in shipped declarations.
export const tooltipStateClass: TooltipPopupProps = { children: 'x', className: () => 'x' };
// @ts-expect-error JSX usage must also keep the popup hoverable.
export const tooltipNonHoverableJsx = <Tooltip.Root disableHoverablePopup />;
const tooltipWrongMode = { defaultOpen: true, disableHoverablePopup: true };
function TooltipRootWrapper(props: TooltipRootProps) { return <Tooltip.Root {...props} />; }
// @ts-expect-error A spread must keep the popup hoverable.
export const tooltipNonHoverableSpread = <Tooltip.Root {...tooltipWrongMode} />;
// @ts-expect-error A wrapper must keep the popup hoverable.
export const tooltipNonHoverableWrapped = <TooltipRootWrapper disableHoverablePopup />;
const tooltipPopupProps = { children: <a href="/">Help</a> };
// @ts-expect-error Spreads cannot put interactive content into a tooltip.
export const tooltipSpreadElement = <Tooltip.Popup {...tooltipPopupProps} />;
function TooltipWrapper(props: TooltipPopupProps) { return <Tooltip.Popup {...props} />; }
export const wrappedTooltip = <TooltipWrapper>Copy</TooltipWrapper>;
// @ts-expect-error Wrappers must preserve the plain-text contract.
export const wrappedTooltipInvalid = <TooltipWrapper><a href="/">Help</a></TooltipWrapper>;
export const contextMenuPopup: ContextMenuPopupProps = { 'aria-label': 'File actions' };
export const contextMenu = <ContextMenu.Root><ContextMenu.Trigger><Button>File</Button></ContextMenu.Trigger><ContextMenu.Portal><ContextMenu.Positioner><ContextMenu.Popup {...contextMenuPopup}><ContextMenu.Group><ContextMenu.GroupLabel>Document</ContextMenu.GroupLabel><ContextMenu.Item disabled>Delete</ContextMenu.Item></ContextMenu.Group><ContextMenu.Separator /></ContextMenu.Popup></ContextMenu.Positioner></ContextMenu.Portal></ContextMenu.Root>;
export const contextMenuLabelled: ContextMenuPopupProps = { 'aria-labelledby': 'file-heading' };
// @ts-expect-error The menu needs aria-label or aria-labelledby in shipped declarations.
export const contextMenuUnnamed: ContextMenuPopupProps = {};
// @ts-expect-error JSX usage must also name the menu.
export const contextMenuUnnamedJsx = <ContextMenu.Popup />;
const contextMenuUnnamedProps = { className: 'menu' };
// @ts-expect-error Spreads cannot bypass the required name.
export const contextMenuSpreadUnnamed = <ContextMenu.Popup {...contextMenuUnnamedProps} />;
function ContextMenuWrapper(props: ContextMenuPopupProps) { return <ContextMenu.Popup {...props} />; }
export const wrappedContextMenu = <ContextMenuWrapper aria-label="File actions" />;
// @ts-expect-error Wrappers must preserve the required name contract.
export const wrappedContextMenuInvalid = <ContextMenuWrapper />;
// @ts-expect-error className is a string, not a Base UI state function, in shipped declarations.
export const contextMenuStateClass: ContextMenuPopupProps = { 'aria-label': 'x', className: () => 'x' };
export const hoverCardTrigger: HoverCardTriggerProps = { href: '/docs', children: 'Docs' };
export const hoverCardRoot: HoverCardRootProps = { defaultOpen: false };
export const hoverCard = <HoverCard.Root {...hoverCardRoot}><HoverCard.Trigger {...hoverCardTrigger} /><HoverCard.Portal><HoverCard.Positioner><HoverCard.Popup>Preview</HoverCard.Popup><HoverCard.Arrow /></HoverCard.Positioner></HoverCard.Portal></HoverCard.Root>;
// @ts-expect-error The trigger is a link and needs a destination in shipped declarations.
export const hoverCardNoHref: HoverCardTriggerProps = { children: 'Docs' };
// @ts-expect-error JSX usage must also provide href.
export const hoverCardNoHrefJsx = <HoverCard.Trigger>Docs</HoverCard.Trigger>;
const hoverCardNoHrefProps = { children: 'Docs' };
// @ts-expect-error Spreads cannot bypass the required href.
export const hoverCardSpreadNoHref = <HoverCard.Trigger {...hoverCardNoHrefProps} />;
// @ts-expect-error className is a string, not a Base UI state function, in shipped declarations.
export const hoverCardStateClass: HoverCardTriggerProps = { href: '/', className: () => 'x' };
function HoverCardWrapper(props: HoverCardTriggerProps) { return <HoverCard.Trigger {...props} />; }
export const wrappedHoverCard = <HoverCardWrapper href="/docs">Docs</HoverCardWrapper>;
// @ts-expect-error Wrappers must preserve the required href.
export const wrappedHoverCardInvalid = <HoverCardWrapper>Docs</HoverCardWrapper>;
type AlertDialogRootProps = ComponentProps<typeof AlertDialog.Root>;
export const alertDialogRoot: AlertDialogRootProps = { defaultOpen: true };
export const alertDialogPopup: AlertDialogPopupProps = { className: 'confirm' };
export const alertDialog = <AlertDialog.Root {...alertDialogRoot}><AlertDialog.Trigger>Delete</AlertDialog.Trigger><AlertDialog.Portal><AlertDialog.Backdrop /><AlertDialog.Popup {...alertDialogPopup}><AlertDialog.Title>Delete file?</AlertDialog.Title><AlertDialog.Description>This cannot be undone.</AlertDialog.Description><AlertDialog.Close>Cancel</AlertDialog.Close></AlertDialog.Popup></AlertDialog.Portal></AlertDialog.Root>;
// @ts-expect-error Outside-press dismissal is not configurable on AlertDialog in shipped declarations.
export const alertDialogDismissible: AlertDialogRootProps = { disablePointerDismissal: false };
// @ts-expect-error AlertDialog is always modal in shipped declarations.
export const alertDialogNonModal: AlertDialogRootProps = { modal: false };
// @ts-expect-error JSX usage must also keep the dialog modal.
export const alertDialogNonModalJsx = <AlertDialog.Root modal={false} />;
// @ts-expect-error className must be a string, not a state function, in shipped declarations.
export const alertDialogPopupClass: AlertDialogPopupProps = { className: () => 'x' };
const alertDialogUnsafeProps = { modal: false };
// @ts-expect-error Spreads cannot make the dialog non-modal.
export const alertDialogSpreadNonModal = <AlertDialog.Root {...alertDialogUnsafeProps} />;
function AlertDialogWrapper(props: AlertDialogRootProps) { return <AlertDialog.Root {...props} />; }
export const wrappedAlertDialog = <AlertDialogWrapper defaultOpen />;
// @ts-expect-error Wrappers must preserve the modal contract.
export const wrappedAlertDialogInvalid = <AlertDialogWrapper modal={false} />;
export const sheetPopup: SheetPopupProps = { side: 'left', className: 'panel' };
export const sheet = <Sheet.Root><Sheet.Trigger>Open filters</Sheet.Trigger><Sheet.Portal><Sheet.Backdrop /><Sheet.Popup {...sheetPopup}><Sheet.Title>Filters</Sheet.Title><Sheet.Description>Narrow the list.</Sheet.Description><Sheet.Close>Close</Sheet.Close></Sheet.Popup></Sheet.Portal></Sheet.Root>;
export const sheetDefaultSide = <Sheet.Popup><Sheet.Title>Filters</Sheet.Title></Sheet.Popup>;
// @ts-expect-error Sides are limited to the four edges in shipped declarations.
export const sheetInvalidSide: SheetPopupProps = { side: 'center' };
// @ts-expect-error JSX usage must also use a supported side.
export const sheetInvalidSideJsx = <Sheet.Popup side="center" />;
const sheetUnsafeProps = { side: 'center' };
// @ts-expect-error Spreads cannot pass an unsupported side.
export const sheetSpreadSide = <Sheet.Popup {...sheetUnsafeProps} />;
// @ts-expect-error className must be a string, not a state function, in shipped declarations.
export const sheetPopupClass: SheetPopupProps = { className: () => 'x' };
export const menubarNamed: MenubarRootProps = { 'aria-label': 'Application' };
export const menubarLabelled: MenubarRootProps = { 'aria-labelledby': 'app-heading', orientation: 'vertical' };
export const menubar = <DirectionProvider direction="rtl"><Menubar.Root {...menubarNamed}><Menubar.Menu><Menubar.Trigger>File</Menubar.Trigger><Menubar.Portal><Menubar.Positioner sideOffset={4}><Menubar.Popup><Menubar.Item>New</Menubar.Item><Menubar.Separator /><Menubar.SubmenuRoot><Menubar.SubmenuTrigger>Share</Menubar.SubmenuTrigger><Menubar.Portal><Menubar.Positioner><Menubar.Popup><Menubar.Item>Email</Menubar.Item></Menubar.Popup></Menubar.Positioner></Menubar.Portal></Menubar.SubmenuRoot></Menubar.Popup></Menubar.Positioner></Menubar.Portal></Menubar.Menu></Menubar.Root></DirectionProvider>;
// @ts-expect-error The menubar needs aria-label or aria-labelledby in shipped declarations.
export const menubarUnnamed: MenubarRootProps = {};
// @ts-expect-error JSX usage must also name the menubar.
export const menubarUnnamedJsx = <Menubar.Root />;
// @ts-expect-error aria-label and aria-labelledby are mutually exclusive in shipped declarations.
export const menubarBothNames: MenubarRootProps = { 'aria-label': 'a', 'aria-labelledby': 'b' };
// @ts-expect-error Orientation is limited to horizontal and vertical in shipped declarations.
export const menubarOrientation: MenubarRootProps = { 'aria-label': 'a', orientation: 'diagonal' };
// @ts-expect-error className must be a string, not a state function, in shipped declarations.
export const menubarClass: MenubarRootProps = { 'aria-label': 'a', className: () => 'x' };
const menubarUnnamedProps = { orientation: 'vertical' as const };
// @ts-expect-error Spreads cannot bypass the required menubar name.
export const menubarSpreadUnnamed = <Menubar.Root {...menubarUnnamedProps} />;
function MenubarWrapper(props: MenubarRootProps) { return <Menubar.Root {...props} />; }
export const wrappedMenubar = <MenubarWrapper aria-label="Application" />;
// @ts-expect-error Wrappers must preserve the required menubar name.
export const wrappedMenubarInvalid = <MenubarWrapper />;
export const navigationMenuNamed: NavigationMenuRootProps = { 'aria-label': 'Main' };
export const navigationMenuLabelled: NavigationMenuRootProps = { 'aria-labelledby': 'site-heading', orientation: 'vertical' };
export const navigationMenuLink: NavigationMenuLinkProps = { href: '/a', active: true };
export const navigationMenu = <NavigationMenu.Root {...navigationMenuNamed}><NavigationMenu.List><NavigationMenu.Item><NavigationMenu.Link href="/" active>Home</NavigationMenu.Link></NavigationMenu.Item><NavigationMenu.Item value="more"><NavigationMenu.Trigger>More<NavigationMenu.Icon /></NavigationMenu.Trigger><NavigationMenu.Content><NavigationMenu.Link {...navigationMenuLink}>A</NavigationMenu.Link></NavigationMenu.Content></NavigationMenu.Item></NavigationMenu.List><NavigationMenu.Portal><NavigationMenu.Positioner sideOffset={8}><NavigationMenu.Popup><NavigationMenu.Viewport /></NavigationMenu.Popup></NavigationMenu.Positioner></NavigationMenu.Portal></NavigationMenu.Root>;
// @ts-expect-error The navigation needs aria-label or aria-labelledby in shipped declarations.
export const navigationMenuUnnamed: NavigationMenuRootProps = {};
// @ts-expect-error JSX usage must also name the navigation.
export const navigationMenuUnnamedJsx = <NavigationMenu.Root />;
// @ts-expect-error aria-label and aria-labelledby are mutually exclusive in shipped declarations.
export const navigationMenuBothNames: NavigationMenuRootProps = { 'aria-label': 'a', 'aria-labelledby': 'b' };
// @ts-expect-error Orientation is limited to horizontal and vertical in shipped declarations.
export const navigationMenuOrientation: NavigationMenuRootProps = { 'aria-label': 'a', orientation: 'diagonal' };
// @ts-expect-error className must be a string, not a state function, in shipped declarations.
export const navigationMenuClass: NavigationMenuRootProps = { 'aria-label': 'a', className: () => 'x' };
const navigationMenuUnnamedProps = { orientation: 'vertical' as const };
// @ts-expect-error Spreads cannot bypass the required navigation name.
export const navigationMenuSpreadUnnamed = <NavigationMenu.Root {...navigationMenuUnnamedProps} />;
// @ts-expect-error A link needs href or render in shipped declarations.
export const navigationMenuLinkNoDestination: NavigationMenuLinkProps = {};
// @ts-expect-error Mark the current page with active, not aria-current.
export const navigationMenuLinkCurrent: NavigationMenuLinkProps = { href: '/a', 'aria-current': 'page' };
function NavigationMenuWrapper(props: NavigationMenuRootProps) { return <NavigationMenu.Root {...props} />; }
export const wrappedNavigationMenu = <NavigationMenuWrapper aria-label="Main" />;
// @ts-expect-error Wrappers must preserve the required navigation name.
export const wrappedNavigationMenuInvalid = <NavigationMenuWrapper />;
export const sidebarNamed: SidebarRootProps = { 'aria-label': 'Main' };
export const sidebarLabelled: SidebarRootProps = { 'aria-labelledby': 'site-name', closeLabel: 'Close' };
export const sidebarTrigger: SidebarTriggerProps = { isIconOnly: true, 'aria-label': 'Menu' };
export const sidebarLink: SidebarMenuButtonProps = { href: '/', isCurrent: true };
export const sidebar = <Sidebar.Provider defaultOpen mobileBreakpoint={640}><Sidebar.Trigger {...sidebarTrigger}>Menu</Sidebar.Trigger><Sidebar.Root {...sidebarNamed}><Sidebar.Content><Sidebar.Group><Sidebar.GroupLabel>Project</Sidebar.GroupLabel><Sidebar.Menu><Sidebar.MenuItem><Sidebar.MenuButton {...sidebarLink}>Overview</Sidebar.MenuButton></Sidebar.MenuItem></Sidebar.Menu></Sidebar.Group></Sidebar.Content></Sidebar.Root></Sidebar.Provider>;
// @ts-expect-error The sidebar landmark needs aria-label or aria-labelledby in shipped declarations.
export const sidebarUnnamed: SidebarRootProps = {};
// @ts-expect-error JSX usage must also name the sidebar.
export const sidebarUnnamedJsx = <Sidebar.Root />;
// @ts-expect-error aria-label and aria-labelledby are mutually exclusive in shipped declarations.
export const sidebarBothNames: SidebarRootProps = { 'aria-label': 'a', 'aria-labelledby': 'b' };
const sidebarUnnamedProps = { closeLabel: 'Close' };
// @ts-expect-error Spreads cannot bypass the required sidebar name.
export const sidebarSpreadUnnamed = <Sidebar.Root {...sidebarUnnamedProps} />;
// @ts-expect-error An icon-only trigger needs a name source in shipped declarations.
export const sidebarIconTrigger = <Sidebar.Trigger isIconOnly />;
// @ts-expect-error A menu link needs href or render in shipped declarations.
export const sidebarNoDestination: SidebarMenuButtonProps = { isCurrent: true };
// @ts-expect-error aria-current is set through current in shipped declarations.
export const sidebarManualCurrent: SidebarMenuButtonProps = { href: '/', 'aria-current': 'page' };
function SidebarWrapper(props: SidebarRootProps) { return <Sidebar.Root {...props} />; }
export const wrappedSidebar = <SidebarWrapper aria-label="Main" />;
// @ts-expect-error Wrappers must preserve the required sidebar name.
export const wrappedSidebarInvalid = <SidebarWrapper />;
type SheetRootProps = ComponentProps<typeof Sheet.Root>;
export const sheetRoot: SheetRootProps = { defaultOpen: true };
// @ts-expect-error A Sheet is always modal in shipped declarations.
export const sheetNonModal: SheetRootProps = { modal: false };
// @ts-expect-error The trap-focus variant is not available in shipped declarations.
export const sheetTrapFocus: SheetRootProps = { modal: 'trap-focus' };
// @ts-expect-error JSX usage must also keep the sheet modal.
export const sheetNonModalJsx = <Sheet.Root modal={false} />;
const sheetUnsafeRoot = { modal: false };
// @ts-expect-error Spreads cannot make the sheet non-modal.
export const sheetSpreadNonModal = <Sheet.Root {...sheetUnsafeRoot} />;
function SheetRootWrapper(props: SheetRootProps) { return <Sheet.Root {...props} />; }
export const wrappedSheetRoot = <SheetRootWrapper defaultOpen />;
// @ts-expect-error Wrappers must preserve the modal contract.
export const wrappedSheetRootInvalid = <SheetRootWrapper modal={false} />;
function SheetWrapper(props: SheetPopupProps) { return <Sheet.Popup {...props} />; }
export const wrappedSheet = <SheetWrapper side="top" />;
// @ts-expect-error Wrappers must preserve the side contract.
export const wrappedSheetInvalid = <SheetWrapper side="center" />;
export const drawerRoot: DrawerRootProps = { side: 'left', defaultOpen: true };
export const drawerPopup: DrawerPopupProps = { className: 'panel' };
export const drawer = <Drawer.Root side="bottom"><Drawer.Trigger>Open filters</Drawer.Trigger><Drawer.Portal><Drawer.Backdrop /><Drawer.Popup {...drawerPopup}><Drawer.Title>Filters</Drawer.Title><Drawer.Description>Narrow the list.</Drawer.Description><Drawer.Close>Close</Drawer.Close></Drawer.Popup></Drawer.Portal></Drawer.Root>;
export const drawerDefaultSide = <Drawer.Root><Drawer.Portal><Drawer.Popup><Drawer.Title>Filters</Drawer.Title></Drawer.Popup></Drawer.Portal></Drawer.Root>;
// @ts-expect-error Sides are limited to the four edges in shipped declarations.
export const drawerInvalidSide: DrawerRootProps = { side: 'center' };
// @ts-expect-error JSX usage must also use a supported side.
export const drawerInvalidSideJsx = <Drawer.Root side="center" />;
const drawerUnsafeProps = { side: 'center' };
// @ts-expect-error Spreads cannot pass an unsupported side.
export const drawerSpreadSide = <Drawer.Root {...drawerUnsafeProps} />;
// @ts-expect-error A Drawer is always modal in shipped declarations.
export const drawerNonModal: DrawerRootProps = { modal: false };
// @ts-expect-error JSX usage must also keep the drawer modal.
export const drawerNonModalJsx = <Drawer.Root modal={false} />;
const drawerUnsafeRoot = { modal: false };
// @ts-expect-error Spreads cannot make the drawer non-modal.
export const drawerSpreadNonModal = <Drawer.Root {...drawerUnsafeRoot} />;
// @ts-expect-error The swipe direction follows side in shipped declarations.
export const drawerSwipeDirection: DrawerRootProps = { swipeDirection: 'left' };
// @ts-expect-error Snap points are not provided in shipped declarations.
export const drawerSnapPoints: DrawerRootProps = { snapPoints: [0.5, 1] };
// @ts-expect-error className must be a string, not a state function, in shipped declarations.
export const drawerPopupClass: DrawerPopupProps = { className: () => 'x' };
function DrawerRootWrapper(props: DrawerRootProps) { return <Drawer.Root {...props} />; }
export const wrappedDrawerRoot = <DrawerRootWrapper side="top" />;
// @ts-expect-error Wrappers must preserve the modal contract.
export const wrappedDrawerRootInvalid = <DrawerRootWrapper modal={false} />;
// @ts-expect-error Wrappers must preserve the side contract.
export const wrappedDrawerSideInvalid = <DrawerRootWrapper side="center" />;
export const toastTextClose: ToastCloseProps = { children: 'Dismiss' };
export const toastLabelledClose: ToastCloseProps = { 'aria-label': 'Close notification' };
export const toastClose = <Toast.Close {...toastTextClose} />;
// @ts-expect-error An empty Close button has no accessible name in shipped declarations.
export const toastEmptyClose: ToastCloseProps = {};
// @ts-expect-error JSX usage must also provide a name for Close.
export const toastEmptyCloseJsx = <Toast.Close />;
// @ts-expect-error className must be a string, not a state function, in shipped declarations.
export const toastFunctionClass: ToastCloseProps = { children: 'x', className: () => 'x' };
const toastEmptyProps = { id: 'close' };
// @ts-expect-error Spreads cannot create an unnamed Close button.
export const toastSpreadEmptyClose = <Toast.Close {...toastEmptyProps} />;
function ToastCloseWrapper(props: ToastCloseProps) { return <Toast.Close {...props} />; }
export const wrappedToastClose = <ToastCloseWrapper aria-label="Close" />;
const toastById: ToastCloseProps = { 'aria-labelledby': 'close-label', children: <svg aria-hidden="true" /> };
export const toastWrappedById = <ToastCloseWrapper {...toastById} />;
export const toastWrappedText = <ToastCloseWrapper>{'Dismiss'}</ToastCloseWrapper>;
export const toastMixedText = (title: string, count: number) => <><Toast.Close>Close {title}</Toast.Close><ToastCloseWrapper>{count} {title}</ToastCloseWrapper></>;
// @ts-expect-error Text mixed with an element needs an explicit name.
export const toastMixedIcon = <Toast.Close>Close <svg aria-hidden="true" /></Toast.Close>;
// @ts-expect-error A value that may be missing cannot be the only name.
export const toastOptionalText = (title?: string) => <Toast.Close>{title}</Toast.Close>;
// @ts-expect-error An empty array cannot name Close.
export const toastEmptyArray: ToastCloseProps = { children: [] };
// @ts-expect-error Null cannot name Close.
export const toastNullClose = <Toast.Close children={null} />;
// @ts-expect-error Undefined cannot name Close.
export const toastUndefinedClose = <Toast.Close children={undefined} />;
// @ts-expect-error False cannot name Close.
export const toastBooleanClose: ToastCloseProps = { children: false };
const toastEmptyFragment = { children: <></> };
// @ts-expect-error Rich JSX children need an explicit name.
export const toastFragmentClose = <ToastCloseWrapper {...toastEmptyFragment} />;
// @ts-expect-error Wrappers must preserve the required name.
export const wrappedToastCloseInvalid = <ToastCloseWrapper />;
export const toggleGroupNamed: ToggleGroupRootProps = { 'aria-label': 'Format', multiple: true };
export const toggleGroupReferenced: ToggleGroupRootProps = { 'aria-labelledby': 'format' };
export const toggleGroupItem: ToggleGroupItemProps = { value: 'bold', variant: 'outline' };
export const toggleGroup = <ToggleGroup.Root {...toggleGroupNamed}><ToggleGroup.Item {...toggleGroupItem}>Bold</ToggleGroup.Item><ToggleGroup.Item value="italic" isIconOnly aria-label="Italic" /></ToggleGroup.Root>;
// @ts-expect-error The group requires aria-label or aria-labelledby in shipped declarations.
export const toggleGroupUnnamed: ToggleGroupRootProps = { multiple: true };
// @ts-expect-error Only one group name source may be passed in shipped declarations.
export const toggleGroupBothNames: ToggleGroupRootProps = { 'aria-label': 'Format', 'aria-labelledby': 'format' };
// @ts-expect-error Values are arrays in both single and multiple mode in shipped declarations.
export const toggleGroupScalarValue: ToggleGroupRootProps = { 'aria-label': 'x', value: 'a' };
// @ts-expect-error Every item needs a value in shipped declarations.
export const toggleGroupNoValue: ToggleGroupItemProps = { children: 'Bold' };
// @ts-expect-error Icon-only items keep the Toggle name requirement in shipped declarations.
export const toggleGroupUnnamedIcon: ToggleGroupItemProps = { value: 'b', isIconOnly: true };
const toggleGroupSquareProps = { value: 'b', isIconOnly: true as const, isSquare: true as const, 'aria-label': 'Bold' };
// @ts-expect-error ToggleGroup.Item has no square variant in shipped declarations.
export const toggleGroupSquare = <ToggleGroup.Item {...toggleGroupSquareProps} />;
// @ts-expect-error Pressed state belongs to ToggleGroup.Root in shipped declarations.
export const toggleGroupPressedItem: ToggleGroupItemProps = { value: 'b', pressed: true };
// @ts-expect-error JSX usage must also name the group.
export const toggleGroupUnnamedJsx = <ToggleGroup.Root />;
const toggleGroupUnnamedProps = { multiple: true as const };
// @ts-expect-error Spreads cannot bypass the required group name.
export const toggleGroupSpreadUnnamed = <ToggleGroup.Root {...toggleGroupUnnamedProps} />;
function ToggleGroupWrapper(props: ToggleGroupRootProps) { return <ToggleGroup.Root {...props} />; }
export const wrappedToggleGroup = <ToggleGroupWrapper aria-label="Format" />;
// @ts-expect-error Wrappers must preserve the required group name.
export const wrappedToggleGroupInvalid = <ToggleGroupWrapper />;
export const buttonGroupNamed: ButtonGroupProps = { 'aria-label': 'History' };
export const buttonGroupReferenced: ButtonGroupProps = { 'aria-labelledby': 'history', orientation: 'vertical' };
export const buttonGroup = <ButtonGroup {...buttonGroupNamed}><Button>Undo</Button><Button disabled>Redo</Button></ButtonGroup>;
// @ts-expect-error A button group requires aria-label or aria-labelledby in shipped declarations.
export const buttonGroupUnnamed: ButtonGroupProps = {};
// @ts-expect-error Only one group name source may be passed in shipped declarations.
export const buttonGroupBothNames: ButtonGroupProps = { 'aria-label': 'History', 'aria-labelledby': 'history' };
// @ts-expect-error The group role is fixed; toolbar behavior is not provided.
export const buttonGroupToolbar: ButtonGroupProps = { 'aria-label': 'x', role: 'toolbar' };
// @ts-expect-error Orientations are limited to the manifest in shipped declarations.
export const buttonGroupDiagonal: ButtonGroupProps = { 'aria-label': 'x', orientation: 'd' };
// @ts-expect-error JSX usage must also name the group.
export const buttonGroupUnnamedJsx = <ButtonGroup />;
const buttonGroupUnnamedProps = { orientation: 'vertical' as const };
// @ts-expect-error Spreads cannot bypass the required group name.
export const buttonGroupSpreadUnnamed = <ButtonGroup {...buttonGroupUnnamedProps} />;
const buttonGroupRoleProps = { 'aria-label': 'x', role: 'toolbar' };
// @ts-expect-error Spreads cannot change the fixed group role.
export const buttonGroupSpreadRole = <ButtonGroup {...buttonGroupRoleProps} />;
function ButtonGroupWrapper(props: ButtonGroupProps) { return <ButtonGroup {...props} />; }
export const wrappedButtonGroup = <ButtonGroupWrapper aria-label="History" />;
// @ts-expect-error Wrappers must preserve the required group name.
export const wrappedButtonGroupInvalid = <ButtonGroupWrapper />;
export const datePickerProps: DatePickerProps = { label: 'Booking date', value: '2026-11-10', name: 'date' };
export const datePicker = <DatePicker {...datePickerProps} />;
// @ts-expect-error DatePicker requires a visible label.
export const datePickerWithoutLabel = <DatePicker name="date" />;
// @ts-expect-error DatePicker accepts a single ISO date and not a range.
export const datePickerWithRange = <DatePicker label="Date" value={{ from: '2026-11-10' }} />;
// @ts-expect-error DatePicker accepts ISO date strings and not Date objects.
export const datePickerWithDate = <DatePicker label="Date" value={new Date()} />;
export const calendarDay: CalendarDate = '2026-11-10';
export const calendarRange: CalendarRange = { from: '2026-11-10', to: '2026-11-12' };
export const calendarSingleProps: CalendarProps = { 'aria-label': 'Booking date', value: calendarDay, weekStartsOn: 1, minDate: '2026-11-03', isDateDisabled: (date) => date.endsWith('-23') };
export const calendarRangeProps: CalendarProps = { 'aria-labelledby': 'stay', mode: 'range', value: calendarRange, onValueChange: (range) => range.from };
export const calendarMonthProps: CalendarProps = { 'aria-label': 'Month', month: '2026-11', onMonthChange: (month) => month.slice(0, 4) };
export const calendar = <Calendar {...calendarSingleProps} />;
// @ts-expect-error Calendar must be named by aria-label or aria-labelledby in shipped declarations.
export const calendarUnnamed: CalendarProps = { value: '2026-11-10' };
// @ts-expect-error aria-label and aria-labelledby are mutually exclusive in shipped declarations.
export const calendarBothNames: CalendarProps = { 'aria-label': 'x', 'aria-labelledby': 'y' };
// @ts-expect-error Dates are ISO strings, not Date objects, in shipped declarations.
export const calendarDateObject: CalendarProps = { 'aria-label': 'x', value: new Date() };
// @ts-expect-error Dates need the year-month-day shape in shipped declarations.
export const calendarWordDate: CalendarDate = 'tomorrow';
export const calendarRangeAsString: CalendarProps = {
  'aria-label': 'x',
  mode: 'range',
  // @ts-expect-error Range mode requires a { from, to } object in shipped declarations.
  value: '2026-11-10',
};
export const calendarSingleAsRange: CalendarProps = {
  'aria-label': 'x',
  // @ts-expect-error Single mode requires a date string in shipped declarations.
  value: { from: '2026-11-10' },
};
// @ts-expect-error weekStartsOn is limited to 0 through 6 in shipped declarations.
export const calendarBadWeek: CalendarProps = { 'aria-label': 'x', weekStartsOn: 7 };
// @ts-expect-error Month values use the YYYY-MM shape in shipped declarations.
export const calendarBadMonth: CalendarProps = { 'aria-label': 'x', month: 'November' };
// @ts-expect-error JSX usage must also name the calendar.
export const calendarUnnamedJsx = <Calendar />;
const calendarUnnamedSpread = { weekStartsOn: 1 as const };
// @ts-expect-error Spreads cannot bypass the required calendar name.
export const calendarSpreadUnnamed = <Calendar {...calendarUnnamedSpread} />;
function CalendarWrapper(props: CalendarProps) { return <Calendar {...props} />; }
export const wrappedCalendar = <CalendarWrapper aria-label="Booking date" />;
// @ts-expect-error Wrappers must preserve the required calendar name.
export const wrappedCalendarInvalid = <CalendarWrapper />;
export const resizableHandleNamed: ResizableHandleProps = { 'aria-label': 'Resize navigation' };
export const resizableHandleReferenced: ResizableHandleProps = { 'aria-labelledby': 'nav-title' };
export const resizablePanelProps: ResizablePanelProps = { panelId: 'nav', defaultSize: 30, minSize: 20, maxSize: 50 };
export const resizableGroupProps: ResizableGroupProps = { orientation: 'vertical', keyboardStep: 10, onLayoutChange: (layout: Record<string, number>) => void layout };
export const resizable = <Resizable.Group {...resizableGroupProps}><Resizable.Panel {...resizablePanelProps}>Navigation</Resizable.Panel><Resizable.Handle {...resizableHandleNamed} /><Resizable.Panel panelId="main">Main</Resizable.Panel></Resizable.Group>;
// @ts-expect-error Resizable.Handle needs a name in shipped declarations.
export const resizableHandleUnnamed: ResizableHandleProps = {};
// @ts-expect-error Resizable.Handle accepts one name source in shipped declarations.
export const resizableHandleBothNames: ResizableHandleProps = { 'aria-label': 'x', 'aria-labelledby': 'y' };
// @ts-expect-error Resizable.Handle keeps role="separator" in shipped declarations.
export const resizableHandleRole: ResizableHandleProps = { 'aria-label': 'x', role: 'presentation' };
// @ts-expect-error aria-valuenow is derived from the panels in shipped declarations.
export const resizableHandleValue: ResizableHandleProps = { 'aria-label': 'x', 'aria-valuenow': 10 };
// @ts-expect-error Resizable.Panel requires a panelId in shipped declarations.
export const resizablePanelNoId: ResizablePanelProps = {};
// @ts-expect-error Resizable.Group orientation is limited to the manifest in shipped declarations.
export const resizableDiagonal: ResizableGroupProps = { orientation: 'diagonal' };
// @ts-expect-error JSX usage must name the Handle.
export const resizableHandleUnnamedJsx = <Resizable.Handle />;
const resizableHandleUnnamedProps = { className: 'x' };
// @ts-expect-error A props spread must still name the Handle.
export const resizableHandleSpreadUnnamed = <Resizable.Handle {...resizableHandleUnnamedProps} />;
export const inputGroupAddon: InputGroupAddonProps = { align: 'block-end' };
export const inputGroupIconButton: InputGroupButtonProps = { isIconOnly: true, 'aria-label': 'Clear' };
export const inputGroup = <Field.Root><Field.Label>Search</Field.Label><InputGroup.Root><Input type="search" /><InputGroup.Addon {...inputGroupAddon}><InputGroup.Button {...inputGroupIconButton} /></InputGroup.Addon></InputGroup.Root></Field.Root>;
// @ts-expect-error Addon alignments are limited to the manifest in shipped declarations.
export const inputGroupUnsupportedAlign: InputGroupAddonProps = { align: 'center' };
// @ts-expect-error Icon-only addon buttons keep the Button name requirement in shipped declarations.
export const inputGroupUnnamedIcon: InputGroupButtonProps = { isIconOnly: true };
// @ts-expect-error className is a string, not a Base UI state callback, in shipped declarations.
export const inputGroupFunctionClass: InputGroupButtonProps = { className: () => 'x' };
// @ts-expect-error JSX usage must also name icon-only addon buttons.
export const inputGroupUnnamedIconJsx = <InputGroup.Button isIconOnly />;
const inputGroupUnnamedProps = { isIconOnly: true as const };
// @ts-expect-error Spreads cannot bypass the required name.
export const inputGroupSpreadUnnamed = <InputGroup.Button {...inputGroupUnnamedProps} />;
function InputGroupButtonWrapper(props: InputGroupButtonProps) { return <InputGroup.Button {...props} />; }
export const wrappedInputGroupButton = <InputGroupButtonWrapper isIconOnly aria-label="Clear" />;
// @ts-expect-error Wrappers must preserve the required name.
export const wrappedInputGroupButtonInvalid = <InputGroupButtonWrapper isIconOnly />;
export const namedIcon = <Button isIconOnly aria-label="Save" />;
export const referencedIcon = <Button isIconOnly aria-labelledby="save-label" />;
export const normalButton: ButtonProps = { children: 'Save' };
// @ts-expect-error Icon-only buttons must require a name in shipped declarations.
export const missingName = <Button isIconOnly />;
// @ts-expect-error Missing names must also fail through typed object props.
export const missingProps: ButtonProps = { isIconOnly: true };
const unnamedSpread = { isIconOnly: true as const };
// @ts-expect-error Spreading props must not bypass required names.
export const missingSpread = <Button {...unnamedSpread} />;
function Wrapper(props: ButtonProps) { return <Button {...props} />; }
export const wrappedValid = <Wrapper isIconOnly aria-label="Save" />;
// @ts-expect-error Wrappers must preserve the required name contract.
export const wrappedInvalid = <Wrapper isIconOnly />;
export const squareNamed = <Button isIconOnly isSquare size="lg" aria-label="Add" />;
export const squareReferenced = <Button isIconOnly isSquare aria-labelledby="add-label" />;
export const squareProps: ButtonProps = { isIconOnly: true, isSquare: true, 'aria-label': 'Add' };
// @ts-expect-error isSquare requires isIconOnly in shipped declarations.
export const squareWithoutIconOnly = <Button isSquare>Add</Button>;
// @ts-expect-error isSquare without isIconOnly must also fail through typed object props.
export const squareWithoutIconOnlyProps: ButtonProps = { isSquare: true, children: 'Add' };
// @ts-expect-error A square icon-only button still requires a name source.
export const squareUnnamed = <Button isIconOnly isSquare />;
// @ts-expect-error A square icon-only button must require a name through typed object props.
export const squareUnnamedProps: ButtonProps = { isIconOnly: true, isSquare: true };
const squareUnnamedSpread = { isIconOnly: true as const, isSquare: true as const };
// @ts-expect-error Spreads cannot bypass the name required by square icon buttons.
export const squareSpreadUnnamed = <Button {...squareUnnamedSpread} />;
const squareTextSpread = { isSquare: true as const };
// @ts-expect-error Spreads cannot add isSquare to a text button.
export const squareSpreadWithoutIconOnly = <Button {...squareTextSpread}>Add</Button>;
export const wrappedSquareValid = <Wrapper isIconOnly isSquare aria-label="Add" />;
// @ts-expect-error Wrappers must preserve the square icon name requirement.
export const wrappedSquareUnnamed = <Wrapper isIconOnly isSquare />;
// @ts-expect-error Wrappers must preserve that isSquare requires isIconOnly.
export const wrappedSquareWithoutIconOnly = <Wrapper isSquare>Add</Wrapper>;
// @ts-expect-error There is no xs size in shipped declarations.
export const extraSmallButton = <Button size="xs">Save</Button>;
export const secondaryAction = <Button variant="secondary">Edit</Button>;
export const destructiveAction = <Button variant="destructive">Delete account</Button>;
export const linkAction = <Button variant="link">Show details</Button>;
// @ts-expect-error Unsupported designs must fail against the public API.
export const unsupportedVariant = <Button variant="unsupported">Save</Button>;
export const shortcut = <KbdGroup aria-label="Control and K"><Kbd>Ctrl</Kbd><Kbd size="sm">K</Kbd></KbdGroup>;
// @ts-expect-error Kbd sizes are limited to the manifest.
export const unsupportedKbd = <Kbd size="lg">K</Kbd>;
export const divider = <Separator isDecorative={false} orientation="vertical" />;
// @ts-expect-error Separator semantics are controlled by isDecorative.
export const separatorRole = <Separator role="presentation" />;
// @ts-expect-error Decorative separators cannot receive focus.
export const focusableSeparator = <Separator tabIndex={0} />;
// @ts-expect-error Semantic separators are static rather than resizable widgets.
export const focusableSemanticSeparator = <Separator isDecorative={false} tabIndex={0} />;
const focusableDividerProps = { tabIndex: 0 };
// @ts-expect-error Spreads cannot bypass the static separator contract.
export const focusableSeparatorSpread = <Separator {...focusableDividerProps} />;
// @ts-expect-error Editable separators would introduce keyboard focus.
export const editableSeparator = <Separator contentEditable />;
// @ts-expect-error Display-only keys cannot receive keyboard focus.
export const focusableKbd = <Kbd tabIndex={0}>K</Kbd>;
// @ts-expect-error Display-only groups cannot intercept keyboard events.
export const keyboardGroup = <KbdGroup onKeyDown={() => {}}>K</KbdGroup>;
const interactiveKeyProps = { tabIndex: 0, onKeyUp: () => {} };
// @ts-expect-error Spreads cannot bypass the display-only key contract.
export const interactiveKbdSpread = <Kbd {...interactiveKeyProps}>K</Kbd>;
// @ts-expect-error Spreads cannot bypass the display-only group contract.
export const interactiveGroupSpread = <KbdGroup {...interactiveKeyProps}>K</KbdGroup>;
// @ts-expect-error Editable keys would introduce keyboard interaction.
export const editableKbd = <Kbd contentEditable>K</Kbd>;
export const iconButtonProps: IconButtonProps = { icon: <svg aria-hidden="true" />, label: 'Save draft', variant: 'outline', size: 'sm' };
export const iconButton = <IconButton {...iconButtonProps} />;
export const controlledIconButton = <IconButton icon={<svg />} label="Close" onClick={() => {}} disabled />;
function IconButtonWrapper(props: IconButtonProps) { return <IconButton {...props} />; }
export const wrappedIconButton = <IconButtonWrapper icon={<svg />} label="Add" />;
export const textFieldProps: TextFieldProps = { label: 'Email', type: 'email', name: 'email', autoComplete: 'email', required: true, description: <>Used for receipts.</>, errorMessage: 'Enter an address.', size: 'lg', w: '100%' };
export const textField = <TextField {...textFieldProps} />;
const textFieldType: TextFieldType = 'search';
const textFieldRef = createRef<HTMLInputElement>();
export const controlledTextField = <TextField ref={textFieldRef} label="Name" type={textFieldType} value="a" onValueChange={(value: string) => value} onChange={() => {}} />;
export const uncontrolledTextField = <TextField label="City" defaultValue="Kyoto" readOnly disabled id="city" />;
function TextFieldWrapper(props: TextFieldProps) { return <TextField {...props} />; }
export const wrappedTextField = <TextFieldWrapper label="Nickname" placeholder="utakata" maxLength={20} />;
export const textareaFieldProps: TextareaFieldProps = { label: 'Message', name: 'message', rows: 5, maxLength: 500, required: true, description: <>Up to 500 characters.</>, errorMessage: 'Write more.', size: 'lg', w: '100%' };
export const textareaField = <TextareaField {...textareaFieldProps} />;
const textareaFieldRef = createRef<HTMLTextAreaElement>();
export const controlledTextareaField = <TextareaField ref={textareaFieldRef} label="Note" value="a" onValueChange={(value: string) => value} onChange={() => {}} />;
export const uncontrolledTextareaField = <TextareaField label="Address" defaultValue="Kyoto" readOnly disabled id="address" />;
function TextareaFieldWrapper(props: TextareaFieldProps) { return <TextareaField {...props} />; }
export const wrappedTextareaField = <TextareaFieldWrapper label="Comment" placeholder="utakata" />;
export const confirmDialogProps: ConfirmDialogProps = { trigger: <Button variant="outline">Delete file</Button>, title: 'Delete file?', description: 'This cannot be undone.', cancelLabel: 'Cancel', confirmLabel: 'Delete', pendingLabel: 'Deleting…', confirmErrorMessage: (error) => String(error), variant: 'destructive', onConfirm: async () => {} };
export const confirmDialog = <ConfirmDialog {...confirmDialogProps} />;
export const controlledConfirmDialog = <ConfirmDialog open={false} onOpenChange={() => {}} title="Remove member?" description="They lose access." cancelLabel="Keep" confirmLabel="Remove" confirmErrorMessage="Could not remove." onConfirm={() => {}} />;
function ConfirmDialogWrapper(props: ConfirmDialogProps) { return <ConfirmDialog {...props} />; }
export const wrappedConfirmDialog = <ConfirmDialogWrapper trigger={<Button>Discard</Button>} defaultOpen title="Discard draft?" description="Unsaved text is lost." cancelLabel="Keep editing" confirmLabel="Discard" confirmErrorMessage="Could not discard." onConfirm={() => {}} />;
// @ts-expect-error A wrapper preserves the required title.
export const wrappedConfirmDialogInvalid = <ConfirmDialogWrapper trigger={<Button>Discard</Button>} description="Unsaved text is lost." cancelLabel="Keep editing" confirmLabel="Discard" confirmErrorMessage="Could not discard." onConfirm={() => {}} />;
export const linkButtonProps: LinkButtonProps = { href: '/docs', children: 'Read the docs', variant: 'outline', size: 'sm', w: '100%' };
export const linkButton = <LinkButton {...linkButtonProps} />;
export const externalLinkButton = <LinkButton href="https://example.com" target="_blank" rel="noreferrer" download onClick={() => {}}>Example (new tab)</LinkButton>;
export const routedLinkButton = <LinkButton href="/settings" render={(props) => <a {...props} data-router="" />}>Settings</LinkButton>;
export const elementLinkButton = <LinkButton href="/settings" render={<a data-router="" />}>Settings</LinkButton>;
function LinkButtonWrapper(props: LinkButtonProps) { return <LinkButton {...props} />; }
export const wrappedLinkButton = <LinkButtonWrapper href="/" variant="link">Home</LinkButtonWrapper>;
export const actionButtonProps: ActionButtonProps = { label: 'Save draft', startIcon: <svg aria-hidden="true" />, endIcon: '→', variant: 'outline', size: 'sm', 'aria-describedby': 'save-help', w: '100%' };
export const actionButton = <ActionButton {...actionButtonProps} />;
export const controlledActionButton = <ActionButton label="Publish" type="submit" disabled focusableWhenDisabled onClick={() => {}} />;
function ActionButtonWrapper(props: ActionButtonProps) { return <ActionButton {...props} />; }
export const wrappedActionButton = <ActionButtonWrapper label="Next" endIcon="→" />;
export const titledDialogProps: TitledDialogProps = { trigger: <Button variant="outline">Edit profile</Button>, title: 'Edit profile', description: <>Visible to your team.</>, closeLabel: 'Cancel', actions: <Button type="submit" form="profile">Save</Button>, children: <form id="profile" /> };
export const titledDialog = <TitledDialog {...titledDialogProps} />;
export const controlledTitledDialog = <TitledDialog open={false} onOpenChange={(open: boolean) => open} title="Rename file" closeLabel="Close" initialFocus={{ current: null }}><p>Body</p></TitledDialog>;
export const controlledTitledDialogWithTrigger = <TitledDialog open onOpenChange={() => {}} trigger={<Button>Open</Button>} title="Details" closeLabel="Close"><p>Body</p></TitledDialog>;
function TitledDialogWrapper(props: TitledDialogProps) { return <TitledDialog {...props} />; }
export const wrappedTitledDialog = <TitledDialogWrapper trigger={<Button>Help</Button>} defaultOpen title="Help" closeLabel="Close"><p>Body</p></TitledDialogWrapper>;
`,
  );
  run(process.execPath, [
    'node_modules/typescript/bin/tsc',
    '--outDir',
    'build',
    '--strict',
    '--jsx',
    'react-jsx',
    '--module',
    'ESNext',
    '--moduleResolution',
    'Bundler',
    '--target',
    'ES2022',
    'consumer.tsx',
  ]);
  verifyExpectedDiagnostics();
  // Known-invalid control: weakening a required Prop in the shipped declaration
  // must make the negative fixtures stop failing as expected.
  const iconButtonDeclaration = join(
    packageDirectory,
    'dist/components/IconButton.d.ts',
  );
  const iconButtonOriginal = readFileSync(iconButtonDeclaration, 'utf8');
  assert.match(iconButtonOriginal, /\blabel: string;/);
  writeFileSync(
    iconButtonDeclaration,
    iconButtonOriginal.replace(/\blabel: string;/, 'label?: string;'),
  );
  try {
    assert.throws(
      verifyExpectedDiagnostics,
      /IconButton without label/,
      'A weakened IconButton contract must be detected',
    );
  } finally {
    writeFileSync(iconButtonDeclaration, iconButtonOriginal);
  }
  const confirmDialogDeclaration = join(
    packageDirectory,
    'dist/components/ConfirmDialog.d.ts',
  );
  const confirmDialogOriginal = readFileSync(confirmDialogDeclaration, 'utf8');
  assert.match(confirmDialogOriginal, /\btitle: string;/);
  writeFileSync(
    confirmDialogDeclaration,
    confirmDialogOriginal.replace(/\btitle: string;/, 'title?: string;'),
  );
  try {
    assert.throws(
      verifyExpectedDiagnostics,
      /ConfirmDialog without title/,
      'A weakened ConfirmDialog contract must be detected',
    );
  } finally {
    writeFileSync(confirmDialogDeclaration, confirmDialogOriginal);
  }
  // The same control for TextField: an optional label and an accepted
  // aria-describedby must each be caught by their own negative fixtures.
  const textFieldDeclaration = join(
    packageDirectory,
    'dist/components/TextField.d.ts',
  );
  const textFieldOriginal = readFileSync(textFieldDeclaration, 'utf8');
  for (const [pattern, weakened, expected] of [
    [/\blabel: string;/, 'label?: string;', /TextField without label/],
    [
      /'aria-describedby'\?: never;/,
      "'aria-describedby'?: string;",
      /TextField aria-describedby/,
    ],
  ]) {
    assert.match(textFieldOriginal, pattern);
    writeFileSync(
      textFieldDeclaration,
      textFieldOriginal.replace(pattern, weakened),
    );
    try {
      assert.throws(
        verifyExpectedDiagnostics,
        expected,
        `A weakened TextField contract must be detected: ${weakened}`,
      );
    } finally {
      writeFileSync(textFieldDeclaration, textFieldOriginal);
    }
  }
  // The same control for TextareaField.
  const textareaFieldDeclaration = join(
    packageDirectory,
    'dist/components/TextareaField.d.ts',
  );
  const textareaFieldOriginal = readFileSync(textareaFieldDeclaration, 'utf8');
  for (const [pattern, weakened, expected] of [
    [/\blabel: string;/, 'label?: string;', /TextareaField without label/],
    [
      /'aria-describedby'\?: never;/,
      "'aria-describedby'?: string;",
      /TextareaField aria-describedby/,
    ],
  ]) {
    assert.match(textareaFieldOriginal, pattern);
    writeFileSync(
      textareaFieldDeclaration,
      textareaFieldOriginal.replace(pattern, weakened),
    );
    try {
      assert.throws(
        verifyExpectedDiagnostics,
        expected,
        `A weakened TextareaField contract must be detected: ${weakened}`,
      );
    } finally {
      writeFileSync(textareaFieldDeclaration, textareaFieldOriginal);
    }
  }
  // The same control for LinkButton: an optional href and an accepted
  // disabled Prop must each be caught by their own negative fixtures.
  const linkButtonDeclaration = join(
    packageDirectory,
    'dist/components/LinkButton.d.ts',
  );
  const linkButtonOriginal = readFileSync(linkButtonDeclaration, 'utf8');
  for (const [pattern, weakened, expected] of [
    [/\bhref: string;/, 'href?: string;', /LinkButton without href/],
    [/\bdisabled\?: never;/, 'disabled?: boolean;', /LinkButton disabled/],
  ]) {
    assert.match(linkButtonOriginal, pattern);
    writeFileSync(
      linkButtonDeclaration,
      linkButtonOriginal.replace(pattern, weakened),
    );
    try {
      assert.throws(
        verifyExpectedDiagnostics,
        expected,
        `A weakened LinkButton contract must be detected: ${weakened}`,
      );
    } finally {
      writeFileSync(linkButtonDeclaration, linkButtonOriginal);
    }
  }
  // The same control for ActionButton and TitledDialog: weakening a required
  // name or accepting a rejected naming attribute must be caught.
  for (const [file, cases] of [
    [
      'dist/components/ActionButton.d.ts',
      [
        [/\blabel: string;/, 'label?: string;', /ActionButton without label/],
        [
          /'aria-label'\?: never;/,
          "'aria-label'?: string;",
          /ActionButton aria-label/,
        ],
      ],
    ],
    [
      'dist/components/TitledDialog.d.ts',
      [
        [/\btitle: string;/, 'title?: string;', /TitledDialog without title/],
        [
          /\bcloseLabel: string;/,
          'closeLabel?: string;',
          /TitledDialog without closeLabel/,
        ],
      ],
    ],
  ]) {
    const declaration = join(packageDirectory, file);
    const original = readFileSync(declaration, 'utf8');
    for (const [pattern, weakened, expected] of cases) {
      assert.match(original, pattern);
      writeFileSync(declaration, original.replace(pattern, weakened));
      try {
        assert.throws(
          verifyExpectedDiagnostics,
          expected,
          `A weakened contract in ${file} must be detected: ${weakened}`,
        );
      } finally {
        writeFileSync(declaration, original);
      }
    }
  }
  writeFileSync(
    join(directory, 'consumer.mjs'),
    `import assert from 'node:assert/strict';
import { createElement, useLayoutEffect, version } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActionButton, Button, Carousel, ConfirmDialog, LinkButton, Resizable, Sidebar, TextareaField, TextField } from '@utakata-ui/react';
import { componentManifest } from '@utakata-ui/react/manifest';
// Rendering shipped components on the server must not log anything.
const problems = [];
console.error = console.warn = (...values) => problems.push(values.join(' '));
// Known-invalid control: React 18 warns about a layout effect on the server.
renderToStaticMarkup(createElement(() => { useLayoutEffect(() => {}); return null; }));
assert.equal(problems.length, version.startsWith('18.') ? 1 : 0, 'server warning detection');
problems.length = 0;
const action = renderToStaticMarkup(createElement(ActionButton, { label: 'Save draft', startIcon: createElement('svg'), endIcon: '→' }));
assert.match(action, /<button[^>]*class="[^"]*ui-action-button/);
assert.ok(action.includes('<span class="ui-action-button__label">Save draft</span>'));
assert.equal(action.match(/aria-hidden="true"/g)?.length, 2);
assert.doesNotMatch(action, /aria-label=/);
assert.ok(componentManifest);
assert.ok(componentManifest.components.Button.verificationStates.includes('disabled'));
assert.match(renderToStaticMarkup(createElement(Button, null, 'Save')), /Save/);
assert.match(renderToStaticMarkup(createElement(Button, { isIconOnly: true, isSquare: true, 'aria-label': 'Add' }, '+')), /ui-button--square/);
assert.doesNotMatch(renderToStaticMarkup(createElement(Button, { isIconOnly: true, isSquare: true, 'aria-label': 'Add' }, '+')), /issquare=/i);
const carousel = renderToStaticMarkup(createElement(Carousel, {
  slides: [{ id: 'one', content: 'First slide' }, { id: 'two', content: 'Second slide' }],
  labels: { name: 'Featured articles', roleDescription: 'carousel', viewport: 'Slides', previous: 'Previous', next: 'Next', position: (current, total) => current + ' of ' + total },
}));
assert.match(carousel, /aria-label="Featured articles"/);
assert.match(carousel, /role="status">1 of 2/);
assert.match(carousel, /aria-hidden="true">Second slide/);
// The server markup already labels the input; Base UI links the description
// and error with aria-describedby after hydration.
const textField = renderToStaticMarkup(createElement(TextField, { label: 'Email', description: 'Used for receipts.', errorMessage: 'Enter an address.' }));
const textFieldId = /<input[^>]* id="([^"]+)"/.exec(textField)?.[1];
assert.ok(textFieldId);
assert.match(textField, new RegExp('<label[^>]* for="' + textFieldId + '"[^>]*>Email</label>'));
assert.match(textField, /<input[^>]* aria-invalid="true"/);
assert.match(textField, />Enter an address.</);
const textareaField = renderToStaticMarkup(createElement(TextareaField, { label: 'Message', defaultValue: 'line 1\\nline 2', errorMessage: 'Write more.' }));
const textareaFieldId = /<textarea[^>]* id="([^"]+)"/.exec(textareaField)?.[1];
assert.ok(textareaFieldId);
assert.match(textareaField, new RegExp('<label[^>]* for="' + textareaFieldId + '"[^>]*>Message</label>'));
assert.match(textareaField, /<textarea[^>]* aria-invalid="true"/);
assert.match(textareaField, /<textarea[^>]* rows="3"/);
assert.match(textareaField, />Write more.</);
const confirm = renderToStaticMarkup(createElement(ConfirmDialog, {
  trigger: createElement(Button, { variant: 'outline' }, 'Delete file'),
  title: 'Delete file?', description: 'This cannot be undone.', cancelLabel: 'Cancel', confirmLabel: 'Delete', confirmErrorMessage: 'Failed.', onConfirm: () => {},
}));
assert.match(confirm, /<button[^>]*>Delete file/);
const link = renderToStaticMarkup(createElement(LinkButton, { href: '/docs', target: '_blank', rel: 'noreferrer' }, 'Docs (new tab)'));
assert.match(link, /^<a /);
assert.ok(link.includes('href="/docs"'));
assert.match(link, /rel="noreferrer noopener"/);
assert.match(link, /class="ui-button ui-button--solid ui-button--md ui-link-button/);
assert.doesNotMatch(link, /type=|disabled|role=/);
const resizable = renderToStaticMarkup(createElement(Resizable.Group, null,
  createElement(Resizable.Panel, { panelId: 'nav' }, 'Navigation'),
  createElement(Resizable.Handle, { 'aria-label': 'Resize navigation' }),
  createElement(Resizable.Panel, { panelId: 'main' }, 'Main'),
));
assert.match(resizable, /role="separator"/);
const sidebar = renderToStaticMarkup(createElement(Sidebar.Provider, null,
  createElement(Sidebar.Trigger, null, 'Menu'),
  createElement(Sidebar.Root, { 'aria-label': 'Main' },
    createElement(Sidebar.Content, null,
      createElement(Sidebar.Group, null,
        createElement(Sidebar.GroupLabel, null, 'Projects'),
        createElement(Sidebar.Menu, null, createElement(Sidebar.MenuItem, null,
          createElement(Sidebar.MenuButton, { render: createElement('a', { href: '/' }) }, 'Home'))),
      ),
    ),
  ),
));
assert.match(sidebar, />Projects</);
assert.ok(import.meta.resolve('@utakata-ui/react/styles.css').endsWith('.css'));
assert.deepEqual(problems, [], 'server rendering logged errors or warnings');
`,
  );
  run(process.execPath, ['consumer.mjs']);
  // Resolve JS, declarations, manifest and the CSS export through the installed
  // package in a real consumer build, without workspace aliases.
  writeFileSync(
    join(directory, 'index.html'),
    '<html lang="en"><head><title>Consumer</title></head><body><div id="root"></div><script type="module" src="/app.tsx"></script></body></html>',
  );
  writeFileSync(
    join(directory, 'app.tsx'),
    `
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@utakata-ui/react';
import { componentManifest } from '@utakata-ui/react/manifest';
import '@utakata-ui/react/styles.css';
createRoot(document.getElementById('root')!).render(createElement(Button, null, componentManifest.components.Button.description));
`,
  );
  writeFileSync(
    join(directory, 'vite.config.mjs'),
    `
export default {
  build: {
    rolldownOptions: {
      // This generated app calls createRoot: it has no server/client boundary.
      onLog(level, warning, defaultHandler) {
        if (level === 'warn' && warning.code === 'MODULE_LEVEL_DIRECTIVE' && /["']use client["']/.test(warning.message)) return;
        defaultHandler(level, warning);
      }
    }
  }
};
`,
  );
  run(process.execPath, ['node_modules/vite/bin/vite.js', 'build']);
  writeFileSync(join(directory, 'subpaths.mjs'), subpathRuntimeSource);
  verifySubpathTypes();
  run(process.execPath, ['subpaths.mjs']);
  verifyHookOnlyBuild();
  verifyV2Sizing({ directory, run });
  // The published peer range includes React 18. Check the same full positive /
  // negative declaration fixture, SSR and production build against both major
  // versions, using exact versions rather than a floating latest type package.
  run('npm', [
    'install',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--prefer-offline',
    'react@18.3.1',
    'react-dom@18.3.1',
    '@types/react@18.3.31',
    '@types/react-dom@18.3.7',
  ]);
  run(process.execPath, [
    'node_modules/typescript/bin/tsc',
    '--outDir',
    'build',
    '--strict',
    '--jsx',
    'react-jsx',
    '--module',
    'ESNext',
    '--moduleResolution',
    'Bundler',
    '--target',
    'ES2022',
    'consumer.tsx',
  ]);
  verifyExpectedDiagnostics();
  run(process.execPath, ['consumer.mjs']);
  run(process.execPath, ['node_modules/vite/bin/vite.js', 'build']);
  verifySubpathTypes();
  run(process.execPath, ['subpaths.mjs']);
  verifyHookOnlyBuild();
  verifyV2Sizing({ directory, run });
  console.log(
    'Packed declarations / SSR / CSS / manifest / components and hooks subpaths / Vite verified: TypeScript 5.9.3; React 18.3.1 + types 18.3.31; React 19.3.1 + types 19.3.0.',
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
await verifyBundledCli(archive);
