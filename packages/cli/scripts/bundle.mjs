// Writes the complete CLI into one directory, so @utakata-ui/react can ship it
// without a dependency on this workspace. The copied files follow the `files`
// field of the CLI package: both distributions contain the same files.
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, globSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const cliRoot = resolve(import.meta.dirname, '..');
const compiled = 'dist';

if (!process.argv[2])
  throw new Error('Usage: node bundle.mjs <output directory>');
const output = resolve(process.argv[2]);
const { bin, files } = JSON.parse(
  readFileSync(join(cliRoot, 'package.json'), 'utf8'),
);

rmSync(output, { recursive: true, force: true });
for (const pattern of ['LICENSE', 'README.md', ...files]) {
  if (pattern === compiled) continue;
  const matches = globSync(pattern, { cwd: cliRoot });
  if (!matches.length) throw new Error(`No CLI file matches ${pattern}`);
  for (const file of matches)
    cpSync(join(cliRoot, file), join(output, file), { recursive: true });
}
// Declarations are omitted: the CLI has no import API, and its Node types must
// not reach the library's type output.
execFileSync(
  process.execPath,
  [
    createRequire(import.meta.url).resolve('typescript/bin/tsc'),
    '-p',
    join(cliRoot, 'tsconfig.build.json'),
    '--declaration',
    'false',
    '--outDir',
    join(output, compiled),
  ],
  { stdio: 'inherit' },
);
for (const file of Object.values(bin)) chmodSync(join(output, file), 0o755);
