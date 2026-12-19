import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  readlink,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/utakata-ui.mjs', import.meta.url));
const readJsonFile = (relative) =>
  JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));
const schema = readJsonFile('../info.schema.json');
// Frozen v1 contract. Changing a key or enum value here is an incompatible
// change: bump schemaVersion and add a new contract file instead.
const contract = readJsonFile('./fixtures/info-contract-v1.json');
const blockNetwork = fileURLToPath(
  new URL('./fixtures/block-network.mjs', import.meta.url),
);
const isRoot = process.getuid?.() === 0;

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
function validate(node, value, path = '$') {
  return [
    ...validateScalar(node, value, path),
    ...validateChildren(node, value, path),
  ];
}

function assertContract(report) {
  assert.deepEqual(validate(schema, report), []);
  assert.equal(report.schemaVersion, contract.schemaVersion);
}

async function temp(run) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'utakata-info-')));
  try {
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

const json = (path, value) => writeFile(path, JSON.stringify(value));

async function app(root, name = 'app', dependencies) {
  const dir = join(root, name);
  await mkdir(dir, { recursive: true });
  await json(join(dir, 'package.json'), {
    name,
    ...(dependencies ? { dependencies } : {}),
  });
  return dir;
}

// Module body that leaves a marker file and throws if it is ever executed.
const sideEffect = (name) =>
  [
    "import { writeFileSync } from 'node:fs';",
    `writeFileSync(new URL('./EXECUTED-${name}', import.meta.url), '${name}');`,
    `throw new Error('info must never execute ${name}');`,
    '',
  ].join('\n');

async function installPackage(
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

async function installSource(cwd, { config, files = ['Button.tsx'] } = {}) {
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

function info(args, { nodeArgs = [], ...options } = {}) {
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

const codes = (report) => report.diagnostics.map((item) => item.code);

test(
  'an unreadable components directory preserves npm data in a partial report',
  {
    skip: process.platform === 'win32' || process.getuid?.() === 0,
  },
  async () =>
    temp(async (root) => {
      const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.0.0' });
      await installPackage(cwd);
      await installSource(cwd);
      const components = join(cwd, 'src/components/utakata/components');
      await chmod(components, 0o000);
      try {
        const { code, report } = info(['--cwd', cwd]);
        assert.equal(code, 1);
        assert.equal(report.status, 'partial');
        assert.equal(report.mode, 'npm');
        assert.equal(report.npm.resolvedVersion, '1.1.0');
        assert.ok(report.references.npm);
        assert.equal(report.source.configStatus, 'valid');
        assert.equal(report.source.directoryStatus, 'unscanned');
        assert.deepEqual(report.source.files, []);
        assert.ok(
          report.diagnostics.some(
            ({ code, source, severity }) =>
              code === 'PROJECT_UNREADABLE' &&
              source === 'source' &&
              severity === 'error',
          ),
        );
      } finally {
        await chmod(components, 0o700);
      }
    }),
);

test('a symlinked components child is not scanned', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await installSource(cwd, { files: [] });
    const components = join(cwd, 'src/components/utakata/components');
    const outside = join(root, 'outside');
    await mkdir(outside);
    await writeFile(join(outside, 'External.tsx'), 'export {};');
    await rm(components, { recursive: true });
    await symlink(outside, components, 'dir');

    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.mode, 'unknown');
    assert.equal(report.source.directoryStatus, 'unscanned');
    assert.deepEqual(report.source.files, []);
    assert.equal(report.references.source, null);
    assert.ok(codes(report).includes('SOURCE_MISSING'));
  }));

// Every path below dir with its kind, mode, mtime and content or link target.
async function snapshot(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const tree = new Map();
  for (const path of [dir, ...entries.map((e) => join(e.parentPath, e.name))]) {
    const entry = await lstat(path);
    tree.set(path, {
      mode: entry.mode,
      mtimeMs: entry.mtimeMs,
      ...(entry.isFile() ? { content: await readFile(path, 'base64') } : {}),
      ...(entry.isSymbolicLink() ? { target: await readlink(path) } : {}),
    });
  }
  return tree;
}

test('npm install resolves the real version and manifest without executing it', async () =>
  temp(async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.0.0' });
    const packageRoot = await installPackage(cwd);
    const before = await snapshot(root);
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.schemaVersion, 1);
    assert.equal(report.status, 'complete');
    assert.equal(report.mode, 'npm');
    assert.deepEqual(report.npm.declarations, [
      { field: 'dependencies', range: '^1.0.0' },
    ]);
    assert.equal(report.npm.resolvedVersion, '1.1.0');
    assert.equal(report.npm.resolutionStatus, 'resolved');
    assert.equal(report.npm.packageRoot, packageRoot);
    assert.equal(
      report.npm.manifestPath,
      join(packageRoot, 'dist/metadata/manifest.js'),
    );
    assert.equal(report.references.npm.manifest, report.npm.manifestPath);
    assert.deepEqual(codes(report), ['REFERENCE_VERSION_UNKNOWN']);
    assert.deepEqual(await snapshot(root), before);
  }));

