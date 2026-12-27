import { resolve, sep } from 'node:path';
import ts from 'typescript';

const { TypeFlags, SymbolFlags } = ts;
const nullish = TypeFlags.Undefined | TypeFlags.Null | TypeFlags.Void;
const unresolved = TypeFlags.Any | TypeFlags.Unknown | TypeFlags.Never;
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
const isAnyOrUnknown = (type) =>
  Boolean(type.flags & (TypeFlags.Any | TypeFlags.Unknown));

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

const isCallable = (type) => type.getCallSignatures().length > 0;

/** Class components are not inspected, so exporting one must fail. */
const isClassComponent = (context, type) =>
  type
    .getConstructSignatures()
    .some((signature) =>
      hasAll(context, signature.getReturnType(), ['render', 'props', 'state']),
    );

/**
 * Classifies a capitalised public value. React treats every capitalised
 * function as a component whatever it returns, so the return type is not
 * considered. Contexts are callable in React 19 but are not components.
 * Anything that cannot be classified throws instead of being skipped.
 */
function classify(context, name, type) {
  if (type.flags & TypeFlags.Any)
    throw new Error(`Cannot resolve the type of public value ${name}`);
  if (isClassComponent(context, type))
    throw new Error(`Cannot inspect the class component ${name}`);
  if (hasAll(context, type, contextMembers)) return 'context';
  if (isCallable(type)) return 'component';
  if (
    type.flags & (TypeFlags.Object | TypeFlags.Intersection) &&
    type.getConstructSignatures().length === 0
  )
    return 'object';
  throw new Error(
    `Cannot classify public value ${name}: ${context.checker.typeToString(type)} is neither a component, a context nor an object of components`,
  );
}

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
  return isCallable(type) ? 'function' : 'other';
}

/** Type of a prop without null and undefined, unless nothing remains. */
function presentType(context, propsBranch, name) {
  const { checker } = context;
  const symbol = checker.getPropertyOfType(propsBranch, name);
  const type = symbol && checker.getNonNullableType(typeOf(context, symbol));
  return type && !(type.flags & TypeFlags.Never) ? [type] : [];
}

/**
 * State types that `on<State>Change` of `propsBranch` may report. The branch's
 * own state prop (`<state>` or `is<State>`) comes first, then its default state prop. Only a branch with
 * neither is compared with the other branches, each kept as its own candidate.
 */
function stateCandidates(context, callbackName, propsBranch, branches) {
  const state = /^on([A-Z].*)Change$/.exec(callbackName)?.[1];
  if (!state) return [];
  const controlled = state[0].toLowerCase() + state.slice(1);
  const stateOf = (branch) =>
    [controlled, `is${state}`, `default${state}`]
      .flatMap((name) => presentType(context, branch, name))
      .slice(0, 1);
  const own = stateOf(propsBranch);
  return own.length > 0 ? own : branches.flatMap(stateOf);
}

/**
 * Whether a callback parameter accepts every value of at least one candidate.
 * Undefined means that the types cannot be compared.
 */
function acceptsState({ checker }, parameter, candidates) {
  if (candidates.length === 0) return undefined;
  if (!parameter) return false;
  if (isAnyOrUnknown(parameter)) return undefined;
  const comparable = candidates.filter((type) => !isAnyOrUnknown(type));
  if (comparable.some((type) => checker.isTypeAssignableTo(type, parameter)))
    return true;
  return comparable.length === candidates.length ? false : undefined;
}

function describeCallback(context, signature, candidates) {
  const parameters = parameterTypes(context, signature);
  const [first] = parameters;
  return {
    parameterCount: parameters.length,
    firstIsEvent: first !== undefined && isEvent(context, first),
    acceptsState: acceptsState(context, first, candidates),
  };
}

function describeProp(context, types, candidates) {
  const { checker } = context;
  const present = types.filter(isPresent);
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
      .map((signature) => describeCallback(context, signature, candidates)),
  };
}

/** `Omit<any, K>` is an object whose string index signature is any. */
function isUnresolved({ checker }, type) {
  const index = checker.getIndexTypeOfType(type, ts.IndexKind.String);
  return Boolean(
    type.flags & unresolved || (index && index.flags & TypeFlags.Any),
  );
}

/** Whether a component could receive `type` as its props. */
function isPropsObject(context, type) {
  if (type.isIntersection())
    return type.types.every((member) => isPropsObject(context, member));
  const { checker } = context;
  return (
    Boolean(type.flags & (TypeFlags.Object | TypeFlags.NonPrimitive)) &&
    !isCallable(type) &&
    !checker.isArrayType(type) &&
    !checker.isTupleType(type)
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
  if (!branches.every((branch) => isPropsObject(context, branch)))
    throw new Error(
      `Cannot inspect ${component} as a component: its first parameter ${context.checker.typeToString(parameter)} is not a props object`,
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
      const candidates = stateCandidates(context, name, branch, branches);
      prop.branches.push(describeProp(context, types, candidates));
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

const partsOf = (context, { name, type }) =>
  context.checker
    .getPropertiesOfType(type)
    .filter((part) => startsWithCapital(part.name))
    .map((part) => ({
      name: `${name}.${part.name}`,
      type: typeOf(context, part),
    }));

/**
 * The value itself when it is a component, and every component among its
 * capitalised members at any depth. `path` holds the types being entered, so
 * a member that refers back to one of them is not entered again. A component
 * exposed under several names is listed under each of them.
 */
function componentsOf(context, value, path = []) {
  const { name, type } = value;
  const kind = classify(context, name, type);
  if (kind === 'context') return [];
  const entered = [...path, type];
  const parts = partsOf(context, value);
  const nested = parts.filter((part) => !entered.includes(part.type));
  const components = nested.flatMap((part) =>
    componentsOf(context, part, entered),
  );
  if (kind === 'component') return [value, ...components];
  if (components.length === 0 && nested.length === parts.length)
    throw new Error(
      `Cannot classify public value ${name}: the object holds no component`,
    );
  return components;
}

/**
 * Lists the props of every public component and compound part of `entry`.
 * Throws when an own capitalised value cannot be classified.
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
