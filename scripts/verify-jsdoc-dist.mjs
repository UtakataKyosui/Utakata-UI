import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Verifies, against the packed npm tarball and without source aliases, that
// the JSDoc written in source survives into the distributed declarations and
// that the documented examples type-check. Type-checking an example does not
// prove its behavior or accessibility.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = join(repoRoot, 'packages/react');

export const expectations = [
  { symbol: 'Button', includes: ['action control', 'iconOnly'] },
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

const example = (info) =>
  (info.tags ?? [])
    .filter((tag) => tag.name === 'example')
    .flatMap((tag) => [
      ...ts.displayPartsToString(tag.text).matchAll(/```tsx\n([\s\S]*?)```/g),
    ])
    .map((match) => match[1]);

export function verify(
  app = pack(mkdtempSync(join(tmpdir(), 'utakata-jsdoc-'))),
) {
  const problems = [];
  const hover = `import { ${expectations.map((item) => item.symbol).join(', ')} } from '@utakata-ui/react';\nvoid [${expectations.map((item) => item.symbol).join(', ')}];\n`;
  const service = languageService(app, { 'hover.tsx': hover });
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
  const imports =
    "import { Button, Dialog, Field } from '@utakata-ui/react';\n";
  const snippets = expectations.flatMap(({ symbol }) => {
    const info = service.getQuickInfoAtPosition(
      join(app, 'hover.tsx'),
      hover.lastIndexOf(symbol),
    );
    return example(info ?? {}).map((code) => code.trim());
  });
  if (!snippets.length)
    problems.push('No @example blocks reached the packed declarations');
  const checks = {
    'examples.tsx': `${imports}${snippets.map((code, index) => `export const Example${index} = () => (<>${code}</>);`).join('\n')}\n`,
    // Known-invalid control: this must fail, proving errors are detected.
    'invalid.tsx': `${imports}export const Bad = () => <Button iconOnly>Icon</Button>;\n`,
  };
  const checker = languageService(app, checks);
  const errors = (file) =>
    checker
      .getSemanticDiagnostics(join(app, file))
      .concat(checker.getSyntacticDiagnostics(join(app, file)));
  for (const diagnostic of errors('examples.tsx'))
    problems.push(
      `example: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`,
    );
  if (!errors('invalid.tsx').length)
    problems.push(
      'Known-invalid control (iconOnly without a name) was accepted',
    );
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-jsdoc-'));
  try {
    const problems = verify(pack(directory));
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