test('declaration kinds are reported separately', async () =>
  temp(async (root) => {
    const cwd = join(root, 'app');
    await mkdir(cwd);
    await json(join(cwd, 'package.json'), {
      peerDependencies: { '@utakata-ui/react': '>=1' },
      devDependencies: { '@utakata-ui/react': '^1.1.0' },
    });
    const { report } = info(['--cwd', cwd]);
    assert.deepEqual(
      report.npm.declarations.map((item) => item.field),
      ['devDependencies', 'peerDependencies'],
    );
  }));

test('declared but not installed is not guessed from the range', async () =>
  temp(async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.0.0' });
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.mode, 'unknown');
    assert.equal(report.npm.resolutionStatus, 'not-resolved');
    assert.equal(report.npm.resolvedVersion, null);
    assert.ok(codes(report).includes('PACKAGE_DECLARED_NOT_RESOLVED'));
  }));

test('undeclared package resolved from a parent node_modules is flagged', async () =>
  temp(async (root) => {
    await installPackage(root, { version: '1.0.3' });
    const cwd = await app(root, 'packages/web');
    const { report } = info(['--cwd', cwd]);
    assert.equal(report.mode, 'npm');
    assert.equal(report.npm.resolvedVersion, '1.0.3');
    assert.deepEqual(report.npm.declarations, []);
    assert.ok(codes(report).includes('PACKAGE_RESOLVED_UNDECLARED'));
  }));

test('pnpm symlinks keep logical and real paths apart', async () =>
  temp(async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '1.1.0' });
    const store = join(root, 'store/@utakata-ui+react@1.1.0/react');
    await installPackage(root, { dir: store });
    await mkdir(join(cwd, 'node_modules/@utakata-ui'), { recursive: true });
    const link = join(cwd, 'node_modules/@utakata-ui/react');
    await symlink(store, link);
    const { report } = info(['--cwd', cwd]);
    assert.equal(report.npm.packageRoot, link);
    assert.equal(report.npm.packageRealPath, store);
    assert.equal(
      report.npm.manifestPath,
      join(store, 'dist/metadata/manifest.js'),
    );
  }));

test('two workspaces report their own versions', async () =>
  temp(async (root) => {
    const a = await app(root, 'apps/a', { '@utakata-ui/react': '^1.0.0' });
    const b = await app(root, 'apps/b', { '@utakata-ui/react': '^1.1.0' });
    await installPackage(a, { version: '1.0.2' });
    await installPackage(b, { version: '1.1.0' });
    assert.equal(info(['--cwd', a]).report.npm.resolvedVersion, '1.0.2');
    assert.equal(info(['--cwd', b]).report.npm.resolvedVersion, '1.1.0');
  }));

test('--cwd inside a subdirectory selects the nearest package.json', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await installPackage(cwd);
    await mkdir(join(cwd, 'src/deep'), { recursive: true });
    const { report } = info(['--cwd', join(cwd, 'src/deep')]);
    assert.equal(report.project.root, cwd);
    assert.equal(report.project.requestedCwd, join(cwd, 'src/deep'));
  }));

