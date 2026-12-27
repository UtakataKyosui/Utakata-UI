import { resolve, sep } from 'node:path';
import ts from 'typescript';

const { TypeFlags, SymbolFlags } = ts;
const nullish = TypeFlags.Undefined | TypeFlags.Null | TypeFlags.Void;
const unresolved = TypeFlags.Any | TypeFlags.Unknown | TypeFlags.Never;
const elementMembers = ['type', 'props', 'key'];
const contextMembers = ['Provider', 'Consumer'];
const eventMembers = [
  'type',
  'target',
  'currentTarget',
  'timeStamp',
  'preventDefault',
];

/** @typedef {{ checker: ts.TypeChecker, source: ts.SourceFile, root: string }} Context */

const startsWithCapital = (name) => /^[A-Z]/.test(name);
const membersOf = (type) => (type.isUnion() ? type.types : [type]);
const isPresent = (type) => !(type.flags & nullish);

const isOwn = ({ root }, symbol) =>
  symbol.declarations?.some((declaration) =>
    resolve(declaration.getSourceFile().fileName).startsWith(root),
  ) ?? false;

const typeOf = ({ checker, source }, symbol) =>
  checker.getTypeOfSymbolAtLocation(symbol, source);

const hasAll = ({ checker }, type, names) =>
  names.every((name) => checker.getPropertyOfType(type, name));

/** Replaces a type parameter or deferred type with its constraint. */
function constrained({ checker }, type) {
  const isDeferred =
    type.flags & TypeFlags.Instantiable && !(type.flags & TypeFlags.StringLike);
  if (!isDeferred) return type;
  return checker.getBaseConstraintOfType(type) ?? checker.getUnknownType();
}

const constituents = (context, type) =>
  membersOf(constrained(context, type)).flatMap((member) =>
    constrained(context, member) === member
      ? [member]
      : constituents(context, member),
  );

function returnsNode(context, signature) {
  const returned = constituents(context, signature.getReturnType());
  return (
    returned.every((type) => type.flags & TypeFlags.Null) ||
    returned.some(
      (type) =>
        type.flags & TypeFlags.Any || hasAll(context, type, elementMembers),
    )
  );
}

/**
 * A component is callable and either carries React's `$$typeof` or returns a
 * React element, only null, or any. Contexts are callable in React 19 but
 * are not components; hooks, formatters and classes fail the return test.
 */
function isComponent(context, type) {
  const signatures = type.getCallSignatures();
  if (signatures.length === 0 || hasAll(context, type, contextMembers))
    return false;
  return (
    hasAll(context, type, ['$$typeof']) ||
    signatures.some((signature) => returnsNode(context, signature))
  );
}

/** Class components are not inspected, so exporting one must fail. */
const isClassComponent = (context, type) =>
  type
    .getConstructSignatures()
    .some((signature) =>
      hasAll(context, signature.getReturnType(), ['render', 'props', 'state']),
    );

/** Classes, functions and contexts have members that are not parts. */
const mayHoldParts = (context, type) =>
  type.getCallSignatures().length === 0 &&
  type.getConstructSignatures().length === 0 &&
  !hasAll(context, type, contextMembers);

const isRest = ({ valueDeclaration }) =>
  valueDeclaration !== undefined &&
  ts.isParameter(valueDeclaration) &&
  valueDeclaration.dotDotDotToken !== undefined;

/** Parameter types, with a rest tuple expanded and a rest array as one item. */
function parameterTypes(context, signature) {
  const { checker } = context;
  return signature.parameters.flatMap((parameter) => {
    const type = typeOf(context, parameter);
    if (!isRest(parameter)) return [type];
    if (checker.isTupleType(type)) return [...checker.getTypeArguments(type)];
    return [checker.getIndexTypeOfType(type, ts.IndexKind.Number) ?? type];
  });
}

function isEvent(context, type) {
  const members = constituents(context, type).filter(isPresent);
  return (
    members.length > 0 &&
    members.every((member) => hasAll(context, member, eventMembers))
  );
}

/** Constituents a prop accepts, without undefined; empty when it is banned. */
const acceptedTypes = (context, symbol) =>
  constituents(context, typeOf(context, symbol)).filter(
    (type) => !(type.flags & (TypeFlags.Undefined | TypeFlags.Never)),
  );

const isStringType = (type) =>
  type.isIntersection()
    ? type.types.some(isStringType)
    : Boolean(type.flags & TypeFlags.StringLike) && !type.isStringLiteral();

function kindOf(type) {
  if (type.flags & TypeFlags.BooleanLike) return 'boolean';
  if (type.isStringLiteral()) return 'literal';
  if (type.flags & TypeFlags.NumberLike) return 'number';
  if (isStringType(type)) return 'string';
  return type.getCallSignatures().length > 0 ? 'function' : 'other';
}

/**
 * Types of the state that `on<State>Change` reports, looked up in the same
 * union branch. Null means "no value", which a callback need not report.
 */
