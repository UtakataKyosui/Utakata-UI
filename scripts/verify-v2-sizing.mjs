import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// #184: the v2 sizing API against the packed package in the consumer
// directory: declarations, SSR, hydration, refs, events and controlled or
// uncontrolled values on the reference screen. jsdom comes from the workspace.
// Its events are synthetic, so this is not keyboard or browser evidence.
const sources = ['v2-reference-fixture.tsx', 'v2-reference.css'];

const types = `import {
  Button,
  type ButtonProps,
  Field,
  type FieldControlProps,
  IconButton,
  type IconButtonProps,
  InputGroup,
  type InputGroupButtonProps,
  Sidebar,
  type SidebarTriggerProps,
} from '@utakata-ui/react';
import { createRef } from 'react';
const buttonRef = createRef<HTMLElement>();
const callbackRef = (element: HTMLElement | null) => void element;
export const valid = (wide: boolean) => <>
  <Button ref={buttonRef} size="sm" width="fill" type="submit" onClick={(event) => event.preventDefault()}>Save</Button>
  <Button width={wide ? 'fill' : undefined} fx="1">Save</Button>
  <Button w="100%" max-w="20rem">Save</Button>
  <IconButton ref={callbackRef} icon="x" label="Edit" size="lg" onClick={() => {}} />
  <Field.Control ref={buttonRef} controlSize="lg" size={20} value="a" onValueChange={(value: string) => value} />
  <Field.Control defaultValue="a" w="10rem" />
  <InputGroup.Button width="fill">Search</InputGroup.Button>
  <Sidebar.Trigger width="hug">Menu</Sidebar.Trigger>
</>;
// @ts-expect-error A numeric width is outside the Button contract.
export const numericWidth: ButtonProps = { width: 320 };
const legacyWidth = { w: '20rem' };
// @ts-expect-error A spread cannot reintroduce a Lism width.
export const conflictingWidth: ButtonProps = { ...legacyWidth, width: 'fill' };
// @ts-expect-error A spread cannot reintroduce a Lism width in JSX.
export const jsxWidth = <Button {...legacyWidth} width="fill">Save</Button>;
// @ts-expect-error InputGroup.Button inherits the exclusivity.
export const groupWidth: InputGroupButtonProps = { ...legacyWidth, width: 'fill' };
// @ts-expect-error Sidebar.Trigger inherits the exclusivity.
export const triggerWidth: SidebarTriggerProps = { ...legacyWidth, width: 'fill' };
// @ts-expect-error A square target has no width intent.
export const squareWidth: ButtonProps = { isIconOnly: true, isSquare: true, 'aria-label': 'Add', width: 'fill' };
// @ts-expect-error IconButton takes no width.
export const iconWidth: IconButtonProps = { icon: 'x', label: 'Add', width: 'fill' };
// @ts-expect-error An icon-only action requires an accessible label.
export const unnamedIcon: IconButtonProps = { icon: 'x' };
// @ts-expect-error The semantic size is controlSize; size stays numeric.
export const htmlSize: FieldControlProps = { size: 'lg' };
// @ts-expect-error The size steps are sm, md and lg.
export const unknownSize: FieldControlProps = { controlSize: 'xl' };
// @ts-expect-error The value callback receives a string.
export const wrongHandler: FieldControlProps = { onValueChange: (value: number) => value };
// @ts-expect-error The ref receives an element, not a string.
export const wrongRef = <Button ref={createRef<string>()}>Save</Button>;
`;

const app = `import { createRef, StrictMode, useState } from 'react';
import { Button, Field, IconButton } from '@utakata-ui/react';
import { V2ReferenceFixture } from './v2-reference-fixture.js';

export const refs = {
  button: createRef<HTMLElement>(),
  icon: createRef<HTMLElement>(),
  uncontrolled: createRef<HTMLElement>(),
  controlled: createRef<HTMLElement>(),
};
export const events: string[] = [];
export const controls: { set?: (value: string) => void } = {};

function Probe() {
  const [value, setValue] = useState('start');
  controls.set = setValue;
  return (
    <form
      aria-label="probe"
      {...{
        onSubmit: (event: { preventDefault(): void }) => {
          event.preventDefault();
          events.push('submit');
        },
      }}
    >
      <Button width="fill" ref={refs.button} type="submit" onClick={() => events.push('button')}>
        Probe submit
      </Button>
      <IconButton ref={refs.icon} icon="x" label="Probe icon" onClick={() => events.push('icon')} />
      <Field.Control
        controlSize="lg"
        size={20}
        ref={refs.uncontrolled}
        name="uncontrolled"
        aria-label="Uncontrolled"
        defaultValue="initial"
        onValueChange={(next) => events.push('uncontrolled:' + next)}
      />
      <Field.Control
        ref={refs.controlled}
        name="controlled"
        aria-label="Controlled"
        value={value}
        onValueChange={(next) => {
          events.push('controlled:' + next);
          // The owner rejects this value to prove the input stays controlled.
          if (next !== 'rejected') setValue(next);
        }}
      />
    </form>
  );
}

export function App({ title = 'server' }: { title?: string }) {
  return (
    <StrictMode>
      <p>{title}</p>
      <V2ReferenceFixture />
      <Probe />
    </StrictMode>
  );
}
`;

