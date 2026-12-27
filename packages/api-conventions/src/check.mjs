import { statSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as defaultRules from './rules.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

const quote = (values) => values.map((value) => `"${value}"`).join(', ');
const isFunction = (prop) =>
  prop.branches.some((branch) => branch.kinds.includes('function'));

const isLiteralOnly = ({ kinds, openString }) =>
  !openString && kinds.every((kind) => kind === 'literal');

function* vocabularyProblems(prop, { vocabulary, semanticOnly }) {
  if (!Object.hasOwn(vocabulary, prop.name)) return;
  const allowed = vocabulary[prop.name];
  const fix = `accept only ${quote(allowed)} (a subset is fine)`;
  const branches = semanticOnly.includes(prop.name)
    ? prop.branches.filter(isLiteralOnly)
    : prop.branches;
  for (const branch of branches) {
    const rejected = branch.literals.filter((item) => !allowed.includes(item));
    // Kinds other than literals ("string", "number", ...) are open types.
    const open = branch.kinds.filter((kind) => kind !== 'literal');
    if (branch.openString) open.push('string');
    for (const value of rejected)
      yield {
        rule: `vocabulary/${prop.name}`,
        value,
        problem: `accepts "${value}", which is not in the vocabulary; ${fix}`,
      };
    for (const value of open)
      yield {
        rule: `vocabulary/${prop.name}`,
        value,
        problem: `accepts any ${value} value; ${fix}`,
      };
  }
}

/** Standard name of a prop that selects a value of another concept. */
function standardByValue(prop, valueAliases) {
  const literals = prop.branches.flatMap((branch) => branch.literals);
  return Object.keys(valueAliases).find((name) => {
    const { names, values } = valueAliases[name];
    return (
      names.includes(prop.name) &&
      literals.some((item) => values.includes(item))
    );
  });
}

const upperFirst = (name) => name[0].toUpperCase() + name.slice(1);
const lowerFirst = (name) => name[0].toLowerCase() + name.slice(1);

const isBoolean = (prop) =>
  prop.branches.some(
    ({ kinds }) =>
      kinds.length > 0 && kinds.every((kind) => kind === 'boolean'),
  );
const isText = (prop) => prop.branches.some(({ openString }) => openString);

/** Whether a standard with `kind` applies to the values the prop takes. */
const takesKind = {
  boolean: isBoolean,
  text: isText,
};

const describeRole = ({ takes, not, example }) =>
  `It takes ${takes}. Not for ${not}. Example: ${example}`;

function findStandard(prop, { standards, valueAliases, platformBooleans }) {
  const byName = Object.keys(standards).find((name) => {
    const { aliases, kind } = standards[name];
    return aliases.includes(prop.name) && (!kind || takesKind[kind](prop));
  });
  return (
    byName ??
    standardByValue(prop, valueAliases) ??
    platformBooleans.find((name) => prop.name === `is${upperFirst(name)}`)
  );
}

function aliasProblem(prop, rules) {
  const standard = findStandard(prop, rules);
  if (!standard) return undefined;
  const role = Object.hasOwn(rules.standards, standard)
    ? describeRole(rules.standards[standard])
    : 'HTML and Base UI already use that name';
  return {
    rule: 'alias',
    value: standard,
    problem: `is another name for "${standard}"; rename it. ${role}`,
  };
}

function booleanProblem(prop, { platformBooleans, negativeWords }) {
  if (!isBoolean(prop) || platformBooleans.includes(prop.name))
    return undefined;
  const [, prefix, state = prop.name] =
    /^(is|has|default)([A-Z].*)$/.exec(prop.name) ?? [];
  const negative = negativeWords.find((word) =>
    new RegExp(`^${word}[A-Z]`).test(lowerFirst(state)),
  );
  if (negative)
    return {
      rule: 'boolean-name',
      value: negative,
      problem: `is a negative boolean ("${negative}"); name the positive state as is<State>`,
    };
  if (prefix === 'is' || prefix === 'default') return undefined;
  return {
    rule: 'boolean-name',
    value: 'missing-is',
    problem: `is a boolean whose name does not say so; rename it to "is<State>", for example "is${upperFirst(state)}"`,
  };
}

/** `errorMessage` is shown now, so a function that builds text is another role. */
function errorProblem(prop) {
  if (prop.name === 'errorMessage' && isFunction(prop))
    return {
      rule: 'error-message',
      value: 'function',
      problem:
        'builds text for a later failure, but "errorMessage" is the text shown now; rename it to "<action>ErrorMessage", for example "confirmErrorMessage" for onConfirm',
    };
  const stem = /^(.+)Error(?:Text)?$/.exec(prop.name)?.[1];
  if (stem && isText(prop))
    return {
      rule: 'error-message',
      value: 'text',
      problem: `is text, but "error" names a caught value; rename it to "${stem}ErrorMessage"`,
    };
}

function nameProblems(prop, rules) {
  const problem =
    aliasProblem(prop, rules) ??
    booleanProblem(prop, rules) ??
    errorProblem(prop);
  return problem ? [problem] : [];
}

function changeProblem(callback, state, hasState) {
  const { parameterCount, firstIsEvent, acceptsState } = callback;
  if (parameterCount === 0)
    return ['missing-value', `receives no argument; pass the new ${state}`];
  if (firstIsEvent)
    return [
      'event-argument',
      `receives an event first; pass the new ${state} first`,
    ];
  if (acceptsState === false)
    return [
      'other-value',
      `receives a first argument that does not match the "${state}" prop; pass the new ${state} first`,
    ];
  if (acceptsState === undefined && hasState)
    return [
      'unresolved-state',
      `cannot be compared with the "${state}" prop; give both a concrete type`,
    ];
}

/** The `<state>` or `is<State>` prop that `on<State>Change` reports. */
function statePropOf(name, propNames) {
  const controlled = lowerFirst(name);
  const prefixed = `is${name}`;
  return !propNames.has(controlled) && propNames.has(prefixed)
    ? prefixed
    : controlled;
}

function* changeProblems(prop, name, propNames) {
  const state = statePropOf(name, propNames);
  const hasState = propNames.has(state);
  if (!hasState)
    yield {
      rule: 'change-callback',
      value: 'missing-state',
      problem: `has no matching "${state}" prop; add it or name the callback after an existing state prop`,
    };
  for (const callback of prop.branches.flatMap((item) => item.callbacks)) {
    const found = changeProblem(callback, state, hasState);
    if (found)
      yield { rule: 'change-callback', value: found[0], problem: found[1] };
  }
}

function* callbackProblems(prop, propNames) {
  if (!/^on[A-Z]/.test(prop.name) || !isFunction(prop)) return;
  if (/[A-Z][^A-Z]*ed$/.test(prop.name))
    yield {
      rule: 'callback-name',
      value: 'past-tense',
      problem: 'is in the past tense; use "on" and the base form of the verb',
    };
  const name = prop.name.match(/^on([A-Z].*)Change$/)?.[1];
  if (name) yield* changeProblems(prop, name, propNames);
}

/**
 * Applies the convention rules to the own props of the inspected components.
 * Returns deduplicated violations sorted by key.
 */
export function findViolations(components, rules = defaultRules) {
  const violations = new Map();
  for (const { component, props } of components) {
    const propNames = new Set(props.map((prop) => prop.name));
    for (const prop of props.filter((item) => item.own))
      for (const { rule, value, problem } of [
        ...vocabularyProblems(prop, rules),
        ...nameProblems(prop, rules),
        ...callbackProblems(prop, propNames),
      ]) {
        const path = `${component}.${prop.name}`;
        const key = `${path}|${rule}|${value}`;
        violations.set(key, {
          key,
          component,
          prop: prop.name,
          rule,
          value,
          message: `${path} ${problem} [${rule}].`,
        });
      }
  }
  return [...violations.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
}

/** Whether `path` names a file inside the repository. */
function repositoryFileExists(path) {
  const file = resolve(repoRoot, path);
  if (isAbsolute(path) || relative(repoRoot, file).startsWith('..'))
    return false;
  return statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
}

function exceptionProblems({ reason, decision }, fileExists) {
  const problems = [];
  if (!reason?.trim()) problems.push('the reason is empty');
  if (!decision?.trim()) problems.push('the decision is empty');
  else if (!fileExists(decision))
    problems.push(`the decision file ${decision} does not exist`);
  return problems;
}

/**
 * Compares violations with the baseline and the registered exceptions. Every
 * returned list must be empty for the check to pass. `baseline` and
 * `previousBaseline` have the shape of baseline.json.
 */
export function evaluate({
  violations,
  baseline,
  previousBaseline,
  exceptions,
  fileExists = repositoryFileExists,
}) {
  const current = new Set(violations.map(({ key }) => key));
  const previous = new Set(previousBaseline.violations);
  const listed = new Set([
    ...baseline.violations,
    ...exceptions.map(({ key }) => key),
  ]);
  return {
    unlisted: violations.filter(({ key }) => !listed.has(key)),
    added: baseline.violations.filter((key) => !previous.has(key)),
    resolved: baseline.violations.filter((key) => !current.has(key)),
    invalidExceptions: exceptions
      .map((item) => ({
        key: item.key,
        problems: exceptionProblems(item, fileExists),
      }))
      .filter(({ problems }) => problems.length > 0),
    staleExceptions: exceptions
      .map(({ key }) => key)
      .filter((key) => !current.has(key)),
  };
}
