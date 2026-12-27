import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = join(repoRoot, 'packages/react');
const sourceRoot = join(packageRoot, 'src');

/**
 * Builds the TypeScript program for the public entry of @utakata-ui/react.
 * `overrides` maps absolute file names to replacement text so tests can prove
 * that a removed comment is detected without touching the working tree.
 */
export function createPublicProgram(overrides = new Map()) {
  const config = ts.readConfigFile(
    join(packageRoot, 'tsconfig.build.json'),
    ts.sys.readFile,
  );
  const parsed = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    packageRoot,
  );
  const host = ts.createCompilerHost(parsed.options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (fileName, languageVersion, ...rest) =>
    overrides.has(resolve(fileName))
      ? ts.createSourceFile(
          fileName,
          overrides.get(resolve(fileName)),
          languageVersion,
        )
      : original(fileName, languageVersion, ...rest);
  return ts.createProgram(parsed.fileNames, parsed.options, host);
}

const ownDeclaration = (symbol) =>
  symbol.declarations?.find((declaration) =>
    declaration.getSourceFile().fileName.startsWith(`${sourceRoot}${sep}`),
  );

/** Package entries whose exports are listed, and the source file of each. */
export const publicEntries = {
  '.': 'index.ts',
  './components': 'components.ts',
  './hooks': 'hooks.ts',
};

/**
 * Lists every symbol exported from the public entries that Utakata-UI declares
 * itself (re-exports of Lism CSS or Base UI declarations are excluded and
 * documented upstream). A declaration re-exported from several entries is one
 * item; `entries` names them. A symbol is documented when its declaration
 * carries a non-empty JSDoc summary that is not just the symbol's own name.
 */
export function inventory(program = createPublicProgram()) {
  const checker = program.getTypeChecker();
  const result = [];
  const listed = new Map();
  const exportsOf = (file) =>
    checker.getExportsOfModule(
      checker.getSymbolAtLocation(
        program.getSourceFile(join(sourceRoot, file)),
      ),
    );
  for (const [entry, exported] of Object.entries(publicEntries).flatMap(
    ([name, file]) => exportsOf(file).map((symbol) => [name, symbol]),
  )) {
    const target =
      exported.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(exported)
        : exported;
    const known = listed
      .get(target)
      ?.find(({ name }) => name === exported.name);
    if (known) {
      known.entries.push(entry);
      continue;
    }
    const declaration = ownDeclaration(target);
    if (!declaration) continue;
    const summary = ts
      .displayPartsToString(target.getDocumentationComment(checker))
      .trim();
    const trivial =
      !summary ||
      summary.replace(/\W/g, '').toLowerCase() === exported.name.toLowerCase();
    const item = {
      name: exported.name,
      entries: [entry],
      kind: target.flags & ts.SymbolFlags.Value ? 'value' : 'type',
      file: declaration.getSourceFile().fileName.slice(repoRoot.length + 1),
      documented: !trivial,
      summary,
      tags: documentationTags(target, checker),
    };
    result.push(item);
    listed.set(target, [...(listed.get(target) ?? []), item]);
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}

export function documentationTags(symbol, checker) {
  return (symbol?.getJsDocTags(checker) ?? []).map((tag) => ({
    name: tag.name,
    text: ts.displayPartsToString(tag.text),
  }));
}

/** Documentation and tags of an object type's property, for example `ButtonProps.size`. */
export function propertyDocumentation(program, exportName, propertyName) {
  const checker = program.getTypeChecker();
  const entry = program.getSourceFile(join(sourceRoot, 'index.ts'));
  const exported = checker
    .getExportsOfModule(checker.getSymbolAtLocation(entry))
    .find((symbol) => symbol.name === exportName);
  const target =
    exported.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(exported)
      : exported;
  const type = checker.getDeclaredTypeOfSymbol(target);
  const property = checker.getPropertyOfType(type, propertyName);
  if (!property) return undefined;
  return {
    summary: ts.displayPartsToString(property.getDocumentationComment(checker)),
    tags: Object.fromEntries(
      property
        .getJsDocTags(checker)
        .map((tag) => [tag.name, ts.displayPartsToString(tag.text)]),
    ),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const items = inventory();
  const missing = items.filter((item) => !item.documented);
  if (process.argv.includes('--json'))
    console.log(JSON.stringify(items, null, 2));
  else
    console.log(
      `${items.length - missing.length}/${items.length} own public exports documented\n${missing.map((item) => `${item.name} (${item.kind}) ${item.file}`).join('\n')}`,
    );
}