function stateTypes(context, callbackName, propsBranch) {
  const state = /^on([A-Z].*)Change$/.exec(callbackName)?.[1];
  if (!state) return [];
  const symbol = context.checker.getPropertyOfType(
    propsBranch,
    state[0].toLowerCase() + state.slice(1),
  );
  return symbol ? acceptedTypes(context, symbol).filter(isPresent) : [];
}

function describeCallback(context, signature, state) {
  const parameters = parameterTypes(context, signature);
  const [first] = parameters;
  const accepts = (type) =>
    first !== undefined && context.checker.isTypeAssignableTo(type, first);
  return {
    parameterCount: parameters.length,
    firstIsEvent: first !== undefined && isEvent(context, first),
    acceptsState: state.length > 0 ? state.every(accepts) : undefined,
  };
}

function describeProp(context, name, types, propsBranch) {
  const { checker } = context;
  const present = types.filter(isPresent);
  const state = stateTypes(context, name, propsBranch);
  return {
    kinds: [...new Set(present.map(kindOf))],
    literals: present
      .filter((type) => type.isStringLiteral())
      .map((type) => type.value),
    openString: present.some(
      (type) =>
        isStringType(type) ||
        checker.isTypeAssignableTo(checker.getStringType(), type),
    ),
    callbacks: present
      .flatMap((type) => type.getCallSignatures())
      .map((signature) => describeCallback(context, signature, state)),
  };
}

/** `Omit<any, K>` is an object whose string index signature is any. */
function isUnresolved({ checker }, type) {
  const index = checker.getIndexTypeOfType(type, ts.IndexKind.String);
  return Boolean(
    type.flags & unresolved || (index && index.flags & TypeFlags.Any),
  );
}

function propsBranches(context, component, signature) {
  const [parameter] = parameterTypes(context, signature);
  if (!parameter) return [];
  const branches = constituents(context, parameter).filter(isPresent);
  if (
    branches.length === 0 ||
    branches.some((branch) => isUnresolved(context, branch))
  )
    throw new Error(
      `Cannot resolve the props of ${component}: ${context.checker.typeToString(parameter)}`,
    );
  return branches;
}

function inspectComponent(context, component, type) {
  const props = new Map();
  const branches = type
    .getCallSignatures()
    .flatMap((signature) => propsBranches(context, component, signature));
  for (const branch of branches)
    for (const symbol of context.checker.getPropertiesOfType(branch)) {
      const types = acceptedTypes(context, symbol);
      if (types.length === 0) continue;
      const { name } = symbol;
      const prop = props.get(name) ?? { name, own: false, branches: [] };
      props.set(name, prop);
      if (!isOwn(context, symbol)) continue;
      prop.own = true;
      prop.branches.push(describeProp(context, name, types, branch));
    }
  return { component, props: [...props.values()] };
}

/** Own capitalised values of the entry, with aliases resolved. */
function publicValues(context, entrySymbol) {
  const { checker } = context;
  return checker
    .getExportsOfModule(entrySymbol)
    .filter(({ name }) => startsWithCapital(name))
    .map((exported) => ({
      name: exported.name,
      symbol:
        exported.flags & SymbolFlags.Alias
          ? checker.getAliasedSymbol(exported)
          : exported,
    }))
    .filter(
      ({ symbol }) =>
        symbol.flags & SymbolFlags.Value && isOwn(context, symbol),
    )
    .map(({ name, symbol }) => ({ name, type: typeOf(context, symbol) }));
}

/** The value itself when it is a component, otherwise its compound parts. */
function componentsOf(context, { name, type }) {
  const isPublicComponent = (value) => {
    if (value.type.flags & TypeFlags.Any)
      throw new Error(`Cannot resolve the type of public value ${value.name}`);
    if (isClassComponent(context, value.type))
      throw new Error(`Cannot inspect the class component ${value.name}`);
    return isComponent(context, value.type);
  };
  if (isPublicComponent({ name, type })) return [{ name, type }];
  if (!mayHoldParts(context, type)) return [];
  return context.checker
    .getPropertiesOfType(type)
    .filter((part) => startsWithCapital(part.name))
    .map((part) => ({
      name: `${name}.${part.name}`,
      type: typeOf(context, part),
    }))
    .filter(isPublicComponent);
}

/**
 * Lists the props of every public component and compound part of `entry`.
 * A prop is own when one of its declarations is under `ownRoot`. Only own
 * declarations are described in `branches`, one per union branch of the props.
 *
 * @param {{ program: ts.Program, entry: string, ownRoot: string }} options
 */
export function inspectPublicProps({ program, entry, ownRoot }) {
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entry);
  const entrySymbol = source && checker.getSymbolAtLocation(source);
  if (!entrySymbol) throw new Error(`Cannot resolve the public entry ${entry}`);

  /** @type {Context} */
  const context = { checker, source, root: `${resolve(ownRoot)}${sep}` };
  const components = publicValues(context, entrySymbol)
    .flatMap((value) => componentsOf(context, value))
    .map(({ name, type }) => inspectComponent(context, name, type));
  if (components.length === 0)
    throw new Error(`No public component found in ${entry}`);
  return components.sort((a, b) => (a.component < b.component ? -1 : 1));
}
