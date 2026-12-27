import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { writeRegistry } from '../packages/docs/scripts/generate-registry.mjs';

async function verifyHTTP(cwd, registry, spec) {
  const server = createServer(async (request, response) => {
    if (!/^\/(registry|button)\.json$/.test(request.url ?? '')) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader('Content-Type', 'application/json');
    response.end(await readFile(join(registry, request.url.slice(1))));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  try {
    const url = `http://127.0.0.1:${server.address().port}`;
    const { stdout } = await promisify(execFile)(
      'npm',
      [
        'exec',
        '--offline',
        '--yes',
        '--',
        spec,
        'add',
        'button',
        '--registry',
        url,
        '--cwd',
        cwd,
        '--dir',
        'http/components',
      ],
      { cwd, timeout: 30_000 },
    );
    assert.match(stdout, /create/);
    assert.match(
      await readFile(
        join(cwd, 'http/components/components/Button.tsx'),
        'utf8',
      ),
      /isIconOnly: true/,
    );
  } finally {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
}

if (!process.argv[2])
  throw new Error(
    'Usage: node scripts/verify-cli-package.mjs <cli.tgz | react.tgz>',
  );
const archive = resolve(process.argv[2]);
// Both @utakata-ui/cli and @utakata-ui/react provide the same utakata-ui bin.
const { name: packageName } = JSON.parse(
  execFileSync('tar', ['-xzOf', archive, 'package/package.json'], {
    encoding: 'utf8',
  }),
);
const bundled = packageName === '@utakata-ui/react';
const cwd = await mkdtemp(join(tmpdir(), 'utakata-cli-consumer-'));
try {
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({ private: true, type: 'module' }),
  );
  execFileSync(
    'npm',
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', archive],
    { cwd, stdio: 'inherit', timeout: 120_000 },
  );
  const packageRoot = join(cwd, 'node_modules', packageName);
  const metadata = JSON.parse(
    await readFile(join(packageRoot, 'package.json'), 'utf8'),
  );
  const spec = `${packageName}@${metadata.version}`;
  const cliRoot = bundled ? join(packageRoot, 'dist/cli') : packageRoot;
  const cli = join(cliRoot, 'bin/utakata-ui.mjs');
  assert.equal(join(packageRoot, metadata.bin['utakata-ui']), cli);
  if (!bundled)
    assert.equal(Object.keys(metadata.dependencies ?? {}).length, 0);
  for (const file of ['LICENSE', 'README.md'])
    assert.ok((await readFile(join(cliRoot, file))).length);
  const config = join(cwd, 'colors.json');
  const check = {
    name: 'body',
    kind: 'text',
    foreground: '#000',
    background: '#fff',
    conveysMeaning: false,
  };
  for (const [foreground, status] of [
    ['#000', 0],
    ['#777', 1],
    ['transparent', 2],
  ]) {
    await writeFile(config, JSON.stringify([{ ...check, foreground }]));
    const result = spawnSync(
      process.execPath,
      [cli, 'a11y', '--config', config, '--json'],
      {
        cwd,
        encoding: 'utf8',
        timeout: 30_000,
      },
    );
    assert.equal(result.status, status, result.stderr);
    if (status !== 2)
      assert.equal(JSON.parse(result.stdout)[0].violations.length, status);
    else assert.match(result.stderr, /Unsupported color/);
  }
  const registry = join(cwd, 'registry');
  await writeRegistry(registry);
  // The CLI runs below use --offline so the package resolves from the
  // installed tarball, which means init installs the components' dependencies
  // from the npm cache. Warm it here, so the check does not depend on an
  // earlier step (or a restored CI cache) having fetched them. The warm-up
  // lives outside the consumer project so it does not change what init sees.
  const { items } = JSON.parse(
    await readFile(join(registry, 'registry.json'), 'utf8'),
  );
  const specs = new Set();
  for (const { name } of items) {
    const item = JSON.parse(
      await readFile(join(registry, `${name}.json`), 'utf8'),
    );
    for (const [dependency, range] of Object.entries(item.dependencies ?? {}))
      specs.add(`${dependency}@${range}`);
  }
  // A throwaway install caches the whole dependency tree, which `npm cache
  // add` does not.
  const warm = await mkdtemp(join(tmpdir(), 'utakata-cli-cache-warm-'));
  try {
    await writeFile(
      join(warm, 'package.json'),
      JSON.stringify({ private: true }),
    );
    execFileSync(
      'npm',
      ['install', '--ignore-scripts', '--no-audit', '--no-fund', ...specs],
      { cwd: warm, stdio: 'inherit', timeout: 120_000 },
    );
  } finally {
    await rm(warm, { recursive: true, force: true });
  }
  const invoke = (...args) =>
    execFileSync(
      'npm',
      ['exec', '--offline', '--yes', '--', spec, ...args, '--cwd', cwd],
      { cwd, encoding: 'utf8', timeout: 120_000 },
    );
  assert.match(invoke('list', '--registry', registry), /button\tButton/);
  assert.match(
    invoke('init', '--registry', registry, '--dry-run'),
    /\[dry-run\]/,
  );
  await assert.rejects(readFile(join(cwd, 'utakata.json')), { code: 'ENOENT' });
  assert.match(
    invoke('add', 'button', 'field', '--registry', registry, '--dry-run'),
    /\[dry-run\]/,
  );
  await assert.rejects(readFile(join(cwd, 'src/components/utakata/LICENSE')), {
    code: 'ENOENT',
  });
  const palette = {
    light: { primary: '#6d28d9', 'on-primary': '#fff' },
    dark: { primary: '#c4b5fd', 'on-primary': '#1e1535' },
  };
  assert.match(
    invoke(
      'init',
      '--registry',
      registry,
      '--palette',
      JSON.stringify(palette),
    ),
    /utakata.json/,
  );
  assert.deepEqual(
    JSON.parse(await readFile(join(cwd, 'utakata.json'), 'utf8')).palette,
    palette,
  );
  const initializedPackage = JSON.parse(
    await readFile(join(cwd, 'package.json'), 'utf8'),
  );
  // npm saves the version it resolved, so a newer release in the same major
  // (for example ^1.10.0 for a ^1.9.0 request) is still a correct install.
  assertCaretAtLeast(initializedPackage.dependencies['lism-css'], '1.1.0');
  assertCaretAtLeast(
    initializedPackage.dependencies['@base-ui/react'],
    '1.9.0',
  );
  assert.ok(
    (await readFile(join(cwd, 'node_modules/lism-css/package.json'))).length >
      0,
  );
  const theme = await readFile(
    join(cwd, 'src/components/utakata/theme.css'),
    'utf8',
  );
  assert.match(theme, /--ui-color-primary: #6d28d9/);
  assert.equal(
    JSON.parse(await readFile(join(cwd, 'utakata.json'), 'utf8')).directory,
    'src/components/utakata',
  );
  assert.match(
    await readFile(
      join(cwd, 'src/components/utakata/styles/styles.css'),
      'utf8',
    ),
    /lism-css/,
  );
  await assert.rejects(
    readFile(join(cwd, 'src/components/utakata/components/Button.tsx')),
    { code: 'ENOENT' },
  );
  assert.match(invoke('list'), /button\tButton/);
  assert.match(invoke('add', 'button', 'field'), /pnpm add @base-ui\/react/);
  assert.match(
    await readFile(
      join(cwd, 'src/components/utakata/components/Button.tsx'),
      'utf8',
    ),
    /isIconOnly: true/,
  );
  assert.match(
    await readFile(
      join(cwd, 'src/components/utakata/styles/styles.css'),
      'utf8',
    ),
    /lism-css/,
  );
  assert.match(invoke('add', 'button', 'field'), /unchanged/);
  assert.equal(
    await readFile(join(cwd, 'src/components/utakata/theme.css'), 'utf8'),
    theme,
  );
  await assert.rejects(readFile(join(cwd, 'components.json')), {
    code: 'ENOENT',
  });
  const infoSchema = JSON.parse(
    await readFile(join(cliRoot, 'info.schema.json'), 'utf8'),
  );
  const infoRun = spawnSync(
    process.execPath,
    [cli, 'info', '--json', '--cwd', cwd],
    { cwd, encoding: 'utf8', timeout: 30_000 },
  );
  assert.equal(infoRun.status, 0, infoRun.stderr);
  const infoReport = JSON.parse(infoRun.stdout);
  // Required keys come first; later keys must be declared optional ones.
  const infoKeys = Object.keys(infoReport);
  assert.deepEqual(
    infoKeys.slice(0, infoSchema.required.length),
    infoSchema.required,
  );
  for (const key of infoKeys.slice(infoSchema.required.length))
    assert.ok(key in infoSchema.properties, `undeclared info key ${key}`);
  assert.equal(
    infoReport.schemaVersion,
    infoSchema.properties.schemaVersion.const,
  );
  // The installed library itself counts as npm usage next to copied source.
  assert.equal(infoReport.mode, bundled ? 'mixed' : 'source');
  assert.ok(
    infoReport.source.files.some((file) => file.endsWith('Button.tsx')),
  );
  await verifyHTTP(cwd, registry, spec);
  console.log(
    `Packed CLI in ${packageName}: package-name execution, init, saved defaults, list, dry-run, source installation, repeat installation, info JSON with its shipped schema, HTTP download and a11y exit codes passed.`,
  );
} finally {
  await rm(cwd, { recursive: true, force: true });
}

function assertCaretAtLeast(actual, minimum) {
  const parse = (version) => version.split('.').map(Number);
  assert.match(actual, /^\^\d+\.\d+\.\d+$/);
  const [major, minor, patch] = parse(actual.slice(1));
  const [minMajor, minMinor, minPatch] = parse(minimum);
  assert.equal(major, minMajor, `${actual} must stay on major ${minMajor}`);
  assert.ok(
    minor > minMinor || (minor === minMinor && patch >= minPatch),
    `${actual} must be at least ^${minimum}`,
  );
}
