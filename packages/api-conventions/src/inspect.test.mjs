import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { createPublicProgram } from '../../../scripts/public-api-jsdoc.mjs';
import { findViolations } from './check.mjs';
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
      Context: createContext(0),
    };

    // React renders strings, arrays and null, so these are components.
    export declare function Label(props: { loading: boolean }): string;
    export declare function List(props: { rows?: number }): string[];
    export declare function NoProps(): null;

    declare const Root: (props: { children?: ReactNode }) => ReactElement;
    declare const Item: (props: { loading?: boolean }) => ReactElement;
    declare const Sub: (props: { depth?: number }) => ReactElement;
    export const Example = Object.assign(Root, {
      Item: Object.assign(Item, { Sub }),
      Group: { Item },
      Context: createContext(0),
      displayName: 'Example',
    });
    export const ExampleAlias = Example;
    interface CyclicType {
      (props: { size?: 'sm' }): ReactElement;
      Self: CyclicType;
      Nested: { Back: CyclicType; Item: typeof Item };
      Links: { Back: CyclicType };
    }
    export declare const Cyclic: CyclicType;

    export declare function formatDate(date: string): string;
    export const labels = { Close: 'Close' };
    export const Context = createContext<string | null>(null);
    export declare function useThing(props: any): null;
    export type OnlyType = { isOpen: boolean };
  `,
  'own/states.ts': `
    import type { MouseEvent, ReactNode } from 'react';
    import type { UpstreamProps } from '../upstream.js';

    export declare function DefaultMismatch(props:
      | { mode: 'controlled'; value: string; onValueChange: (value: string) => void }
      | { mode: 'uncontrolled'; defaultValue: string; onValueChange: (value: number) => void }
    ): ReactNode;
    export declare function PrefixedState(props:
      | { isCollapsed: boolean; onCollapsedChange?: (isCollapsed: boolean) => void }
      | { isCollapsed: boolean; onCollapsedChange?: (isCollapsed: string) => void }
    ): ReactNode;
    export declare function DefaultMatch(props:
      | { value: string; defaultValue?: never; onValueChange?: (value: string) => void }
      | { value?: undefined; defaultValue?: string; onValueChange?: (value: string) => void }
    ): ReactNode;
    export declare function NeverMismatch(props:
      | { page: number; onPageChange?: (page: number) => void }
      | { page?: never; onPageChange?: (page: string) => void }
    ): ReactNode;
    export declare function NoStateInBranch(props:
      | { mode: 'a'; page: number; onPageChange?: (page: number) => void }
      | { mode: 'b'; onPageChange?: (page: number) => void }
      | { mode: 'c'; onPageChange?: (page: boolean) => void }
    ): ReactNode;
    export declare function InheritedState(props:
      | (UpstreamProps & { onMonthChange?: (month: number) => void })
      | { onMonthChange?: (month: string) => void }
    ): ReactNode;
    export declare function EventArgument(props:
      | { open: boolean; onOpenChange?: (open: boolean) => void }
      | { defaultOpen?: boolean; onOpenChange?: (event: MouseEvent) => void }
    ): ReactNode;
    // Each branch is checked against its own state only.
    export declare function Discriminated(props:
      | { type: 'single'; value?: string; onValueChange?: (value: string) => void }
      | { type: 'multiple'; value?: string[]; onValueChange?: (value: string[]) => void }
    ): ReactNode;
    export declare function DiscriminatedSwapped(props:
      | { type: 'single'; value?: string; onValueChange?: (value: string[]) => void }
      | { type: 'multiple'; value?: string[]; onValueChange?: (value: string[]) => void }
    ): ReactNode;
    // Without its own state, a branch must cover one other branch entirely.
    export declare function OtherStates(props:
      | { type: 'single'; value: string }
      | { type: 'multiple'; value: string[] | number }
      | { type: 'one'; onValueChange?: (value: string) => void }
      | { type: 'part'; onValueChange?: (value: string[]) => void }
    ): ReactNode;
    export declare function Incomparable(props: {
      empty?: null; onEmptyChange?: (empty: string) => void;
      text?: string; onTextChange?: (text: any) => void;
      size?: string; onSizeChange?: (size: unknown) => void;
      loose?: any; onLooseChange?: (loose: string) => void;
    }): ReactNode;
    export declare function Generic<T>(props: {
      value?: T; onValueChange?: (value: T) => void;
      item?: T; onItemChange?: (item: string) => void;
    }): ReactNode;
  `,
  'own/index.ts': `
    export * from './components.js';
    export * from './states.js';
    export { UpstreamPart } from '../upstream.js';
  `,
  'own/none.ts': `
    export const labels = { Close: 'Close' };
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
  'own/string-parameter.ts': `
    export declare function FormatDate(date: string): string;
  `,
  'own/array-parameter.ts': `
    export declare function JoinRows(rows: string[]): string;
  `,
  'own/function-parameter.ts': `
    export declare function RunTask(task: () => void): void;
  `,
  'own/plain-class.ts': `
    export class Store { value = 1; }
  `,
  'own/constant.ts': `
    export const Version = '1.0.0';
  `,
  'own/labels.ts': `
    export const Labels = { close: 'Close' };
  `,
  'own/member.ts': `
    import type { ReactNode } from 'react';
    declare const Root: (props: { size?: 'sm' }) => ReactNode;
    export const Broken = Object.assign(Root, { Version: '1.0.0' });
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

  it.each([
    ['string-parameter', /FormatDate as a component: its first parameter str/],
    ['array-parameter', /JoinRows as a component: .* not a props object/],
    ['function-parameter', /RunTask as a component: .* not a props object/],
    ['plain-class', /classify public value Store: typeof Store is neither/],
    ['constant', /classify public value Version: "1\.0\.0" is neither/],
    ['labels', /classify public value Labels: the object holds no component/],
    ['member', /classify public value Broken\.Version: string is neither/],
  ])('fails on an unclassifiable value: %s', (name, message) => {
    expect(() => inspect(`${name}.ts`)).toThrow(message);
  });

  it('lists components and compound parts but no other values', () => {
    expect(components.map((item) => item.component)).toEqual([
      'Callbacks',
      'Compound.Empty',
      'Compound.Part',
      'Compound.Root',
      'Cyclic',
      'Cyclic.Nested.Item',
      'DefaultMatch',
      'DefaultMismatch',
      'Discriminated',
      'DiscriminatedSwapped',
      'EventArgument',
      'Example',
      'Example.Group.Item',
      'Example.Item',
      'Example.Item.Sub',
      'ExampleAlias',
      'ExampleAlias.Group.Item',
      'ExampleAlias.Item',
      'ExampleAlias.Item.Sub',
      'Generic',
      'Incomparable',
      'Inherited',
      'InheritedState',
      'Kinds',
      'Label',
      'List',
      'Mixed',
      'NeverMismatch',
      'NoProps',
      'NoStateInBranch',
      'OtherStates',
      'PrefixedState',
      'StateInOtherBranch',
      'Union',
    ]);
    expect(prop('Compound.Root', 'side')?.own).toBe(true);
    expect(prop('Compound.Part', 'active')?.own).toBe(false);
    expect(prop('Example', 'children')?.own).toBe(true);
    expect(prop('Example.Item', 'loading')?.own).toBe(true);
    expect(prop('Label', 'loading')?.own).toBe(true);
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

  it.each([
    ['StateInOtherBranch', 'onPageChange', [true, true]],
    ['DefaultMismatch', 'onValueChange', [true, false]],
    ['PrefixedState', 'onCollapsedChange', [true, false]],
    ['DefaultMatch', 'onValueChange', [true, true]],
    ['NeverMismatch', 'onPageChange', [true, false]],
    ['NoStateInBranch', 'onPageChange', [true, true, false]],
    ['InheritedState', 'onMonthChange', [false, true]],
    ['EventArgument', 'onOpenChange', [true, false]],
    ['Discriminated', 'onValueChange', [true, true]],
    ['DiscriminatedSwapped', 'onValueChange', [false, true]],
    ['OtherStates', 'onValueChange', [true, false]],
    ['Incomparable', 'onEmptyChange', [undefined]],
    ['Incomparable', 'onTextChange', [undefined]],
    ['Incomparable', 'onSizeChange', [undefined]],
    ['Incomparable', 'onLooseChange', [undefined]],
    ['Generic', 'onValueChange', [true]],
    ['Generic', 'onItemChange', [false]],
  ])(
    'pairs each union branch of %s.%s with a state',
    (component, name, expected) => {
      expect(
        prop(component, name)?.branches.map(
          (branch) => branch.callbacks[0].acceptsState,
        ),
      ).toEqual(expected);
    },
  );

  it('reports a mismatch in the uncontrolled branch as a violation', () => {
    const keys = findViolations(components).map(({ key }) => key);
    expect(keys).toContain(
      'DefaultMismatch.onValueChange|change-callback|other-value',
    );
    expect(keys.filter((key) => key.startsWith('DefaultMatch.'))).toEqual([]);
    expect(keys).toEqual(
      expect.arrayContaining([
        'Example.Item.loading|boolean-name|missing-is',
        'Label.loading|boolean-name|missing-is',
      ]),
    );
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
    expect(find(real, 'Pagination.Link', 'isCurrent')?.own).toBe(true);
    expect(find(real, 'Resizable.Group', 'onLayoutChange')?.own).toBe(true);
  });
});
