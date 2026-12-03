import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmod,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const bin = new URL('../bin/utakata-ui.mjs', import.meta.url).pathname;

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
  await writeFile(join(packageRoot, 'dist/index.js'), 'export {};\n');
  await writeFile(join(packageRoot, 'dist/index.d.ts'), 'export {};\n');
  if (manifest)
    await writeFile(
      join(packageRoot, 'dist/metadata/manifest.js'),
      "throw new Error('info must never execute the manifest');\n",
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

function info(args, options) {
  const result = spawnSync(process.execPath, [bin, 'info', '--json', ...args], {
    encoding: 'utf8',
    ...options,
  });
  assert.equal(result.stderr, '', 'stderr must stay empty for handled states');
  return { code: result.status, report: JSON.parse(result.stdout) };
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

async function snapshot(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const files = new Map();
  for (const entry of entries)
    if (entry.isFile()) {
      const path = join(entry.parentPath, entry.name);
      files.set(path, await readFile(path, 'utf8'));
    }
  return files;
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

test('an unreadable package.json yields error JSON and exit 1', async () =>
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

test('info does not call fetch', async () =>
  temp(async (root) => {
    const cwd = await app(root);
    const result = spawnSync(
      process.execPath,
      [
        '--import',
        `data:text/javascript,globalThis.fetch=()=>{throw new Error('network')};`,
        bin,
        'info',
        '--json',
        '--cwd',
        cwd,
      ],
      { encoding: 'utf8' },
    );
    assert.equal(result.status, 0, result.stderr);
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
    assert.deepEqual(Object.keys(report), schema.required);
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
