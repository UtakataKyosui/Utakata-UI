import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  connectMcp,
  DeliveryError,
  defaultOutput,
  evaluateRecipeSearch,
  expectedRoutes,
  fetchMarkdown,
  packReact,
  readPackedRelease,
  recipeQueries,
  remoteOrigin,
  requireSearchHits,
  startDeliveryServer,
  verifyDeliveryRoutes,
  verifyPublishedRelease,
} from './verify-delivery-routes.mjs';

// UTAKATA_REACT_TARBALL reuses an archive CI already packed.
const packed = process.env.UTAKATA_REACT_TARBALL ? undefined : packReact();
const archive = process.env.UTAKATA_REACT_TARBALL ?? packed;
const temporary = packed ? [dirname(packed)] : [];
const staticFile = (path) =>
  readFileSync(join(defaultOutput, 'static', path), 'utf8');
const only = { components: ['Button'] };
let release;
let server;

before(async () => {
  release = await readPackedRelease(archive);
  server = await startDeliveryServer();
});
after(async () => {
  await server.close();
  for (const directory of temporary)
    rmSync(directory, { recursive: true, force: true });
});

// Runs `check` against a server whose delivery was changed by `tamper`.
async function withServer(tamper, check) {
  const tampered = await startDeliveryServer({ tamper });
  try {
    await check(tampered.origin);
  } finally {
    await tampered.close();
  }
}

// The check must fail with `code`, at the route that `where` names.
const rejectsAt = (origin, code, where) =>
  assert.rejects(verifyDeliveryRoutes(origin, release, only), (error) => {
    assert.equal(error.code, code, error.message);
    assert.match(error.message, where);
    return true;
  });
const markdownRoute = /\/components\/button\.md/;
const mcpRoute =
  /(?:MCP get_page|search_docs) \/(?:en\/)?components\/button|search_docs "Button"/;

// Rewrites the text of every MCP tools/call result.
const rewriteMcp = (rewrite) => async (request, response) => {
  if (new URL(request.url).pathname !== '/api/mcp') return response;
  const message = await response.json();
  for (const part of message.result?.content ?? [])
    if (part.type === 'text') part.text = rewrite(part.text);
  return Response.json(message, { status: response.status });
};

test('the served build delivers the packed release on every route for every component', async () => {
  const result = await verifyDeliveryRoutes(server.origin, release);
  const count = Object.keys(release.manifest.components).length * 2;
  assert.equal(result.version, release.version);
  assert.equal(result.markdownPages, count);
  assert.equal(result.mcpPages, count);
  assert.equal(result.searches.length, recipeQueries.length);
});

test('every query names a recipe published on the page it expects', () => {
  for (const { query, locale, recipe, route } of recipeQueries) {
    const pages = expectedRoutes({ locale, recipe });
    assert.ok(route ? pages.includes(route) : pages.length, query);
  }
  assert.equal(recipeQueries.filter(({ route }) => route).length, 6);
});

test('search misses are recorded for every query, and required ones fail', async () => {
  const [required, second] = recipeQueries;
  const measured = recipeQueries.find(({ route }) => !route);
  const search = async (query) => {
    if (query !== second.query) throw new DeliveryError('search-no-hit', query);
    return [{ route: '/components' }, { route: second.route }];
  };
  const evaluation = await evaluateRecipeSearch({ search }, [
    required,
    measured,
    second,
  ]);
  assert.deepEqual(
    evaluation.map(({ recipe, rank, results }) => ({ recipe, rank, results })),
    [
      { recipe: required.recipe, rank: 0, results: [] },
      { recipe: measured.recipe, rank: 0, results: [] },
      {
        recipe: second.recipe,
        rank: 2,
        results: ['/components', second.route],
      },
    ],
  );
  assert.throws(() => requireSearchHits(evaluation), { code: 'search-no-hit' });
  assert.doesNotThrow(() => requireSearchHits(evaluation.slice(1)));
});