const server = `import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { App, refs } from './dist/app.js';
assert.equal(typeof document, 'undefined');
const problems = [];
console.error = console.warn = (...values) => problems.push(values.join(' '));
const html = renderToString(createElement(App));
assert.deepEqual(problems, []);
assert.equal(refs.button.current, null);
assert.match(html, /ui-button--fill/);
assert.match(html, /ui-field__control--lg/);
assert.match(html, /size="20"/);
assert.match(html, /value="initial"/);
assert.match(html, /value="start"/);
writeFileSync(new URL('./server.html', import.meta.url), html);
`;

// argv: the jsdom entry, and "mismatch" for the known-invalid control.
const client = `import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const [jsdomUrl, mode] = process.argv.slice(2);
const { JSDOM } = (await import(jsdomUrl)).default;
const html = readFileSync(new URL('./server.html', import.meta.url), 'utf8');
const dom = new JSDOM('<!doctype html><html lang="ja"><body><div id="root">' + html + '</div></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom;
for (const key of Object.getOwnPropertyNames(window))
  if (!(key in globalThis)) globalThis[key] = window[key];
for (const key of ['window', 'document', 'navigator', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'CustomEvent', 'EventTarget'])
  Object.defineProperty(globalThis, key, { configurable: true, value: key === 'window' ? window : window[key] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const problems = [];
console.error = console.warn = (...values) => problems.push(values.join(' '));
// Imported after the DOM globals exist, as in a browser.
const { act, createElement } = await import('react');
const { hydrateRoot } = await import('react-dom/client');
const { App, refs, events, controls } = await import('./dist/app.js');
const container = window.document.getElementById('root');
const serverInput = container.querySelector('input[name="uncontrolled"]');
let root;
await act(async () => {
  root = hydrateRoot(container, createElement(App, mode === 'mismatch' ? { title: 'client' } : {}), {
    onRecoverableError: (error) => problems.push(String(error)),
  });
});
if (mode === 'mismatch') {
  assert.ok(problems.some((problem) => /hydrat|did not match/i.test(problem)), 'Control: a hydration mismatch must be reported');
  process.exit(0);
}
assert.deepEqual(problems, [], 'hydration');
const input = (name) => container.querySelector('input[name="' + name + '"]');
assert.equal(input('uncontrolled'), serverInput, 'server DOM must be reused');

assert.ok(refs.button.current instanceof window.HTMLButtonElement);
assert.ok(refs.icon.current instanceof window.HTMLButtonElement);
assert.equal(refs.icon.current.getAttribute('aria-label'), 'Probe icon');
assert.equal(refs.uncontrolled.current, serverInput);
assert.equal(refs.controlled.current, input('controlled'));

const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
const type = (element, value) => act(async () => {
  setValue.call(element, value);
  element.dispatchEvent(new window.Event('input', { bubbles: true }));
});
const click = (element) => act(async () => { element.click(); });

await click(refs.button.current);
await click(refs.icon.current);
assert.deepEqual(events.splice(0), ['button', 'submit', 'icon']);

await type(input('uncontrolled'), 'typed');
assert.deepEqual(events.splice(0), ['uncontrolled:typed']);
await act(async () => controls.set('parent'));
assert.equal(input('controlled').value, 'parent', 'controlled value follows its owner');
assert.equal(input('uncontrolled').value, 'typed', 'uncontrolled value survives a rerender');
await type(input('controlled'), 'accepted');
assert.equal(input('controlled').value, 'accepted');
await type(input('controlled'), 'rejected');
assert.equal(input('controlled').value, 'accepted', 'a rejected value is not kept');
assert.deepEqual(events.splice(0), ['controlled:accepted', 'controlled:rejected']);

// The fixture's controlled form and Dialog composition work after hydration.
const settings = input('displayName');
await type(settings, 'Utakata');
await click([...container.querySelectorAll('button')].find((button) => button.textContent === '設定を保存'));
assert.equal(container.querySelector('output').textContent, '設定を保存しました。');
const trigger = container.querySelector('button[aria-label="Akari を編集"]');
await click(trigger);
assert.ok(window.document.querySelector('[role="dialog"]'), 'Dialog opens from the IconButton');
const elements = Object.values(refs).map((ref) => ref.current);
await act(async () => root.unmount());
assert.ok(elements.every(Boolean));
assert.deepEqual(Object.values(refs).map((ref) => ref.current), [null, null, null, null]);
assert.deepEqual(problems, []);
process.exit(0);
`;

export function verifyV2Sizing({ directory, run }) {
  const target = join(directory, 'v2');
  mkdirSync(target, { recursive: true });
  for (const file of sources)
    copyFileSync(
      fileURLToPath(new URL(`../tests/browser/${file}`, import.meta.url)),
      join(target, file),
    );
  for (const [file, source] of [
    ['types.tsx', types],
    ['app.tsx', app],
    ['server.mjs', server],
    ['client.mjs', client],
  ])
    writeFileSync(join(target, file), source);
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
    'v2/types.tsx',
    'v2/app.tsx',
  ]);
  run(process.execPath, [
    'node_modules/vite/bin/vite.js',
    'build',
    '--ssr',
    'v2/app.tsx',
    '--outDir',
    'v2/dist',
    '--emptyOutDir',
  ]);
  run(process.execPath, ['v2/server.mjs']);
  const jsdom = pathToFileURL(
    createRequire(import.meta.url).resolve('jsdom'),
  ).href;
  run(process.execPath, ['v2/client.mjs', jsdom]);
  run(process.execPath, ['v2/client.mjs', jsdom, 'mismatch']);
  console.log('v2 sizing API verified against the packed package.');
}