test('a version without the manifest export reports MANIFEST_UNAVAILABLE', async () =>
  temp(async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '1.0.0' });
    await installPackage(cwd, { version: '1.0.0', manifest: false });
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.mode, 'npm');
    assert.equal(report.npm.manifestPath, null);
    assert.equal(report.references.npm.manifest, null);
    assert.ok(codes(report).includes('MANIFEST_UNAVAILABLE'));
  }));

test('a different package at the npm path is not mistaken for Utakata-UI', async () =>
  temp(async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '1.0.0' });
    const dir = join(cwd, 'node_modules/@utakata-ui/react');
    await mkdir(dir, { recursive: true });
    await json(join(dir, 'package.json'), { name: 'other', version: '9.9.9' });
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 1);
    assert.equal(report.status, 'partial');
    assert.equal(report.npm.resolutionStatus, 'error');
    assert.equal(report.npm.resolvedVersion, null);
  }));

test('copied source is detected without inventing provenance', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await installSource(cwd);
    const before = await snapshot(root);
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.mode, 'source');
    assert.equal(report.source.configStatus, 'valid');
    assert.equal(report.source.originVersion, null);
    assert.equal(report.source.revision, null);
    assert.equal(report.source.localChanges, 'unknown');
    assert.deepEqual(report.source.files, [
      join(cwd, 'src/components/utakata/components/Button.tsx'),
    ]);
    assert.ok(codes(report).includes('SOURCE_PROVENANCE_UNKNOWN'));
    assert.deepEqual(report.references.order, ['source', 'public']);
    assert.deepEqual(await snapshot(root), before);
  }));

test('config without source files is not treated as installed', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await json(join(cwd, 'utakata.json'), {
      schemaVersion: 1,
      registry: 'registry',
      directory: 'src/components/utakata',
    });
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.mode, 'unknown');
    assert.equal(report.source.directoryStatus, 'missing');
    assert.ok(codes(report).includes('SOURCE_MISSING'));
  }));

test('npm and copied source together are reported as mixed', async () =>
  temp(async (root) => {
    const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.1.0' });
    await installPackage(cwd);
    await installSource(cwd);
    const { report } = info(['--cwd', cwd]);
    assert.equal(report.mode, 'mixed');
    assert.ok(report.npm.resolvedVersion);
    assert.equal(report.source.files.length, 1);
    assert.ok(codes(report).includes('MIXED_INSTALLATION'));
    assert.deepEqual(report.references.order, ['per-import', 'public']);
  }));

test('a project with neither installation reports none', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.status, 'complete');
    assert.equal(report.mode, 'none');
    assert.deepEqual(report.diagnostics, []);
    assert.equal(report.references.npm, null);
  }));

test('a broken utakata.json is machine-readable and exits 1', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await writeFile(join(cwd, 'utakata.json'), '{ not json');
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 1);
    assert.equal(report.status, 'partial');
    assert.equal(report.source.configStatus, 'invalid');
    assert.equal(report.mode, 'unknown');
    assert.ok(codes(report).includes('CONFIG_INVALID'));
  }));

test('an unknown utakata.json schema is reported as UNSUPPORTED_SCHEMA', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await json(join(cwd, 'utakata.json'), {
      schemaVersion: 2,
      registry: 'registry',
      directory: 'src/components/utakata',
    });
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 1);
    assert.equal(report.source.configStatus, 'unsupported');
    assert.ok(codes(report).includes('UNSUPPORTED_SCHEMA'));
  }));

test('a directory outside the project is invalid and never scanned', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await json(join(cwd, 'utakata.json'), {
      schemaVersion: 1,
      registry: 'registry',
      directory: '../elsewhere',
    });
    const { report } = info(['--cwd', cwd]);
    assert.equal(report.source.configStatus, 'invalid');
    assert.deepEqual(report.source.files, []);
  }));

test('a symlinked copy directory is diagnosed and not followed', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    const real = join(root, 'real/components');
    await mkdir(real, { recursive: true });
    await writeFile(join(real, 'Button.tsx'), 'export {};\n');
    await mkdir(join(cwd, 'src'));
    await symlink(join(root, 'real'), join(cwd, 'src/components-link'));
    await json(join(cwd, 'utakata.json'), {
      schemaVersion: 1,
      registry: 'registry',
      directory: 'src/components-link',
    });
    const { report } = info(['--cwd', cwd]);
    assert.equal(report.source.directoryStatus, 'unscanned');
    assert.deepEqual(report.source.files, []);
    assert.ok(codes(report).includes('SOURCE_MISSING'));
  }));