test('a version that differs from the packed archive is detected', async () => {
  await assert.rejects(
    verifyDeliveryRoutes(server.origin, { ...release, version: '9.9.9' }, only),
    { code: 'version-mismatch', message: /\/version\.json version/ },
  );
  const version = JSON.parse(staticFile('version.json'));
  await withServer(
    {
      files: {
        '/version.json': JSON.stringify({ ...version, version: '0.0.0' }),
      },
    },
    (origin) =>
      rejectsAt(origin, 'version-mismatch', /\/version\.json version/),
  );
  await withServer({ files: { '/version.json': null } }, (origin) =>
    rejectsAt(origin, 'version-missing', /HTTP 404/),
  );
  // A page generated from another release or commit than /version.json.
  for (const stale of [
    (text) =>
      text.replace(
        `${release.name}\` ${release.version}`,
        `${release.name}\` 0.0.0`,
      ),
    (text) => text.replace(version.commit, '0000000deadb'),
  ]) {
    const page = staticFile('en/components/button.md');
    assert.notEqual(stale(page), page, 'fixture must change the page');
    await withServer(
      { files: { '/en/components/button.md': stale(page) } },
      (origin) => rejectsAt(origin, 'version-mismatch', markdownRoute),
    );
    await withServer({ render: rewriteMcp(stale) }, (origin) =>
      rejectsAt(origin, 'version-mismatch', mcpRoute),
    );
  }
});

// Repacks the archive after `edit(directory)` changed its files.
function repack(edit) {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-tampered-'));
  temporary.push(directory);
  execFileSync('tar', ['-xzf', archive, '-C', directory]);
  edit(join(directory, 'package'));
  const tampered = join(directory, 'tampered.tgz');
  execFileSync('tar', ['-czf', tampered, '-C', directory, 'package']);
  return tampered;
}

test('a packed archive that disagrees with itself is rejected', async () => {
  const versionChanged = repack((root) => {
    const file = join(root, 'package.json');
    const pkg = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({ ...pkg, version: '9.9.9' }));
  });
  await assert.rejects(readPackedRelease(versionChanged), {
    code: 'version-mismatch',
    message: /package\.json is @utakata-ui\/react@9\.9\.9/,
  });
  const exportRemoved = repack((root) => {
    const file = join(root, 'dist', 'index.d.ts');
    const declarations = readFileSync(file, 'utf8');
    const removed = declarations.replace(/^export \{ Button \}.*$/m, '');
    assert.notEqual(removed, declarations, 'fixture must remove Button');
    writeFileSync(file, removed);
  });
  await assert.rejects(readPackedRelease(exportRemoved), {
    code: 'api-missing',
    message: /packed types: Button\. /,
  });
});

test('a removed page is reported as missing on each route', async () => {
  await withServer({ files: { '/en/components/button.md': null } }, (origin) =>
    rejectsAt(
      origin,
      'page-missing',
      /\/en\/components\/button Markdown answered HTTP 404/,
    ),
  );
  await withServer(
    {
      files: {
        '/llms.txt': staticFile('llms.txt').replaceAll(
          '/en/components/button)',
          '/en/components/missing)',
        ),
      },
    },
    (origin) => rejectsAt(origin, 'page-missing', /llms\.txt does not link/),
  );
  await assert.rejects(
    fetchMarkdown(server.origin, '/components/no-such-component'),
    { code: 'page-missing', message: /HTTP 404/ },
  );
  const mcp = await connectMcp(server.origin);
  await assert.rejects(mcp.getPage('/components/no-such-component'), {
    code: 'page-missing',
    message:
      /No page found[\s\S]*installed @utakata-ui\/react\/manifest and type declarations/,
  });
});

