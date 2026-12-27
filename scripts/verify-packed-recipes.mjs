import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// #173: the published usage examples (ja/en) type-check, build and render in a
// standalone app that installs only the packed package, React and Vite. The
// server render proves each example runs without a Docs provider; interaction
// is covered by tests/browser/usage-recipes.spec.ts.
const sources = {
  ja: new URL('../packages/docs/examples/recipes/', import.meta.url),
  en: new URL('../packages/docs/examples/en/recipes/', import.meta.url),
};

const page =
  '<html lang="en"><head><title>Usage examples</title></head><body><div id="root"></div><script type="module" src="/app.tsx"></script></body></html>';

const app = `import '@utakata-ui/react/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { recipes } from './all.js';
createRoot(document.getElementById('root')!).render(
  <StrictMode>{recipes.map(([id, Recipe]) => <section key={id} id={id}><Recipe /></section>)}</StrictMode>,
);
`;

const server = `import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { recipes } from './dist-server/all.js';
const problems = [];
console.error = console.warn = (...values) => problems.push(values.join(' '));
for (const [id, Recipe] of recipes)
  assert.match(renderToString(createElement(Recipe)), /<(?:button|a|input|select|form)\\b/, id + ' rendered no control');
assert.deepEqual(problems, [], 'server rendering logged errors or warnings');
`;

const compile = (file) => [
  'node_modules/typescript/bin/tsc',
  '--noEmit',
  '--strict',
  '--jsx',
  'react-jsx',
  '--module',
  'ESNext',
  '--moduleResolution',
  'Bundler',
  '--target',
  'ES2022',
  file,
];

export function verifyPackedRecipes({ directory, run }) {
  const target = join(directory, 'recipes');
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target);
  const ids = [];
  for (const [locale, source] of Object.entries(sources)) {
    cpSync(fileURLToPath(source), join(target, locale), { recursive: true });
    for (const file of readdirSync(source))
      ids.push(`${locale}/${file.replace(/\.tsx$/, '')}`);
  }
  assert.ok(ids.length, 'No usage examples to verify');
  writeFileSync(
    join(target, 'all.tsx'),
    `import type { ComponentType } from 'react';
${ids.map((id, index) => `import Recipe${index} from './${id}.js';`).join('\n')}
export const recipes: [string, ComponentType][] = [
${ids.map((id, index) => `  ['${id}', Recipe${index}],`).join('\n')}
];
`,
  );
  writeFileSync(join(target, 'app.tsx'), app);
  writeFileSync(join(target, 'index.html'), page);
  writeFileSync(join(target, 'server.mjs'), server);
  run(process.execPath, compile('recipes/app.tsx'));

  // Known-invalid controls: the same check must reject an example that loses a
  // required name and one that relies on something the package does not export.
  const valid = readFileSync(join(target, 'en/icon-only-save.tsx'), 'utf8');
  for (const [name, invalid, expected] of [
    [
      'a missing label',
      valid.replace('label="Save"', ''),
      /'label' is missing/,
    ],
    [
      'an internal import',
      valid.replace("'@utakata-ui/react'", "'@utakata-ui/react/internal'"),
      /TS2307/,
    ],
  ]) {
    assert.notEqual(invalid, valid, `Control changed nothing: ${name}`);
    writeFileSync(join(target, 'invalid.tsx'), invalid);
    assert.throws(
      () =>
        execFileSync(process.execPath, compile('recipes/invalid.tsx'), {
          cwd: directory,
          stdio: 'pipe',
        }),
      (error) => expected.test(String(error.stdout)),
      `Control: ${name} must fail`,
    );
  }

  const vite = ['node_modules/vite/bin/vite.js', 'build', 'recipes'];
  const config = ['--config', 'vite.config.mjs', '--emptyOutDir'];
  run(process.execPath, [...vite, ...config, '--outDir', 'dist-client']);
  const assets = join(target, 'dist-client/assets');
  const css = readdirSync(assets).filter((file) => file.endsWith('.css'));
  assert.ok(
    css.some((file) =>
      readFileSync(join(assets, file), 'utf8').includes('.ui-button'),
    ),
    'The public CSS import must ship component styles',
  );
  run(process.execPath, [
    ...vite,
    ...config,
    '--ssr',
    'all.tsx',
    '--outDir',
    'dist-server',
  ]);
  run(process.execPath, ['recipes/server.mjs']);
  console.log(`${ids.length} usage examples verified on the packed package.`);
}
