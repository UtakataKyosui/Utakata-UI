import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import {
  mkdir,
  mkdtemp,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const bin = fileURLToPath(
  new URL('../../bin/utakata-ui.mjs', import.meta.url),
);
const readJsonFile = (relative) =>
  JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));
export const schema = readJsonFile('../../info.schema.json');
// Frozen v1 contract. Changing a key or enum value here is an incompatible
// change: bump schemaVersion and add a new contract file instead.
export const contract = readJsonFile('../fixtures/info-contract-v1.json');

const typeOf = (value) =>
  value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;

function validateScalar(node, value, path) {
  const errors = [];
  if ('const' in node && value !== node.const)
    errors.push(`${path}: expected ${JSON.stringify(node.const)}`);
  if (node.enum && !node.enum.includes(value))
    errors.push(`${path}: ${JSON.stringify(value)} is not in the enum`);
  const types = [node.type ?? []].flat();
  if (types.length && !types.includes(typeOf(value)))
    errors.push(`${path}: expected ${types.join('|')}, got ${typeOf(value)}`);
  return errors;
}

function validateChildren(node, value, path) {
  if (typeOf(value) === 'array')
    return node.items
      ? value.flatMap((item, i) => validate(node.items, item, `${path}[${i}]`))
      : [];
  if (typeOf(value) !== 'object') return [];
  const missingKeys = (node.required ?? [])
    .filter((key) => !(key in value))
    .map((key) => `${path}.${key}: missing`);
  return missingKeys.concat(
    Object.entries(node.properties ?? {})
      .filter(([key]) => key in value)
      .flatMap(([key, child]) => validate(child, value[key], `${path}.${key}`)),
  );
}

// Validates the subset of JSON Schema used by info.schema.json, so every
// report produced in these tests is checked against the shipped schema.
export function validate(node, value, path = '$') {
  return [
    ...validateScalar(node, value, path),
    ...validateChildren(node, value, path),
  ];
}

export function assertContract(report) {
  assert.deepEqual(validate(schema, report), []);
  assert.equal(report.schemaVersion, contract.schemaVersion);
}

export async function temp(run) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'utakata-info-')));
  try {
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export const json = (path, value) => writeFile(path, JSON.stringify(value));

export async function app(root, name = 'app', dependencies) {
  const dir = join(root, name);
  await mkdir(dir, { recursive: true });
  await json(join(dir, 'package.json'), {
    name,
    ...(dependencies ? { dependencies } : {}),
  });
  return dir;
}

// Module body that leaves a marker file and throws if it is ever executed.
export const sideEffect = (name) =>
  [
    "import { writeFileSync } from 'node:fs';",
    `writeFileSync(new URL('./EXECUTED-${name}', import.meta.url), '${name}');`,
    `throw new Error('info must never execute ${name}');`,
    '',
  ].join('\n');

export async function installPackage(
  parent,
  { version = '1.1.0', manifest = true, dir } = {},
) {
  const packageRoot = dir ?? join(parent, 'node_modules/@utakata-ui/react');
  await mkdir(join(packageRoot, 'dist/metadata'), { recursive: true });
  await json(join(packageRoot, 'package.json'), {
    name: '@utakata-ui/react',
    version,
    types: './dist/index.d.ts',
    exports: {
      '.': { types: './dist/index.d.ts', import: './dist/index.js' },
      ...(manifest
        ? {
            './manifest': {
              types: './dist/metadata/manifest.d.ts',
              import: './dist/metadata/manifest.js',
            },
          }
        : {}),
    },
  });
  await writeFile(join(packageRoot, 'dist/index.js'), sideEffect('entry'));
  await writeFile(join(packageRoot, 'dist/index.d.ts'), 'export {};\n');
  if (manifest)
    await writeFile(
      join(packageRoot, 'dist/metadata/manifest.js'),
      sideEffect('manifest'),
    );
  return packageRoot;
}

export async function installSource(
  cwd,
  { config, files = ['Button.tsx'] } = {},
) {
  await json(join(cwd, 'utakata.json'), {
    schemaVersion: 1,
    registry: 'registry',
    directory: 'src/components/utakata',
    ...config,
  });
  await mkdir(join(cwd, 'src/components/utakata/components'), {
    recursive: true,
  });
  for (const file of files)
    await writeFile(
      join(cwd, 'src/components/utakata/components', file),
      'export const X = () => null;\n',
    );
}

export function info(args, { nodeArgs = [], ...options } = {}) {
  const result = spawnSync(
    process.execPath,
    [...nodeArgs, bin, 'info', '--json', ...args],
    { encoding: 'utf8', ...options },
  );
  assert.equal(result.stderr, '', 'stderr must stay empty for handled states');
  const report = JSON.parse(result.stdout);
  assertContract(report);
  assert.equal(result.status, contract.exitCodes[report.status]);
  return { code: result.status, report };
}

export const codes = (report) => report.diagnostics.map((item) => item.code);

// One application per installation state that info distinguishes.
export const scenarios = {
  npm: async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.0.0' });
    await installPackage(cwd);
    return cwd;
  },
  'pnpm symlink': async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '1.1.0' });
    const store = join(root, 'store/@utakata-ui+react@1.1.0/react');
    await installPackage(root, { dir: store });
    await mkdir(join(cwd, 'node_modules/@utakata-ui'), { recursive: true });
    await symlink(store, join(cwd, 'node_modules/@utakata-ui/react'));
    return cwd;
  },
  'declared only': (root) =>
    app(root, 'app', { '@utakata-ui/react': '^1.0.0' }),
  'undeclared but resolvable': async (root) => {
    await installPackage(root, { version: '1.0.3' });
    return app(root, 'packages/web');
  },
  'old version without manifest': async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '1.0.0' });
    await installPackage(cwd, { version: '1.0.0', manifest: false });
    return cwd;
  },
  'copied source': async (root) => {
    const cwd = await app(root);
    await installSource(cwd);
    await writeFile(
      join(cwd, 'src/components/utakata/index.js'),
      sideEffect('source'),
    );
    return cwd;
  },
  'config only': async (root) => {
    const cwd = await app(root);
    await installSource(cwd, { files: [] });
    return cwd;
  },
  mixed: async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.1.0' });
    await installPackage(cwd);
    await installSource(cwd);
    return cwd;
  },
  none: (root) => app(root),
  'broken utakata.json': async (root) => {
    const cwd = await app(root);
    await writeFile(join(cwd, 'utakata.json'), '{ not json');
    return cwd;
  },
  'unknown utakata.json schema': async (root) => {
    const cwd = await app(root);
    await installSource(cwd, { config: { schemaVersion: 2 } });
    return cwd;
  },
  'another package at the npm path': async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '1.0.0' });
    const dir = join(cwd, 'node_modules/@utakata-ui/react');
    await mkdir(dir, { recursive: true });
    await json(join(dir, 'package.json'), { name: 'other', version: '9.9.9' });
    return cwd;
  },
  'no package.json': async (root) => {
    const cwd = join(root, 'empty');
    await mkdir(cwd);
    return cwd;
  },
};
