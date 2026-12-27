import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluate, findViolations } from './check.mjs';
import {
  aliases,
  booleanPrefixes,
  semanticOnly,
  valueAliases,
  vocabulary,
} from './rules.mjs';

const branch = (kinds, rest = {}) => ({
  kinds,
  literals: [],
  openString: false,
  callbacks: [],
  ...rest,
});
const prop = (name, ...branches) => ({ name, own: true, branches });
const literals = (name, ...values) =>
  prop(name, branch(['literal'], { literals: values }));
const boolean = (name) => prop(name, branch(['boolean']));
const text = (name) => prop(name, branch(['string'], { openString: true }));
const callback = (name, details = {}) =>
  prop(
    name,
    branch(['function'], {
      callbacks: [
        {
          parameterCount: 1,
          firstIsEvent: false,
          acceptsState: undefined,
          ...details,
        },
      ],
    }),
  );
const check = (...props) => findViolations([{ component: 'Sample', props }]);
const keys = (...props) => check(...props).map(({ key }) => key);

describe('convention rules', () => {
  describe.each(Object.entries(vocabulary))('vocabulary/%s', (name, values) => {
    const key = (value) => `Sample.${name}|vocabulary/${name}|${value}`;

    // controlSize is also an alias; only its values are checked here.
    const vocabularyKeys = (...props) =>
      keys(...props).filter((item) => item.includes('|vocabulary/'));

    it('accepts the vocabulary and a subset of it', () => {
      expect(vocabularyKeys(literals(name, ...values))).toEqual([]);
      expect(vocabularyKeys(literals(name, values[0]))).toEqual([]);
    });

    it('rejects other literals', () => {
      expect(vocabularyKeys(literals(name, values[0], 'default'))).toEqual([
        key('default'),
      ]);
    });
  });

  it.each(
    Object.keys(vocabulary).filter((name) => !semanticOnly.includes(name)),
  )('vocabulary/%s: rejects open strings and other types', (name) => {
    const rule = `Sample.${name}|vocabulary/${name}|`;
    expect(keys(text(name))).toContain(`${rule}string`);
    expect(keys(prop(name, branch(['number'])))).toContain(`${rule}number`);
  });

  it('leaves a CSS width alone but checks its semantic branch', () => {
    const length = branch(['number', 'string'], { openString: true });
    const semantic = branch(['literal'], { literals: ['hug', 'full'] });
    expect(keys(prop('width', length))).toEqual([]);
    expect(keys(prop('width', length, semantic))).toEqual([
      'Sample.width|vocabulary/width|full',
    ]);
  });

  it('needs an exception for controlSize and still checks its values', () => {
    const alias = 'Sample.controlSize|alias|size';
    expect(keys(literals('controlSize', 'sm', 'md', 'lg'))).toEqual([alias]);
    expect(keys(literals('controlSize', 'sm', 'huge'))).toEqual([
      alias,
      'Sample.controlSize|vocabulary/controlSize|huge',
    ]);
  });

  it('keeps tone, color and kind apart from variant', () => {
    expect(
      keys(
        literals('variant', 'outline', 'destructive'),
        literals('tone', 'neutral', 'destructive'),
        literals('kind', 'line', 'bar'),
        text('color'),
      ),
    ).toEqual([]);
  });

  it.each(['tone', 'color', 'kind'])(
    'rejects %s when it selects a visual form',
    (name) => {
      expect(keys(literals(name, 'neutral', 'outline'))).toEqual([
        `Sample.${name}|alias|variant`,
      ]);
    },
  );

  it('separates open state changes from lifecycle and action callbacks', () => {
    expect(
      keys(
        boolean('open'),
        callback('onOpenChange', { acceptsState: true }),
        callback('onOpenChangeComplete'),
        callback('onConfirm', { parameterCount: 0 }),
      ),
    ).toEqual([]);
    expect(
      keys(...['onOpen', 'onClose', 'onToggle'].map((name) => callback(name))),
    ).toEqual([
      'Sample.onClose|alias|onOpenChange',
      'Sample.onOpen|alias|onOpenChange',
      'Sample.onToggle|alias|onOpenChange',
    ]);
  });

  it('accepts a two-value size such as Kbd', () => {
    expect(keys(literals('size', 'sm', 'md'))).toEqual([]);
  });

  it.each(
    Object.entries(aliases).flatMap(([standard, names]) =>
      names.map((name) => [name, standard]),
    ),
  )('alias: rejects %s in favor of %s', (name, standard) => {
    expect(keys(text(name))).toContain(`Sample.${name}|alias|${standard}`);
  });

  it('alias: accepts standard names', () => {
    const names = Object.keys(aliases).filter(
      (name) => !Object.hasOwn(vocabulary, name),
    );
    expect(keys(...names.map(text))).toEqual([]);
  });

  it.each(booleanPrefixes)('boolean-name: rejects the prefix %s', (prefix) => {
    expect(keys(boolean(`${prefix}Label`))).toEqual([
      `Sample.${prefix}Label|boolean-name|${prefix}`,
    ]);
  });

  it('boolean-name: accepts positive names and words sharing a prefix', () => {
    expect(
      keys(...['loading', 'disabled', 'issue', 'notify', 'hash'].map(boolean)),
    ).toEqual([]);
  });

  it('boolean-name: ignores functions and mixed types', () => {
    expect(
      keys(
        callback('isDateDisabled'),
        prop('hasLabel', branch(['boolean', 'string'], { openString: true })),
      ),
    ).toEqual([]);
  });

  it('reports a synonym such as isOpen only once', () => {
    expect(keys(boolean('isOpen'))).toEqual(['Sample.isOpen|alias|open']);
  });

  it('callback-name: accepts the base form', () => {
    expect(keys(callback('onConfirm'), callback('once'))).toEqual([]);
  });

  it('callback-name: rejects the past tense', () => {
    expect(keys(callback('onConfirmed'), callback('onItemRemoved'))).toEqual([
      'Sample.onConfirmed|callback-name|past-tense',
      'Sample.onItemRemoved|callback-name|past-tense',
    ]);
  });

  it('callback-name: ignores other names and types', () => {
    expect(keys(callback('oned'), boolean('onSpeed'))).toEqual([]);
  });

  it('change-callback: accepts the new value first', () => {
    expect(
      keys(text('month'), callback('onMonthChange', { acceptsState: true })),
    ).toEqual([]);
  });

  it('change-callback: finds an inherited state prop', () => {
    expect(
      keys(
        { name: 'value', own: false, branches: [] },
        callback('onValueChange', { parameterCount: 2, acceptsState: true }),
      ),
    ).toEqual([]);
  });

  it.each([
    ['event-argument', { firstIsEvent: true, acceptsState: false }],
    ['missing-value', { parameterCount: 0, acceptsState: false }],
    ['other-value', { acceptsState: false }],
    ['unresolved-state', { acceptsState: undefined }],
  ])('change-callback: rejects %s', (value, details) => {
    expect(keys(text('value'), callback('onValueChange', details))).toEqual([
      `Sample.onValueChange|change-callback|${value}`,
    ]);
  });

  it('change-callback: rejects missing-state', () => {
    expect(keys(callback('onLayoutChange'))).toEqual([
      'Sample.onLayoutChange|change-callback|missing-state',
    ]);
  });

  it('ignores inherited props', () => {
    expect(
      keys(
        { ...text('variant'), own: false },
        { ...boolean('isOpen'), own: false },
        { ...callback('onValueChanged'), own: false },
      ),
    ).toEqual([]);
  });

  it('checks every union branch and removes duplicates', () => {
    const bad = branch(['literal'], { literals: ['small'] });
    expect(
      keys(
        prop('size', branch(['literal'], { literals: ['sm'] }), bad, bad),
        prop('isReady', branch(['string']), branch(['boolean'])),
      ),
    ).toEqual([
      'Sample.isReady|boolean-name|is',
      'Sample.size|vocabulary/size|small',
    ]);
  });

  it('explains the component, the prop and the fix', () => {
    const [alias, size] = check(boolean('active'), literals('size', 'small'));
    expect(alias).toMatchObject({
      component: 'Sample',
      prop: 'active',
      rule: 'alias',
      value: 'current',
    });
    expect(alias.message).toContain('Sample.active');
    expect(alias.message).toContain('"current"');
    expect(size.message).toContain('"small"');
    expect(size.message).toContain('"sm", "md", "lg"');
  });
});