test('a package.json that is not JSON yields error JSON and exit 1', async () =>
  temp(async (root) => {
    const cwd = join(root, 'app');
    await mkdir(cwd);
    await writeFile(join(cwd, 'package.json'), '{');
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 1);
    assert.equal(report.status, 'error');
    assert.equal(report.npm, null);
    assert.ok(codes(report).includes('PROJECT_UNREADABLE'));
  }));

test('no package.json at or above the target yields error JSON', async () =>
  temp(async (root) => {
    const cwd = join(root, 'empty');
    await mkdir(cwd);
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 1);
    assert.equal(report.status, 'error');
    assert.equal(report.project.root, null);
    assert.ok(codes(report).includes('PROJECT_UNREADABLE'));
  }));

test('--json stdout is a single JSON document with stable top-level keys', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    const { report } = info(['--cwd', cwd]);
    assert.deepEqual(Object.keys(report), [
      'schemaVersion',
      'status',
      'project',
      'mode',
      'npm',
      'source',
      'references',
      'diagnostics',
      // Optional, additive within schemaVersion 1.
      'skills',
    ]);
    assert.ok(Array.isArray(report.diagnostics));
  }));

test('invalid arguments exit with 2 and explain on stderr', () => {
  for (const args of [['--bogus'], ['extra'], ['--cwd']]) {
    const result = spawnSync(process.execPath, [bin, 'info', ...args], {
      encoding: 'utf8',
    });
    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /Utakata UI:/);
  }
});

test('text output works without --json', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    const result = spawnSync(process.execPath, [bin, 'info', '--cwd', cwd], {
      encoding: 'utf8',
    });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /mode: none/);
  }));

test('shipped schema matches the output contract', async () =>
  temp(async (root) => {
    const schema = JSON.parse(
      await readFile(new URL('../info.schema.json', import.meta.url), 'utf8'),
    );
    const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.1.0' });
    await installPackage(cwd);
    await installSource(cwd);
    const { report } = info(['--cwd', cwd]);
    // Required keys come first; any later key must be a declared optional one.
    const keys = Object.keys(report);
    assert.deepEqual(keys.slice(0, schema.required.length), schema.required);
    for (const key of keys.slice(schema.required.length))
      assert.ok(key in schema.properties, `undeclared key ${key}`);
    assert.equal(report.schemaVersion, schema.properties.schemaVersion.const);
    assert.ok(schema.properties.status.enum.includes(report.status));
    assert.ok(schema.properties.mode.enum.includes(report.mode));
    for (const key of schema.properties.npm.required)
      assert.ok(key in report.npm, `npm.${key}`);
    for (const key of schema.properties.source.required)
      assert.ok(key in report.source, `source.${key}`);
    const known = schema.properties.diagnostics.items.properties.code.enum;
    for (const item of report.diagnostics) {
      assert.ok(known.includes(item.code), item.code);
      for (const key of schema.properties.diagnostics.items.required)
        assert.ok(key in item, `diagnostic.${key}`);
    }
  }));

// --- Contract fixture -------------------------------------------------------

// Resolves a contract path such as "npm.declarations[].field" in the schema.
function schemaAt(path) {
  let node = schema;
  for (const part of path.split('.').filter(Boolean)) {
    const name = part.replace(/\[\]$/, '');
    if (name) node = node.properties[name];
    if (part.endsWith('[]')) node = node.items;
  }
  return node;
}

test('the shipped schema still matches the frozen v1 contract', () => {
  assert.equal(schema.properties.schemaVersion.const, contract.schemaVersion);
  // Adding optional keys is compatible; dropping a frozen key is not.
  for (const [path, keys] of Object.entries(contract.requiredKeys))
    for (const key of keys)
      assert.ok(
        schemaAt(path).required.includes(key),
        `${path || '(top level)'}.${key} is frozen in schemaVersion 1`,
      );
  // Adding, removing or renaming an enum value changes its meaning.
  for (const [path, values] of Object.entries(contract.enums))
    assert.deepEqual(schemaAt(path).enum, values, path);
});

