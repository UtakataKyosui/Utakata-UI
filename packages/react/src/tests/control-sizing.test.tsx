import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import {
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
} from '../index.js';

afterEach(cleanup);

// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const fill: ButtonProps = { width: 'fill' };
const lismOnly: ButtonProps = { w: '100%', 'max-w': '20rem', sz: '10rem' };
const maybeFill = (wide: boolean): ButtonProps => ({
  width: wide ? 'fill' : undefined,
});
const flexItem: ButtonProps = { width: 'fill', fx: '1' };
const groupFill: InputGroupButtonProps = { width: 'fill' };
const triggerFill: SidebarTriggerProps = { width: 'fill' };
// @ts-expect-error Only hug and fill are width intents.
const badWidth: ButtonProps = { width: 'full' };
// @ts-expect-error Lism w cannot be combined with width.
const widthAndW: ButtonProps = { width: 'fill', w: '10rem' };
// @ts-expect-error Lism min-w cannot be combined with width.
const widthAndMinW: ButtonProps = { width: 'hug', 'min-w': '10rem' };
// @ts-expect-error Lism max-w cannot be combined with width.
const widthAndMaxW: ButtonProps = { width: 'fill', 'max-w': '10rem' };
// @ts-expect-error Lism sz cannot be combined with width.
const widthAndSz: ButtonProps = { width: 'fill', sz: '10rem' };
// @ts-expect-error Lism min-sz cannot be combined with width.
const widthAndMinSz: ButtonProps = { width: 'fill', 'min-sz': '10rem' };
// @ts-expect-error Lism max-sz cannot be combined with width.
const widthAndMaxSz: ButtonProps = { width: 'fill', 'max-sz': '10rem' };
const legacy = { w: '20rem' };
// @ts-expect-error A spread cannot reintroduce a Lism width.
const spreadWidth = <Button {...legacy} width="fill" />;
// @ts-expect-error A spread cannot reintroduce a Lism width on InputGroup.Button.
const groupSpread = <InputGroup.Button {...legacy} width="fill" />;
// @ts-expect-error A spread cannot reintroduce a Lism width on Sidebar.Trigger.
const triggerSpread = <Sidebar.Trigger {...legacy} width="fill" />;
const squareWidth: ButtonProps = {
  isIconOnly: true,
  'aria-label': 'Add',
  isSquare: true,
  // @ts-expect-error A square target has no width intent.
  width: 'fill',
};
const iconWidth: IconButtonProps = {
  icon: '+',
  label: 'Add',
  // @ts-expect-error IconButton stays square and takes no width.
  width: 'fill',
};
const sized: FieldControlProps = { controlSize: 'lg', size: 20 };
// @ts-expect-error The size steps are sm, md and lg.
const badSize: FieldControlProps = { controlSize: 'xl' };
// @ts-expect-error The native size stays numeric.
const semanticSize: FieldControlProps = { size: 'lg' };
void [
  fill,
  lismOnly,
  maybeFill,
  flexItem,
  groupFill,
  triggerFill,
  badWidth,
  widthAndW,
  widthAndMinW,
  widthAndMaxW,
  widthAndSz,
  widthAndMinSz,
  widthAndMaxSz,
  spreadWidth,
  groupSpread,
  triggerSpread,
  squareWidth,
  iconWidth,
  sized,
  badSize,
  semanticSize,
];

const css = readFileSync(
  resolve(process.cwd(), 'packages/react/src/styles/styles.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = ['sm', 'md', 'lg'].map((size) => `--ui-control-min-${size}`);

describe('control sizing contract', () => {
  it('declares each public control token once, in the root token layer', () => {
    const tokenLayer = css.slice(
      css.indexOf('@layer utakata.tokens {'),
      css.indexOf('@layer utakata.components {'),
    );
    for (const [token, value] of tokens.map(
      (token, index) => [token, ['2rem', '2.75rem', '3rem'][index]] as const,
    )) {
      // Components read the token; redeclaring it would block theme overrides.
      expect(css.match(new RegExp(`${token}\\s*:`, 'g'))).toHaveLength(1);
      expect(tokenLayer).toContain(`${token}: ${value};`);
    }
  });

  it('applies the 24px floor wherever a control token is used', () => {
    const uses = css.match(/[^;{}]*var\(--ui-control-min-[^;]*;/g) ?? [];
    expect(uses.length).toBeGreaterThanOrEqual(9);
    for (const use of uses)
      expect(use).toMatch(/max\(24px, var\(--ui-control-min-(sm|md|lg)\)\);$/);
  });

  it('adds width classes only for fill', () => {
    render(
      <>
        <Button>Hug by default</Button>
        <Button width="hug">Hug</Button>
        <Button width="fill">Fill</Button>
      </>,
    );
    const [plain, hug, filled] = screen.getAllByRole('button');
    expect(plain?.className).toBe(hug?.className);
    expect(hug?.classList.contains('ui-button--fill')).toBe(false);
    expect(filled?.classList.contains('ui-button--fill')).toBe(true);
    expect(filled?.hasAttribute('width')).toBe(false);
  });

  it('passes fill through InputGroup.Button and Sidebar.Trigger', () => {
    render(
      <>
        <InputGroup.Root>
          <InputGroup.Button width="fill">Search</InputGroup.Button>
        </InputGroup.Root>
        <Sidebar.Provider>
          <Sidebar.Trigger width="fill">Menu</Sidebar.Trigger>
        </Sidebar.Provider>
      </>,
    );
    for (const button of screen.getAllByRole('button'))
      expect(button.classList.contains('ui-button--fill')).toBe(true);
  });

  it('keeps the native size attribute and defaults controlSize to md', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Field.Root>
        <Field.Label>Name</Field.Label>
        <Field.Control ref={ref} size={20} />
        <Field.Description>Help</Field.Description>
      </Field.Root>,
    );
    const input = screen.getByRole('textbox', { name: 'Name' });
    expect(input).toBe(ref.current);
    expect(input.getAttribute('size')).toBe('20');
    expect(input.hasAttribute('controlsize')).toBe(false);
    expect(input.classList.contains('ui-field__control--md')).toBe(true);
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('keeps IconButton square at every size', () => {
    render(<IconButton icon="+" label="Add" size="sm" />);
    const button = screen.getByRole('button', { name: 'Add' });
    expect(button.classList.contains('ui-button--square')).toBe(true);
    expect(button.classList.contains('ui-button--sm')).toBe(true);
  });
});
