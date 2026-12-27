import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import {
  documentationTags,
  inventory,
  publicEntries,
} from './public-api-jsdoc.mjs';

// Verifies, against the packed npm tarball and without source aliases, that
// the JSDoc written in source survives into the distributed declarations and
// that the documented examples type-check. Type-checking an example does not
// prove its behavior or accessibility.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = join(repoRoot, 'packages/react');
const guidePath = 'dist/USAGE.md';
const supportedTags = new Set([
  'remarks',
  'defaultValue',
  'example',
  'param',
  'returns',
  'deprecated',
  'see',
]);

async function renderGuide(root) {
  const { componentManifest } = await import(
    pathToFileURL(join(root, 'dist/metadata/manifest.js')).href
  );
  const { hookManifest } = await import(
    pathToFileURL(join(root, 'dist/metadata/hooks.js')).href
  );
  const sections = Object.entries(componentManifest.components).map(
    ([name, component]) =>
      [
        `## ${name}`,
        component.composition,
        `**Accessibility**\n\n${component.accessibility}`,
        `\`\`\`tsx\n${component.example}\n\`\`\``,
      ].join('\n\n'),
  );
  const hooks = Object.entries(hookManifest).map(([name, hook]) =>
    [
      `## ${name}`,
      `Hook. Import it from ${hook.entries.map((entry) => `\`${entry}\``).join(' or ')}.`,
      hook.description,
      `**Requires**\n\n${hook.requires}`,
      `**Accessibility**\n\n${hook.accessibility}`,
    ].join('\n\n'),
  );
  const guide = [
    '# Using @utakata-ui/react',
    'See the TypeScript declarations linked from the public exports for Props, defaults, and constraints. Use the composition and accessibility guidance below and verify your finished UI.',
    ...sections,
    ...hooks,
  ];
  return `${guide.join('\n\n')}\n`;
}

export const expectations = [
  { symbol: 'Button', includes: ['action control', 'isIconOnly'] },
  { symbol: 'Dialog', includes: ['Dialog.Title', 'Escape'] },
  { symbol: 'Field', includes: ['Field.Label', 'placeholder'] },
];

function pack(directory) {
  if (!existsSync(join(packageRoot, 'dist/index.d.ts')))
    throw new Error('Build @utakata-ui/react first (pnpm build).');
  execFileSync('pnpm', ['pack', '--pack-destination', directory], {
    cwd: packageRoot,
    stdio: 'ignore',
  });
  const tarball = readdirSync(directory).find((file) => file.endsWith('.tgz'));
  const target = join(directory, 'app/node_modules/@utakata-ui/react');
  mkdirSync(target, { recursive: true });
  execFileSync('tar', [
    '-xzf',
    join(directory, tarball),
    '-C',
    target,
    '--strip-components=1',
  ]);
  for (const dependency of [
    '@base-ui/react',
    'lism-css',
    'react',
    'react-dom',
  ]) {
    const link = join(directory, 'app/node_modules', dependency);
    mkdirSync(dirname(link), { recursive: true });
    symlinkSync(join(packageRoot, 'node_modules', dependency), link);
  }
  symlinkSync(
    join(repoRoot, 'node_modules/@types'),
    join(directory, 'app/node_modules/@types'),
  );
  return join(directory, 'app');
}

function languageService(app, files) {
  const options = {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: [],
  };
  const names = Object.keys(files).map((name) => join(app, name));
  const host = {
    getScriptFileNames: () => names,
    getScriptVersion: () => '1',
    getScriptSnapshot: (name) => {
      const own = files[name.slice(app.length + 1)];
      if (own !== undefined) return ts.ScriptSnapshot.fromString(own);
      const text = ts.sys.readFile(name);
      return text === undefined
        ? undefined
        : ts.ScriptSnapshot.fromString(text);
    },
    getCurrentDirectory: () => app,
    getCompilationSettings: () => options,
    getDefaultLibFileName: ts.getDefaultLibFilePath,
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    realpath: ts.sys.realpath,
  };
  return ts.createLanguageService(host, ts.createDocumentRegistry());
}

const examplesFromTags = (tags) =>
  tags
    .filter((tag) => tag.name === 'example')
    .flatMap((tag) => [...tag.text.matchAll(/```tsx\r?\n([\s\S]*?)```/g)])
    .map((match) => match[1]);

function verifyHover(app, service, hover, problems) {
  for (const { symbol, includes } of expectations) {
    const position = hover.lastIndexOf(symbol);
    const info = service.getQuickInfoAtPosition(
      join(app, 'hover.tsx'),
      position,
    );
    const text =
      ts.displayPartsToString(info?.documentation) +
      (info?.tags ?? [])
        .map((tag) => ts.displayPartsToString(tag.text))
        .join('\n');
    for (const needle of includes)
      if (!text.includes(needle))
        problems.push(
          `${symbol}: packed declarations lack "${needle}" in their documentation`,
        );
  }
}

function verifyDeclarations(checker, entryExports, problems) {
  const source = inventory();
  const snippets = [];
  // TypeScript renders @see links differently when their target is local to
  // the source module. Check their presence and preserve the other tag text.
  const tagContract = (tags) =>
    tags.map(({ name, text }) => (name === 'see' ? [name] : [name, text]));
  for (const { item, entry } of source.flatMap((item) =>
    item.entries.map((entry) => ({ item, entry })),
  )) {
    const symbol = entryExports[entry].get(item.name);
    if (
      ts
        .displayPartsToString(symbol?.getDocumentationComment(checker))
        .trim() !== item.summary
    )
      problems.push(
        `${item.name}: source summary did not reach the packed declaration of ${entry}`,
      );
    const tags = documentationTags(symbol, checker);
    for (const tag of tags)
      if (!supportedTags.has(tag.name))
        problems.push(`${item.name}: unsupported JSDoc tag @${tag.name}`);
    if (
      JSON.stringify(tagContract(tags)) !==
      JSON.stringify(tagContract(item.tags))
    )
      problems.push(
        `${item.name}: source tags did not reach the packed declaration of ${entry}`,
      );
    // The same declaration in another entry has the same examples.
    if (entry !== item.entries[0]) continue;
    const examples = examplesFromTags(tags);
    if (
      tags.some(
        (tag) => tag.name === 'example' && !examplesFromTags([tag]).length,
      )
    )
      problems.push(`${item.name}: use a tsx code fence for @example`);
    snippets.push(...examples.map((code) => [item.name, code.trim()]));
  }
  return snippets;
}

function verifyDialogPopup(checker, exports, problems) {
  const dialog = exports.get('Dialog');
  const popup = checker.getPropertyOfType(
    checker.getTypeOfSymbolAtLocation(dialog, dialog.valueDeclaration),
    'Popup',
  );
  if (
    !ts
      .displayPartsToString(popup?.getDocumentationComment(checker))
      .includes('accessible name')
  )
    problems.push(
      'Dialog.Popup: packed declarations lack accessible name guidance',
    );
}

function verifyExamples(app, exports, snippets, problems) {
  const imports = `import { ${[...exports]
    .filter(([, symbol]) => symbol.flags & ts.SymbolFlags.Value)
    .map(([name]) => name)
    .join(', ')} } from '@utakata-ui/react';\n`;
  if (!snippets.length)
    problems.push('No @example blocks reached the packed declarations');
  const checks = {
    ...Object.fromEntries(
      snippets.map(([name, code], index) => [
        `${name}-${index}.tsx`,
        imports +
          (code.startsWith('<')
            ? `export const Example = () => (<>\n${code}\n</>);\n`
            : code),
      ]),
    ),
    // Known-invalid control: this must fail, proving errors are detected.
    'invalid.tsx': `${imports}export const Bad = () => <Button isIconOnly>Icon</Button>;\n`,
  };
  const exampleService = languageService(app, checks);
  const errors = (file) =>
    exampleService
      .getSemanticDiagnostics(join(app, file))
      .concat(exampleService.getSyntacticDiagnostics(join(app, file)));
  for (const file of Object.keys(checks).filter(
    (file) => file !== 'invalid.tsx',
  ))
    for (const diagnostic of errors(file))
      problems.push(
        `${file}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`,
      );
  if (!errors('invalid.tsx').length)
    problems.push(
      'Known-invalid control (isIconOnly without a name) was accepted',
    );
}
export async function verify(app) {
  const problems = [];
  const hover = `import { ${expectations.map((item) => item.symbol).join(', ')} } from '@utakata-ui/react';\nvoid [${expectations.map((item) => item.symbol).join(', ')}];\n`;
  const service = languageService(app, {
    'hover.tsx': hover,
    ...Object.fromEntries(
      Object.keys(publicEntries).map((entry, index) => [
        `entry-${index}.ts`,
        `import * as entry from '@utakata-ui/react${entry.slice(1)}';\nvoid entry;\n`,
      ]),
    ),
  });
  verifyHover(app, service, hover, problems);
  const program = service.getProgram();
  const checker = program.getTypeChecker();
  const exportsOf = (file) =>
    new Map(
      checker
        .getExportsOfModule(
          checker.getSymbolAtLocation(
            program.getSourceFile(join(app, file)).statements[0]
              .moduleSpecifier,
          ),
        )
        .map((symbol) => [
          symbol.name,
          symbol.flags & ts.SymbolFlags.Alias
            ? checker.getAliasedSymbol(symbol)
            : symbol,
        ]),
    );
  const entryExports = Object.fromEntries(
    Object.keys(publicEntries).map((entry, index) => [
      entry,
      exportsOf(`entry-${index}.ts`),
    ]),
  );
  const exports = entryExports['.'];
  const snippets = verifyDeclarations(checker, entryExports, problems);
  verifyDialogPopup(checker, exports, problems);
  verifyExamples(app, exports, snippets, problems);

  const target = join(app, 'node_modules/@utakata-ui/react');
  if (
    !existsSync(join(target, guidePath)) ||
    readFileSync(join(target, guidePath), 'utf8') !==
      (await renderGuide(target))
  )
    problems.push(
      'The packed usage guide is missing or differs from the manifest',
    );
  return problems;
}

if (
  process.argv[1] === fileURLToPath(import.meta.url) &&
  process.argv.includes('--write-guide')
) {
  writeFileSync(join(packageRoot, guidePath), await renderGuide(packageRoot));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-jsdoc-'));
  try {
    const problems = await verify(pack(directory));
    if (problems.length) {
      console.error(problems.join('\n'));
      process.exitCode = 1;
    } else
      console.log(
        'Packed @utakata-ui/react keeps JSDoc and examples type-check.',
      );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