describe('README', () => {
  it('lists the names that are aliases only by value', () => {
    const readme = readFileSync(
      resolve(import.meta.dirname, '../README.md'),
      'utf8',
    );
    const code = (items) => items.map((item) => `\`${item}\``).join(' ');
    for (const { names, values } of Object.values(valueAliases))
      expect(readme).toContain(`${code(names)} が ${code(values)} の`);
  });
});

describe('evaluate', () => {
  const violations = check(literals('variant', 'default'), boolean('isOpen'));
  const variant = 'Sample.variant|vocabulary/variant|default';
  const open = 'Sample.isOpen|alias|open';
  const exception = { key: open, reason: 'Because.', decision: 'design.md' };
  const run = (overrides = {}) =>
    evaluate({
      violations,
      baseline: { violations: [variant] },
      previousBaseline: { violations: [variant] },
      exceptions: [exception],
      fileExists: (path) => path === 'design.md',
      ...overrides,
    });
  const passing = {
    unlisted: [],
    added: [],
    resolved: [],
    invalidExceptions: [],
    staleExceptions: [],
  };

  it('passes when every violation is listed', () => {
    expect(run()).toEqual(passing);
  });

  it('reports unlisted violations', () => {
    expect(run({ exceptions: [] }).unlisted.map(({ key }) => key)).toEqual([
      open,
    ]);
  });

  it('reports a new value on a prop that is already in the baseline', () => {
    const result = run({
      violations: check(
        literals('variant', 'default', 'fancy'),
        boolean('isOpen'),
      ),
    });
    expect(result.unlisted.map(({ key }) => key)).toEqual([
      'Sample.variant|vocabulary/variant|fancy',
    ]);
  });

  it('reports entries added to the baseline', () => {
    expect(
      run({ baseline: { violations: [variant, open] }, exceptions: [] }),
    ).toEqual({ ...passing, added: [open] });
  });

  it('allows removing a fixed entry and requires it', () => {
    const fixed = check(boolean('isOpen'));
    expect(run({ violations: fixed })).toEqual({
      ...passing,
      resolved: [variant],
    });
    expect(run({ violations: fixed, baseline: { violations: [] } })).toEqual(
      passing,
    );
  });

  it.each([
    [{ reason: ' ' }, 'the reason is empty'],
    [{ decision: '' }, 'the decision is empty'],
    [{ decision: 'missing.md' }, 'the decision file missing.md does not exist'],
  ])('reports an exception with %o', (change, problem) => {
    expect(run({ exceptions: [{ ...exception, ...change }] })).toEqual({
      ...passing,
      invalidExceptions: [{ key: open, problems: [problem] }],
    });
  });

  it('looks for decision files inside the repository by default', () => {
    const invalid = (decision) =>
      run({
        exceptions: [{ ...exception, decision }],
        fileExists: undefined,
      }).invalidExceptions.length;
    expect(invalid('package.json')).toBe(0);
    expect(invalid('packages')).toBe(1);
    expect(invalid('/etc/hosts')).toBe(1);
  });

  it('reports exceptions without a matching violation', () => {
    const key = 'Sample.isRequired|alias|required';
    expect(run({ exceptions: [exception, { ...exception, key }] })).toEqual({
      ...passing,
      staleExceptions: [key],
    });
  });
});