test('the schema check rejects reports that break the contract', () => {
  const [example] = schema.examples;
  const broken = [
    { ...example, mode: 'global' },
    { ...example, status: 0 },
    { ...example, npm: { ...example.npm, resolvedVersion: undefined } },
    { ...example, diagnostics: [{ ...example.diagnostics[0], code: 'NEW' }] },
    { ...example, references: { ...example.references, order: ['latest'] } },
  ];
  for (const report of broken)
    assert.notDeepEqual(
      validate(schema, JSON.parse(JSON.stringify(report))),
      [],
    );
});

test('info emits exactly the frozen diagnostic codes', async () => {
  const source = await readFile(
    new URL('../src/info.mjs', import.meta.url),
    'utf8',
  );
  const emitted = new Set(source.match(/'[A-Z]+(?:_[A-Z]+)+'/g));
  assert.deepEqual(
    [...emitted].map((code) => code.slice(1, -1)).sort(),
    [...contract.enums['diagnostics[].code']].sort(),
  );
});

test('the shipped output example follows the schema without local paths', () => {
  assert.ok(schema.examples.length > 0);
  for (const example of schema.examples) {
    assertContract(example);
    const paths = JSON.stringify(example).match(/"\/[^"]*"/g) ?? [];
    assert.ok(paths.length > 0);
    for (const path of paths) assert.match(path, /^"\/path\/to\//);
  }
});

test('published guides and schema contain no local absolute paths', async () => {
  const published = [
    '../README.md',
    '../info.schema.json',
    '../../docs/docs/03-(agents)/mcp.md',
    '../../docs/docs/en/03-(agents)/mcp.md',
    '../../react/skills/utakata-ui/SKILL.md',
  ];
  const local =
    /(?:^|[\s"'`(])(?:\/(?:home|Users|root|tmp|private\/var|var\/folders)\/|[A-Za-z]:\\)/m;
  for (const file of published) {
    const text = await readFile(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(text, local, file);
  }
});

// --- Read-only, offline and non-executing ------------------------------------

const permissionFlag = process.allowedNodeEnvironmentFlags.has('--permission')
  ? '--permission'
  : undefined;
// No fs writes, child processes or workers (permission model) and no
// network APIs (preload). Only reading is left.
const restricted = [
  ...(permissionFlag ? [permissionFlag, '--allow-fs-read=*'] : []),
  '--import',
  blockNetwork,
];

const scenarios = {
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

for (const [name, build] of Object.entries(scenarios))
  test(`read-only and offline: ${name}`, async () =>
    temp(async (root) => {
      const cwd = await build(root);
      await writeFile(join(root, 'main.js'), sideEffect('app'));
      const before = await snapshot(root);
      const open = info(['--cwd', cwd]);
      const locked = info(['--cwd', cwd], { nodeArgs: restricted });
      assert.deepEqual(locked, open);
      if (open.report.references)
        assert.deepEqual(open.report.references.public, {
          docs: null,
          mcp: null,
          versionMatch: 'unknown',
        });
      assert.deepEqual(await snapshot(root), before);
    }));

test('the offline and read-only guards reject what info must never do', async () =>
  temp(async (root) => {
    const attempts = {
      fetch: "await fetch('http://127.0.0.1:9/')",
      'node:net': "(await import('node:net')).connect(9, '127.0.0.1')",
      'node:dns': "await (await import('node:dns/promises')).lookup('a.test')",
      ...(permissionFlag
        ? {
            write: `(await import('node:fs/promises')).writeFile(${JSON.stringify(join(root, 'x'))}, '')`,
            'child process':
              "(await import('node:child_process')).execFileSync('true')",
          }
        : {}),
    };
    for (const [name, code] of Object.entries(attempts)) {
      const result = spawnSync(
        process.execPath,
        [...restricted, '--input-type=module', '-e', code],
        { encoding: 'utf8' },
      );
      assert.notEqual(result.status, 0, name);
      assert.match(result.stderr, /network blocked|ERR_ACCESS_DENIED/, name);
    }
    assert.deepEqual(await readdir(root), []);
  }));

test('package, manifest, app and copied code are never executed', async () =>
  temp(async (root) => {
    const cwd = await scenarios.mixed(root);
    await writeFile(join(cwd, 'index.js'), sideEffect('app'));
    await writeFile(
      join(cwd, 'src/components/utakata/index.js'),
      sideEffect('source'),
    );
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 0);
    assert.equal(report.mode, 'mixed');
    assert.ok(report.npm.manifestPath.endsWith('manifest.js'));
    const markers = (await readdir(root, { recursive: true })).filter((path) =>
      path.includes('EXECUTED-'),
    );
    assert.deepEqual(markers, []);
  }));

// --- Workspaces and resolution boundaries ------------------------------------

test('npm workspaces: hoisted and nested installs resolve per workspace', async () =>
  temp(async (root) => {
    await json(join(root, 'package.json'), {
      private: true,
      workspaces: ['apps/*'],
    });
    await installPackage(root, { version: '1.0.0' });
    const a = await app(root, 'apps/a', { '@utakata-ui/react': '^1.0.0' });
    const b = await app(root, 'apps/b', { '@utakata-ui/react': '^1.1.0' });
    await installPackage(b, { version: '1.1.0' });

    const hoisted = info(['--cwd', a]).report;
    assert.equal(hoisted.project.root, a);
    assert.equal(hoisted.npm.resolvedVersion, '1.0.0');
    assert.equal(
      hoisted.npm.packageRoot,
      join(root, 'node_modules/@utakata-ui/react'),
    );
    assert.ok(!codes(hoisted).includes('PACKAGE_RESOLVED_UNDECLARED'));

    const nested = info(['--cwd', b]).report;
    assert.equal(nested.npm.resolvedVersion, '1.1.0');
    assert.equal(
      nested.npm.packageRoot,
      join(b, 'node_modules/@utakata-ui/react'),
    );
  }));

test('pnpm workspace: each app follows its own symlink into the store', async () =>
  temp(async (root) => {
    await writeFile(
      join(root, 'pnpm-workspace.yaml'),
      'packages:\n  - apps/*\n',
    );
    await json(join(root, 'package.json'), { private: true });
    const versions = { a: '1.0.2', b: '1.1.0' };
    for (const [name, version] of Object.entries(versions)) {
      const store = join(
        root,
        `node_modules/.pnpm/@utakata-ui+react@${version}/node_modules/@utakata-ui/react`,
      );
      await installPackage(root, { dir: store, version });
      const cwd = await app(root, `apps/${name}`, {
        '@utakata-ui/react': version,
      });
      await mkdir(join(cwd, 'node_modules/@utakata-ui'), { recursive: true });
      await symlink(store, join(cwd, 'node_modules/@utakata-ui/react'));
      const { report } = info(['--cwd', cwd]);
      assert.equal(report.npm.resolvedVersion, version);
      assert.equal(
        report.npm.packageRoot,
        join(cwd, 'node_modules/@utakata-ui/react'),
      );
      assert.equal(report.npm.packageRealPath, store);
      assert.ok(report.npm.typesPath.startsWith(`${store}/`));
    }
  }));

test('a sibling workspace or NODE_PATH install is never used instead', async () =>
  temp(async (root) => {
    const sibling = await app(root, 'apps/a', {
      '@utakata-ui/react': '^1.0.0',
    });
    await installPackage(sibling);
    const global = join(root, 'global/node_modules');
    await installPackage(global, {
      dir: join(global, '@utakata-ui/react'),
      version: '1.0.9',
    });
    const cwd = await app(root, 'apps/b', { '@utakata-ui/react': '^1.0.0' });
    const { code, report } = info(['--cwd', cwd], {
      env: { ...process.env, NODE_PATH: global },
    });
    assert.equal(code, 0);
    assert.equal(report.mode, 'unknown');
    assert.equal(report.npm.resolutionStatus, 'not-resolved');
    assert.equal(report.npm.resolvedVersion, null);
    assert.ok(codes(report).includes('PACKAGE_DECLARED_NOT_RESOLVED'));
  }));

// --- utakata.json formats -----------------------------------------------------

test('every utakata.json shape written by init is read as valid', async () => {
  // schemaVersion 1 has always been written by init; palette was added later
  // as an optional field. Unknown extra fields are additive and tolerated.
  const shapes = {
    'first init (no palette)': {},
    'with palette': {
      palette: {
        light: { primary: '#6d28d9', 'on-primary': '#ffffff' },
        dark: { primary: '#c4b5fd', 'on-primary': '#1e1535' },
      },
    },
    'with a URL registry and an extra field': {
      registry: 'https://example.com/registry/v1',
      futureField: true,
    },
  };
  for (const [name, config] of Object.entries(shapes))
    await temp(async (root) => {
      const cwd = await app(root);
      await installSource(cwd, { config });
      const { code, report } = info(['--cwd', cwd]);
      assert.equal(code, 0, name);
      assert.equal(report.source.configStatus, 'valid', name);
      assert.equal(report.mode, 'source', name);
      assert.equal(report.source.originVersion, null, name);
    });
});

test('a utakata.json without schemaVersion is not guessed', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await installSource(cwd, { config: { schemaVersion: undefined } });
    const { code, report } = info(['--cwd', cwd]);
    assert.equal(code, 1);
    assert.equal(report.source.configStatus, 'unsupported');
    assert.equal(report.mode, 'unknown');
    assert.deepEqual(report.source.files, []);
    assert.ok(codes(report).includes('UNSUPPORTED_SCHEMA'));
  }));

// --- Unreadable files (permissions do not apply to root) ---------------------

const unreadable = {
  skip: process.platform === 'win32' || isRoot,
};

test(
  'an unreadable utakata.json is reported as unreadable',
  unreadable,
  async () =>
    temp(async (root) => {
      const cwd = await app(root);
      await installSource(cwd);
      await chmod(join(cwd, 'utakata.json'), 0o000);
      const { code, report } = info(['--cwd', cwd]);
      assert.equal(code, 1);
      assert.equal(report.status, 'partial');
      assert.equal(report.mode, 'unknown');
      assert.equal(report.source.configStatus, 'unreadable');
      assert.ok(codes(report).includes('PROJECT_UNREADABLE'));
      assert.ok(!codes(report).includes('CONFIG_INVALID'));
    }),
);

test(
  'an unreadable package.json yields error JSON and exit 1',
  unreadable,
  async () =>
    temp(async (root) => {
      const cwd = await app(root);
      await chmod(join(cwd, 'package.json'), 0o000);
      const { code, report } = info(['--cwd', cwd]);
      assert.equal(code, 1);
      assert.equal(report.status, 'error');
      assert.equal(report.npm, null);
      const [problem] = report.diagnostics;
      assert.equal(problem.code, 'PROJECT_UNREADABLE');
      assert.match(problem.message, /Cannot read .*EACCES/);
    }),
);

test(
  'an unreadable node_modules keeps source data in a partial report',
  unreadable,
  async () =>
    temp(async (root) => {
      const cwd = await app(root, 'app', { '@utakata-ui/react': '^1.0.0' });
      await installPackage(cwd);
      await installSource(cwd);
      const modules = join(cwd, 'node_modules');
      await chmod(modules, 0o000);
      try {
        const { code, report } = info(['--cwd', cwd]);
        assert.equal(code, 1);
        assert.equal(report.status, 'partial');
        assert.equal(report.npm.resolutionStatus, 'error');
        assert.equal(report.npm.resolvedVersion, null);
        assert.equal(report.mode, 'source');
        assert.ok(codes(report).includes('PROJECT_UNREADABLE'));
      } finally {
        await chmod(modules, 0o755);
      }
    }),
);

test('an unreadable --cwd yields error JSON and exit 1', unreadable, async () =>
  temp(async (root) => {
    const cwd = await app(root);
    await chmod(cwd, 0o000);
    try {
      const { code, report } = info(['--cwd', join(cwd, 'src')]);
      assert.equal(code, 1);
      assert.equal(report.status, 'error');
      assert.equal(report.project.root, null);
      assert.ok(codes(report).includes('PROJECT_UNREADABLE'));
    } finally {
      await chmod(cwd, 0o755);
    }
  }),
);