test('a search without a hit is reported instead of answered', async () => {
  const mcp = await connectMcp(server.origin);
  await assert.rejects(mcp.search('zzqxvj'), {
    code: 'search-no-hit',
    message: /found nothing/,
  });
  await withServer(
    {
      render: rewriteMcp((text) =>
        text.trimStart().startsWith('[') ? '[]' : text,
      ),
    },
    (origin) =>
      rejectsAt(
        origin,
        'search-no-hit',
        /search_docs found nothing for "Button"/,
      ),
  );
});

test('an unavailable MCP endpoint is reported as unavailable', async () => {
  // Static hosting alone: the Markdown routes work, /api/mcp does not.
  await withServer({ functions: false }, async (origin) => {
    await fetchMarkdown(origin, '/components/button');
    await rejectsAt(
      origin,
      'mcp-unavailable',
      /\/api\/mcp initialize answered HTTP 404/,
    );
  });
  // A stopped server.
  const stopped = await startDeliveryServer();
  await stopped.close();
  await assert.rejects(connectMcp(stopped.origin), {
    code: 'mcp-unavailable',
    message: /could not be reached/,
  });
});

test('code, Props and composition lost on one route are detected', async () => {
  const component = release.manifest.components.Button;
  const markdown = staticFile('en/components/button.md');
  const losses = [
    (text) => text.replace('| `variant` |', '| removed |'),
    (text) => text.replace(component.composition, ''),
    (text) =>
      text.replace(/### Icon-only save button[\s\S]*?```tsx[\s\S]*?```/, ''),
  ];
  for (const lose of losses) {
    assert.notEqual(lose(markdown), markdown, 'fixture must change the page');
    await withServer(
      { files: { '/en/components/button.md': lose(markdown) } },
      (origin) => rejectsAt(origin, 'content-missing', markdownRoute),
    );
    await withServer({ render: rewriteMcp(lose) }, (origin) =>
      rejectsAt(origin, 'content-missing', mcpRoute),
    );
  }
  // Japanese pages are checked against the Japanese manifest text.
  const japanese = staticFile('components/button.md');
  await withServer(
    {
      files: {
        '/components/button.md': japanese.replace(
          '| `variant` |',
          '| removed |',
        ),
      },
    },
    (origin) =>
      rejectsAt(origin, 'content-missing', /\/components\/button\.md/),
  );
});

test('UTAKATA_DOCS_ORIGIN checks a deployed site instead of the local build', async () => {
  assert.equal(remoteOrigin(undefined), undefined);
  assert.equal(
    remoteOrigin('https://docs.example.com/en/components'),
    'https://docs.example.com',
  );
  assert.equal(remoteOrigin('http://127.0.0.1:4321'), 'http://127.0.0.1:4321');
  assert.throws(() => remoteOrigin('http://docs.example.com'), /must be https/);
  // The command-line entry, pointed at an already running server, verifies
  // that origin and starts no server of its own.
  // execFile, not execFileSync: the server runs in this process.
  const { stdout: output } = await promisify(execFile)(
    process.execPath,
    [
      fileURLToPath(new URL('./verify-delivery-routes.mjs', import.meta.url)),
      archive,
    ],
    {
      encoding: 'utf8',
      env: { ...process.env, UTAKATA_DOCS_ORIGIN: server.origin },
      timeout: 120_000,
    },
  );
  assert.match(output, new RegExp(`at ${server.origin} over HTTP`));
});

test('an expected source commit that the deployment does not serve is detected', async () => {
  const published = await verifyPublishedRelease(server.origin, release);
  // Full and abbreviated forms of the served commit both match.
  await verifyPublishedRelease(server.origin, {
    ...release,
    commit: published.commit,
  });
  await verifyPublishedRelease(server.origin, {
    ...release,
    commit: published.commit.slice(0, 7),
  });
  await assert.rejects(
    verifyPublishedRelease(server.origin, { ...release, commit: '0000000' }),
    (error) => {
      assert.equal(error.code, 'version-mismatch');
      assert.match(error.message, /expected source commit is 0000000/);
      return true;
    },
  );
});
