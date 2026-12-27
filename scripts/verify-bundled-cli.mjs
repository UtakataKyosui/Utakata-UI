import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { isBuiltin } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import ts from 'typescript';
import { build } from 'vite';

// Checks the utakata-ui CLI inside a packed @utakata-ui/react tarball:
// the file set is closed, no public entry reaches Node-only code, the CLI's own
// tests pass on the shipped files, and npm and pnpm can run it.
const repoRoot = resolve(import.meta.dirname, '..');
const packageName = '@utakata-ui/react';
const cliDirectory = 'dist/cli';
const executable = 'utakata-ui';
const exec = promisify(execFile);

const read = (file) => readFileSync(file, 'utf8');
const readJson = (path) => JSON.parse(read(path));
const inside = (directory, path) => path.startsWith(`${directory}${sep}`);
const packageOf = (specifier) =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');

function references(file) {
  const text = read(file);
  if (file.endsWith('.css'))
    return {
      imports: [...text.matchAll(/@import\s+(?:url\()?['"]([^'"]+)/g)].map(
        (match) => match[1],
      ),
      types: [],
    };
  const info = ts.preProcessFile(text, true, true);
  return {
    imports: [...info.importedFiles, ...info.referencedFiles].map(
      (item) => item.fileName,
    ),
    types: info.typeReferenceDirectives.map((item) => item.fileName),
  };
}

// Declarations import './Button.js', which stands for './Button.d.ts'.
function target(file, specifier) {
  const path = resolve(dirname(file), specifier);
  return file.endsWith('.d.ts') ? path.replace(/\.js$/, '.d.ts') : path;
}

function walk(entries, visit) {
  const seen = new Set();
  const queue = [...entries];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    queue.push(...visit(file, references(file)));
  }
  return seen;
}

function manifestProblems({ engines, exports, scripts, ...metadata }) {
  const rules = [
    [engines, 'package.json limits engines'],
    [
      scripts.preinstall ?? scripts.install ?? scripts.postinstall,
      'package.json runs a script when consumers install it',
    ],
    [
      JSON.stringify(metadata).includes('workspace:'),
      'package.json contains a workspace reference',
    ],
    [
      JSON.stringify(exports).includes(`${cliDirectory}/`),
      'exports publish the CLI',
    ],
  ];
  return rules.flatMap(([broken, problem]) => (broken ? [problem] : []));
}

function binProblems(entry) {
  const problems = [];
  if (!read(entry).startsWith('#!/usr/bin/env node\n'))
    problems.push('bin has no Node shebang');
  if ((statSync(entry).mode & 0o111) !== 0o111)
    problems.push('bin is not executable');
  return problems;
}

// The CLI package's `files` field stays the list of what the CLI needs.
function missingCliFiles(cliRoot) {
  const cwd = join(repoRoot, 'packages/cli');
  const { files } = readJson(join(cwd, 'package.json'));
  // `dist` is compiled at build time; the import graph covers its files.
  return ['LICENSE', 'README.md', ...files.filter((file) => file !== 'dist')]
    .flatMap((pattern) => globSync(pattern, { cwd }))
    .filter((file) => !existsSync(join(cliRoot, file)))
    .map((file) => `missing CLI file: ${file}`);
}

function cliImportProblem(cliRoot, file, specifier) {
  if (!specifier.startsWith('.'))
    return isBuiltin(specifier) ? undefined : `needs the package ${specifier}`;
  const path = target(file, specifier);
  if (!inside(cliRoot, path)) return `reaches outside the CLI: ${specifier}`;
  return existsSync(path) ? undefined : `imports a missing file: ${specifier}`;
}

function cliProblems(root, metadata) {
  const cliRoot = join(root, cliDirectory);
  const bin = metadata.bin?.[executable];
  if (!bin) return [`package.json has no ${executable} bin`];
  const entry = join(root, bin);
  if (!existsSync(entry)) return [`bin target is missing: ${bin}`];
  const problems = [
    ...binProblems(entry),
    ...missingCliFiles(cliRoot),
    ...globSync('**/*.d.ts', { cwd: cliRoot }).map(
      (file) => `CLI ships declarations: ${file}`,
    ),
  ];
  walk([entry], (file, { imports }) =>
    imports.flatMap((specifier) => {
      const problem = cliImportProblem(cliRoot, file, specifier);
      if (problem) problems.push(`${relative(root, file)} ${problem}`);
      return problem || !specifier.startsWith('.')
        ? []
        : [target(file, specifier)];
    }),
  );
  return problems;
}

function libraryImportProblem(root, allowed, file, specifier) {
  if (!specifier.startsWith('.')) {
    if (isBuiltin(specifier)) return `imports the Node module ${specifier}`;
    return allowed.has(packageOf(specifier))
      ? undefined
      : `imports an undeclared package: ${specifier}`;
  }
  const path = target(file, specifier);
  if (inside(join(root, cliDirectory), path))
    return `imports the CLI: ${specifier}`;
  return inside(root, path) && existsSync(path)
    ? undefined
    : `imports a missing file: ${specifier}`;
}

function libraryProblems(root, metadata) {
  const problems = [];
  const allowed = new Set([
    ...Object.keys(metadata.dependencies),
    ...Object.keys(metadata.peerDependencies),
  ]);
  const entries = Object.values(metadata.exports)
    .flatMap((value) =>
      typeof value === 'string' ? [value] : Object.values(value),
    )
    .map((path) => join(root, path));
  const seen = walk(entries, (file, { imports, types }) => {
    const from = relative(root, file);
    if (types.includes('node')) problems.push(`${from} references Node types`);
    if (file.endsWith('.d.ts') && /\bNodeJS\.|\bBuffer\b/.test(read(file)))
      problems.push(`${from} exposes a Node type`);
    return imports.flatMap((specifier) => {
      const problem = libraryImportProblem(root, allowed, file, specifier);
      if (problem) problems.push(`${from} ${problem}`);
      return problem || !specifier.startsWith('.')
        ? []
        : [target(file, specifier)];
    });
  });
  // An empty walk must not count as a pass.
  if (seen.size < 100) problems.push(`only ${seen.size} library files checked`);
  return problems;
}

function packageProblems(root) {
  const metadata = readJson(join(root, 'package.json'));
  return [
    ...manifestProblems(metadata),
    ...cliProblems(root, metadata),
    ...libraryProblems(root, metadata),
  ];
}

// Each control breaks the package in one way that the checks must report.
function verifyControls(root) {
  const append = (file, text) => [file, (source) => `${source}\n${text}\n`];
  const manifest = (edit) => [
    'package.json',
    (source) => {
      const value = JSON.parse(source);
      edit(value);
      return JSON.stringify(value);
    },
  ];
  const bin = `${cliDirectory}/bin/utakata-ui.mjs`;
  const controls = [
    [manifest((value) => delete value.bin), /has no utakata-ui bin/],
    [manifest((value) => (value.engines = { node: '>=22' })), /limits engines/],
    [
      manifest((value) => (value.scripts.postinstall = 'node x.mjs')),
      /runs a script/,
    ],
    [
      manifest((value) => (value.dependencies['lism-css'] = 'workspace:*')),
      /workspace reference/,
    ],
    [
      manifest((value) => (value.exports['./cli'] = `./${bin}`)),
      /publish the CLI/,
    ],
    [[bin, undefined], /bin target is missing/],
    [[bin, (source) => source.replace(/^#!.*\n/, '')], /no Node shebang/],
    [[`${cliDirectory}/src/config.mjs`, undefined], /imports a missing file/],
    [[`${cliDirectory}/dist/a11y/check.js`, undefined], /imports a missing/],
    [[`${cliDirectory}/info.schema.json`, undefined], /missing CLI file/],
    [
      append(
        `${cliDirectory}/src/files.mjs`,
        "import '../../../../cli/src/files.mjs';",
      ),
      /reaches outside the CLI/,
    ],
    [
      append(`${cliDirectory}/src/files.mjs`, "import 'react';"),
      /needs the package react/,
    ],
    [
      append('dist/components/Button.js', "import '../cli/src/info.mjs';"),
      /Button\.js imports the CLI/,
    ],
    [
      append('dist/components/Button.js', "import 'node:fs';"),
      /Button\.js imports the Node module/,
    ],
    [
      append(
        'dist/components/Button.d.ts',
        "export type Leak = import('node:fs').Stats;",
      ),
      /Button\.d\.ts imports the Node module/,
    ],
    [
      [
        'dist/index.d.ts',
        (source) => `/// <reference types="node" />\n${source}`,
      ],
      /references Node types/,
    ],
    [
      append(
        'dist/components/Button.d.ts',
        'export type Leak = NodeJS.Timeout;',
      ),
      /exposes a Node type/,
    ],
  ];
  for (const [[file, edit], expected] of controls) {
    const path = join(root, file);
    const backup = `${path}.original`;
    const { mode } = statSync(path);
    renameSync(path, backup);
    try {
      if (edit) {
        writeFileSync(path, edit(read(backup)));
        chmodSync(path, mode);
      }
      assert.match(packageProblems(root).join('\n'), expected, file);
    } finally {
      rmSync(path, { force: true });
      renameSync(backup, path);
    }
  }
  chmodSync(join(root, bin), 0o644);
  try {
    assert.match(packageProblems(root).join('\n'), /not executable/);
  } finally {
    chmodSync(join(root, bin), 0o755);
  }
  assert.deepEqual(packageProblems(root), [], 'controls restore the package');
}

// Runs the CLI's own tests, unchanged, against the shipped files. The tests
// also read docs pages, so those directories are linked into the same layout.
function runCliTests(root, directory) {
  const packages = join(directory, 'suite/packages');
  const cli = join(packages, 'cli');
  cpSync(join(root, cliDirectory), cli, { recursive: true });
  cpSync(join(repoRoot, 'packages/cli/tests'), join(cli, 'tests'), {
    recursive: true,
  });
  for (const name of ['docs', 'react'])
    symlinkSync(join(repoRoot, 'packages', name), join(packages, name));
  const tests = readdirSync(join(cli, 'tests')).filter((name) =>
    name.endsWith('.test.mjs'),
  );
  assert.ok(tests.length >= 6, 'CLI tests are missing');
  execFileSync(
    process.execPath,
    ['--test', ...tests.map((name) => join('tests', name))],
    { cwd: cli, stdio: 'inherit' },
  );
}

function project(directory, name) {
  const path = join(directory, name);
  mkdirSync(path, { recursive: true });
  writeFileSync(
    join(path, 'package.json'),
    JSON.stringify({ name, private: true, type: 'module' }),
  );
  // Reports print resolved paths, and the temporary directory may be a link.
  return realpathSync(path);
}

async function verifyInstalled(directory, archive, version) {
  const apps = {
    npm: {
      install: ['install', '--ignore-scripts', '--no-audit', '--no-fund'],
      run: ['exec', '--no', '--', executable],
    },
    pnpm: {
      install: ['add', '--ignore-scripts'],
      run: ['exec', executable],
    },
  };
  const paths = {};
  for (const [manager, { install, run }] of Object.entries(apps)) {
    const cwd = project(directory, `${manager}-app`);
    paths[manager] = cwd;
    execFileSync(manager, [...install, archive], { cwd, stdio: 'inherit' });
    const help = await exec(manager, [...run, '--help'], { cwd });
    assert.match(help.stdout, /utakata-ui init --registry/, manager);
    const info = await exec(manager, [...run, 'info', '--json'], { cwd });
    const report = JSON.parse(info.stdout);
    assert.equal(report.mode, 'npm', manager);
    assert.equal(report.npm.resolvedVersion, version, manager);
    assert.ok(report.npm.manifestPath, manager);
  }
  return paths;
}

// Only @utakata-ui/react comes from this server; its dependencies still come
// from the configured registry.
async function withRegistry(archive, metadata, run) {
  const body = readFileSync(archive);
  const server = createServer((request, response) => {
    if (request.url === '/react.tgz') return response.end(body);
    if (decodeURIComponent(request.url) !== `/${packageName}`)
      return response.writeHead(404).end();
    const { port } = server.address();
    response.setHeader('Content-Type', 'application/json');
    response.end(
      JSON.stringify({
        name: packageName,
        'dist-tags': { latest: metadata.version },
        versions: {
          [metadata.version]: {
            ...metadata,
            dist: {
              tarball: `http://127.0.0.1:${port}/react.tgz`,
              integrity: `sha512-${createHash('sha512').update(body).digest('base64')}`,
              shasum: createHash('sha1').update(body).digest('hex'),
            },
          },
        },
      }),
    );
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  try {
    await run(`http://127.0.0.1:${server.address().port}/`);
  } finally {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
}

// Temporary runs with a pinned version, against an application that has
// another version installed: `info` must report the application's version.
async function verifyTemporaryRuns(directory, archive, metadata) {
  const app = project(directory, 'older-app');
  const installed = join(app, 'node_modules', packageName);
  mkdirSync(installed, { recursive: true });
  writeFileSync(
    join(installed, 'package.json'),
    JSON.stringify({ name: packageName, version: '0.0.9' }),
  );
  const cwd = join(directory, 'temporary');
  mkdirSync(cwd);
  // Fresh caches: an earlier run may have cached the same version.
  const env = {
    ...process.env,
    npm_config_cache: join(directory, 'npm-cache'),
    XDG_CACHE_HOME: join(directory, 'pnpm-cache'),
  };
  const pinned = `${packageName}@${metadata.version}`;
  await withRegistry(archive, metadata, async (url) => {
    writeFileSync(join(cwd, '.npmrc'), `@utakata-ui:registry=${url}\n`);
    for (const [command, ...args] of [
      ['npx', '--yes', pinned],
      ['pnpm', 'dlx', pinned],
      ['npm', 'exec', '--yes', `--package=${archive}`, '--', executable],
      ['pnpm', `--package=${archive}`, 'dlx', executable],
    ]) {
      const label = [command, ...args].join(' ');
      const { stdout } = await exec(
        command,
        [...args, 'info', '--json', '--cwd', app],
        { cwd, env, timeout: 180_000 },
      );
      const report = JSON.parse(stdout);
      assert.equal(report.npm.resolvedVersion, '0.0.9', label);
      assert.equal(report.npm.packageRoot, installed, label);
    }
  });
}

// Vite replaces Node modules in browser builds with this placeholder module.
const nodeModule = /__vite-browser-external|\/dist\/cli\//;

async function browserModules(app, name, source) {
  const root = join(app, name);
  mkdirSync(root);
  writeFileSync(join(root, 'main.js'), source);
  writeFileSync(
    join(root, 'index.html'),
    '<!doctype html><html lang="en"><title>x</title><script type="module" src="./main.js"></script></html>',
  );
  const { output } = await build({
    root,
    configFile: false,
    logLevel: 'silent',
    build: { write: false },
  });
  return output.flatMap((item) => item.moduleIds ?? []);
}

async function verifyBrowserBundle(app) {
  const modules = await browserModules(
    app,
    'browser',
    `import * as library from '${packageName}';
import { componentManifest } from '${packageName}/manifest';
import '${packageName}/styles.css';
globalThis.library = { ...library, componentManifest };`,
  );
  const nodeOnly = (ids) => ids.filter((id) => nodeModule.test(id));
  assert.ok(
    modules.some((id) => id.endsWith('/dist/components/Button.js')),
    'the browser build must contain the library',
  );
  assert.deepEqual(nodeOnly(modules), [], 'the browser build has Node code');
  // Control: the same check must notice an application that bundles the CLI.
  const leaked = await browserModules(
    app,
    'browser-control',
    `import * as cli from '../node_modules/${packageName}/${cliDirectory}/src/palette.mjs';
import * as fs from 'node:fs/promises';
globalThis.leak = [cli, fs];`,
  );
  assert.equal(nodeOnly(leaked).length, 2, 'a bundled CLI must be detected');
}

function directorySize(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .reduce(
      (total, entry) =>
        total + statSync(join(entry.parentPath, entry.name)).size,
      0,
    );
}

export async function verifyBundledCli(archive) {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-bundled-cli-'));
  try {
    execFileSync('tar', ['-xzf', archive, '-C', directory]);
    const root = join(directory, 'package');
    const metadata = readJson(join(root, 'package.json'));
    assert.deepEqual(packageProblems(root), []);
    verifyControls(root);
    runCliTests(root, directory);
    const apps = await verifyInstalled(directory, archive, metadata.version);
    await verifyBrowserBundle(apps.npm);
    await verifyTemporaryRuns(directory, archive, metadata);
    // init, list, add, a11y and dry-run through the package name.
    execFileSync(
      process.execPath,
      [join(import.meta.dirname, 'verify-cli-package.mjs'), archive],
      { stdio: 'inherit' },
    );
    const kilobytes = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
    console.log(
      `Bundled CLI verified in ${packageName}@${metadata.version}: closed files, no Node code in public entries, CLI tests, npm/pnpm local and temporary runs. Tarball ${kilobytes(statSync(archive).size)}; unpacked ${kilobytes(directorySize(root))}, CLI ${kilobytes(directorySize(join(root, cliDirectory)))}.`,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2])
    throw new Error('Usage: node scripts/verify-bundled-cli.mjs <react.tgz>');
  await verifyBundledCli(resolve(process.argv[2]));
}
