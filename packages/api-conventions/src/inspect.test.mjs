import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { createPublicProgram } from '../../../scripts/public-api-jsdoc.mjs';
import { inspectPublicProps } from './inspect.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');
// Virtual paths inside the repository, so React types resolve normally.
const virtualRoot = join(here, '__virtual__');
const ownRoot = join(virtualRoot, 'own');

const files = {
  'upstream.ts': `
    import type { ReactNode } from 'react';
    export type UpstreamProps = { active?: boolean; month?: string; tone?: 'a' };
    export declare function UpstreamPart(props: UpstreamProps): ReactNode;
  `,
  'own/components.ts': `
    import { createContext, type ForwardRefExoticComponent, type MouseEvent, type ReactElement, type ReactNode } from 'react';
    import { UpstreamPart, type UpstreamProps } from '../upstream.js';

    export declare function Union(props:
      | { mode: 'a'; isOpen?: never }
      | { mode: 'b'; isOpen: boolean }
    ): ReactNode;
    export declare function Mixed(props:
      | (UpstreamProps & { size?: 'sm' })
      | { tone?: 'b' }
    ): ReactElement;
    export declare function Kinds<T extends string>(props: {
      literal?: 'sm' | 'md' | null;
      text?: string;
      open?: 'solid' | (string & {});
      template?: \`x-\${string}\`;
      generic?: T;
      flag?: boolean;
      count?: number;
      predicate?: (date: string) => boolean;
      mixed?: boolean | 'auto';
      node?: ReactNode;
      loose?: any;
      banned?: undefined;
    }): ReactNode;
    export declare function Callbacks(props:
      & { value?: string; open?: boolean; closed?: never; rest?: string; date?: string | null; strict?: string | number | null }
      & {
        onValueChange?: (value: string, details: object) => void;
        onOpenChange?: (event: MouseEvent<HTMLButtonElement>) => void;
        onNativeChange?: (event: globalThis.Event) => void;
        onClosedChange?: (closed: boolean) => void;
        onDateChange?: (date: string) => void;
        onStrictChange?: (strict: string) => void;
        onMissingChange?: (missing: string) => void;
        onRestChange?: (...args: [value: string, reason: string]) => void;
      }
    ): ReactNode;
    export declare function Inherited(
      props: UpstreamProps & { onMonthChange?: (month: string) => void },
    ): ReactNode;
    export declare function StateInOtherBranch(props:
      | { page: number; onPageChange?: (page: number) => void }
      | { page?: never; onPageChange?: (page: number) => void }
    ): ReactNode;

    declare const Exotic: ForwardRefExoticComponent<{ side?: 'top' }>;
    export const Compound = {
      Root: Exotic,
      Part: UpstreamPart,
      Empty: (): null => null,
      helper: () => 'text',
    };

    export class Store { value = 1; static Part: (props: any) => null; }
    export declare function FormatDate(props: any): string;
    export const Context = createContext<string | null>(null);
    export const Labels = { Close: 'Close' };
    export declare function useThing(props: any): null;
    export type OnlyType = { isOpen: boolean };
  `,
  'own/index.ts': `
    export * from './components.js';
    export { UpstreamPart } from '../upstream.js';
  `,
  'own/none.ts': `
    export const Labels = { Close: 'Close' };
    export { UpstreamPart } from '../upstream.js';
  `,
  'own/any.ts': `
    import type { ReactNode } from 'react';
    export const Broken = { Root: (props: any): ReactNode => null };
  `,
  'own/unknown.ts': `
    import type { ReactNode } from 'react';
    export declare function Broken(props: unknown): ReactNode;
  `,
  'own/missing.ts': `
    import type { ReactNode } from 'react';
    import type { Missing } from './does-not-exist.js';
    export declare function Broken(props: Omit<Missing, 'a'> & { b: 1 }): ReactNode;
  `,
  'own/class.ts': `
    import { Component } from 'react';
    export declare class Broken extends Component<{ isOpen?: boolean }> {}
  `,
  'own/value.ts': `
    import { Missing } from './does-not-exist.js';
    export const Broken = Missing;
  `,
};

const texts = new Map(
  Object.entries(files).map(([name, text]) => [join(virtualRoot, name), text]),
);
const options = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true,
  noEmit: true,
  types: [],
};
const host = ts.createCompilerHost(options);
const { fileExists, getSourceFile, readFile, directoryExists } = host;
host.fileExists = (name) => texts.has(name) || fileExists(name);
host.readFile = (name) => texts.get(name) ?? readFile(name);
host.directoryExists = (name) =>
  name.startsWith(virtualRoot) || (directoryExists?.(name) ?? true);
host.getSourceFile = (name, version, ...rest) =>
  texts.has(name)
    ? ts.createSourceFile(name, texts.get(name), version)
    : getSourceFile(name, version, ...rest);
const program = ts.createProgram([...texts.keys()], options, host);

const inspect = (name) =>
  inspectPublicProps({ program, entry: join(ownRoot, name), ownRoot });
const find = (components, component, prop) =>
  components
    .find((item) => item.component === component)
    ?.props.find((item) => item.name === prop);

describe('inspect public props', () => {
  const components = inspect('index.ts');
  const prop = (component, name) => find(components, component, name);

  it('fails when no public component is found', () => {
    expect(() => inspect('none.ts')).toThrow(/No public component found/);
    expect(() => inspect('absent.ts')).toThrow(/Cannot resolve the public/);
  });

  it('fails when component props cannot be resolved', () => {
    expect(() => inspect('any.ts')).toThrow(/props of Broken\.Root: any/);
    expect(() => inspect('unknown.ts')).toThrow(/props of Broken: unknown/);
    expect(() => inspect('missing.ts')).toThrow(/props of Broken:/);
    expect(() => inspect('value.ts')).toThrow(/public value Broken/);
    expect(() => inspect('class.ts')).toThrow(/class component Broken/);
  });

  it('lists components and compound parts but no other values', () => {
    expect(components.map((item) => item.component)).toEqual([
      'Callbacks',
      'Compound.Empty',
      'Compound.Part',
      'Compound.Root',
      'Inherited',
      'Kinds',
      'Mixed',
      'StateInOtherBranch',
      'Union',
    ]);
    expect(prop('Compound.Root', 'side')?.own).toBe(true);
    expect(prop('Compound.Part', 'active')?.own).toBe(false);
  });

  it('finds a prop in only one union branch', () => {
    expect(prop('Union', 'isOpen')?.branches).toEqual([
      { kinds: ['boolean'], literals: [], openString: false, callbacks: [] },
    ]);
    expect(prop('Union', 'mode')?.branches.map((b) => b.literals)).toEqual([
      ['a'],
      ['b'],
    ]);
  });

  it('marks inherited props and describes only own declarations', () => {
    expect(prop('Mixed', 'active')).toEqual({
      name: 'active',
      own: false,
      branches: [],
    });
    expect(prop('Mixed', 'size')?.own).toBe(true);
    expect(prop('Mixed', 'tone')?.branches.map((b) => b.literals)).toEqual([
      ['b'],
    ]);
  });

  it('omits props that accept nothing', () => {
    expect(prop('Kinds', 'banned')).toBeUndefined();
    expect(prop('Callbacks', 'closed')).toBeUndefined();
  });

  it.each([
    ['literal', ['literal'], ['sm', 'md'], false],
    ['text', ['string'], [], true],
    ['open', ['literal', 'string'], ['solid'], true],
    ['template', ['string'], [], true],
    ['generic', ['string'], [], true],
    ['flag', ['boolean'], [], false],
    ['count', ['number'], [], false],
    ['predicate', ['function'], [], false],
    ['mixed', ['boolean', 'literal'], ['auto'], false],
    ['loose', ['other'], [], true],
  ])('classifies %s', (name, kinds, literals, openString) => {
    const [branch] = prop('Kinds', name).branches;
    expect([...branch.kinds].sort()).toEqual(kinds);
    expect(branch.literals).toEqual(literals);
    expect(branch.openString).toBe(openString);
  });

  it.each([
    ['Callbacks', 'onValueChange', 2, false, true],
    ['Callbacks', 'onOpenChange', 1, true, false],
    ['Callbacks', 'onNativeChange', 1, true, undefined],
    ['Callbacks', 'onClosedChange', 1, false, undefined],
    // Null state means no value; other uncovered members still count.
    ['Callbacks', 'onDateChange', 1, false, true],
    ['Callbacks', 'onStrictChange', 1, false, false],
    ['Callbacks', 'onMissingChange', 1, false, undefined],
    ['Callbacks', 'onRestChange', 2, false, true],
    ['Inherited', 'onMonthChange', 1, false, true],
  ])(
    'describes %s.%s',
    (component, name, parameterCount, firstIsEvent, acceptsState) => {
      expect(prop(component, name)?.branches[0].callbacks).toEqual([
        { parameterCount, firstIsEvent, acceptsState },
      ]);
    },
  );

  it('pairs a callback with the state of the same union branch', () => {
    expect(
      prop('StateInOtherBranch', 'onPageChange')?.branches.map(
        (branch) => branch.callbacks[0].acceptsState,
      ),
    ).toEqual([true, undefined]);
  });

  it('inspects the real public entry', { timeout: 60_000 }, () => {
    const sourceRoot = join(repoRoot, 'packages/react/src');
    const real = inspectPublicProps({
      program: createPublicProgram(),
      entry: join(sourceRoot, 'index.ts'),
      ownRoot: sourceRoot,
    });
    const names = real.map((item) => item.component);
    expect(names.length).toBeGreaterThan(200);
    expect(names).toEqual(expect.arrayContaining(['Button', 'Alert.Root']));
    expect(find(real, 'Pagination.Link', 'active')?.own).toBe(true);
    expect(find(real, 'Resizable.Group', 'onLayoutChange')?.own).toBe(true);
  });
});
