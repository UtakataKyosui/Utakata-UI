// Verifies that the built docs deliver the same release as the packed npm
// archive over real HTTP: /version.json, llms.txt -> ja/en Markdown (also via
// Accept negotiation and HTML), and the HTTP MCP initialize -> tools/list ->
// search_docs -> get_page. The built Vercel output is served on 127.0.0.1 by
// a small interpreter of its route table that calls the built server function;
// nothing here reaches the deployed site or any other network host.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recipes } from './recipes.mjs';
import { slugOf } from './reference-model.mjs';
import { verifyPage } from './verify-agent-markdown.mjs';

export const defaultOutput = fileURLToPath(
  new URL('../.vercel/output/', import.meta.url),
);
const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));

/** What an agent should do when a delivery route fails, in every error. */
export const fallbackGuidance =
  'Do not infer APIs the delivered documentation does not show; read the installed @utakata-ui/react/manifest and type declarations instead.';

/**
 * A delivery failure an agent can act on. `code` is one of: version-missing,
 * version-mismatch, api-missing, page-missing, content-missing,
 * search-no-hit, mcp-unavailable, mcp-error.
 */
export class DeliveryError extends Error {
  constructor(code, message, options) {
    super(`${code}: ${message} ${fallbackGuidance}`, options);
    this.name = 'DeliveryError';
    this.code = code;
  }
}

// --- Packed archive -------------------------------------------------------

/** Packs packages/react the way CI and the release workflow do. */
export function packReact(
  destination = mkdtempSync(join(tmpdir(), 'utakata-pack-')),
) {
  const output = execFileSync(
    'npm',
    ['pack', './packages/react', '--pack-destination', destination, '--json'],
    {
      cwd: repositoryRoot,
      encoding: 'utf8',
      // Packing reads local files only; keep npm from checking for updates.
      env: { ...process.env, npm_config_update_notifier: 'false' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  return join(destination, JSON.parse(output)[0].filename);
}

// Value (non-type) names of `export { ... }` statements in a declaration file.
function valueExports(declarations) {
  const names = new Set();
  for (const [, statement, list] of declarations.matchAll(
    /^export (type )?\{([^}]*)\}/gm,
  )) {
    if (statement) continue;
    for (const item of list.split(',')) {
      const entry = item.trim();
      if (!entry || entry.startsWith('type ')) continue;
      names.add(entry.split(/\s+as\s+/).at(-1));
    }
  }
  return names;
}

// Extracts an archive and reads its package.json, manifest and declarations.
async function extractArchive(archive) {
  const directory = mkdtempSync(join(tmpdir(), 'utakata-release-'));
  try {
    execFileSync('tar', ['-xzf', resolve(archive), '-C', directory]);
    const root = join(directory, 'package');
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const { componentManifest } = await import(
      pathToFileURL(join(root, pkg.exports['./manifest'].import)).href
    );
    const declarations = readFileSync(
      join(root, pkg.exports['.'].types),
      'utf8',
    );
    return { pkg, manifest: componentManifest, declarations };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Reads the version, manifest and declared exports of a packed archive. */
export async function readPackedRelease(archive) {
  const { pkg, manifest, declarations } = await extractArchive(archive);
  if (
    pkg.name !== manifest.package?.name ||
    pkg.version !== manifest.package?.version
  )
    throw new DeliveryError(
      'version-mismatch',
      `packed package.json is ${pkg.name}@${pkg.version} but its manifest describes ${manifest.package?.name}@${manifest.package?.version}.`,
    );
  const exports = valueExports(declarations);
  const undeclared = Object.keys(manifest.components).filter(
    (name) => !exports.has(name),
  );
  if (undeclared.length)
    throw new DeliveryError(
      'api-missing',
      `packed manifest components are not exported by the packed types: ${undeclared.join(', ')}.`,
    );
  return {
    name: pkg.name,
    version: pkg.version,
    formatVersion: manifest.version,
    manifest,
    exports,
  };
}

// --- Local server for the built Vercel output -----------------------------

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mdx': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const substitute = (template, match) =>
  template.replace(/\$(\d+)/g, (_, index) => match[Number(index)] ?? '');

function conditionHolds(condition, headers) {
  if (condition.type !== 'header')
    throw new Error(`Unsupported route condition type: ${condition.type}`);
  const value = headers.get(condition.key);
  if (value === null) return false;
  return (
    condition.value === undefined || new RegExp(condition.value).test(value)
  );
}

const routeApplies = (route, headers) =>
  (route.has ?? []).every((condition) => conditionHolds(condition, headers)) &&
  !(route.missing ?? []).some((condition) =>
    conditionHolds(condition, headers),
  );

// Reads a Build Output (v3) route table, split around its filesystem phase.
async function readRoutes(output) {
  const config = JSON.parse(
    await readFile(join(output, 'config.json'), 'utf8'),
  );
  assert.equal(config.version, 3, 'Unsupported Build Output API version');
  for (const route of config.routes)
    if (route.handle && route.handle !== 'filesystem')
      throw new Error(`Unsupported route phase: ${route.handle}`);
  const split = config.routes.findIndex(
    (route) => route.handle === 'filesystem',
  );
  return {
    before: config.routes.slice(0, split),
    after: config.routes.slice(split + 1),
    overrides: config.overrides ?? {},
  };
}

// Matches one route against the current path and request headers, and adds
// its headers to the response; undefined when it does not apply.
function applyRoute(route, path, request, headers) {
  const match = new RegExp(route.src).exec(path);
  if (!match || !routeApplies(route, request.headers)) return undefined;
  for (const [key, value] of Object.entries(route.headers ?? {}))
    headers.set(key, substitute(value, match));
  return match;
}

function decodePath(pathname) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
}

const staticCandidates = (path) => [
  path,
  `${path}.html`,
  `${path.replace(/\/$/, '')}/index.html`,
];

// A tampered replacement for `candidate`: a file, `null` (removed) or undefined.
function tamperedFile(files, candidate) {
  if (!Object.hasOwn(files, candidate)) return undefined;
  if (files[candidate] === null) return null;
  return {
    body: Buffer.from(files[candidate]),
    type: contentTypes[extname(candidate)],
  };
}

// A file under `root`; null when absent, throws when the path leaves `root`.
function diskFile({ root, overrides }, candidate) {
  const file = resolve(root, `.${candidate}`);
  if (!file.startsWith(root + sep))
    throw new Error(`Path outside the static root: ${candidate}`);
  if (!existsSync(file) || !statSync(file).isFile()) return null;
  return {
    body: readFileSync(file),
    type:
      overrides[candidate.slice(1)]?.contentType ??
      contentTypes[extname(file)] ??
      'application/octet-stream',
  };
}

// A static file by URL path: a tampered replacement or one under `root`.
function findStatic(site, pathname) {
  const path = decodePath(pathname);
  if (path === undefined) return undefined;
  for (const candidate of staticCandidates(path)) {
    const tampered = tamperedFile(site.files, candidate);
    const file = tampered === undefined ? diskFile(site, candidate) : tampered;
    if (file) return file;
  }
  return undefined;
}

// The default export of a built function (`{ fetch(request) }`), if any.
async function loadFunction(output, name, cache) {
  const directory = join(output, 'functions', `${name}.func`);
  if (!existsSync(directory)) return undefined;
  if (!cache.has(name)) {
    const vc = JSON.parse(
      readFileSync(join(directory, '.vc-config.json'), 'utf8'),
    );
    const module = await import(
      pathToFileURL(join(directory, vc.handler)).href
    );
    cache.set(name, module.default);
  }
  return cache.get(name);
}

function createRouter({ output, routes, tamper }) {
  const site = {
    root: join(output, 'static'),
    files: tamper.files ?? {},
    overrides: routes.overrides,
  };
  const functions = new Map();
  const send = (headers, status, body, type) => {
    if (type) headers.set('content-type', type);
    return new Response(body, { status, headers });
  };
  const invoke = async (handler, request, headers) => {
    let response = await handler.fetch(request);
    if (tamper.render) response = await tamper.render(request, response);
    for (const [key, value] of response.headers) headers.set(key, value);
    return new Response(response.body, { status: response.status, headers });
  };

  // Routes before the filesystem: headers, redirects and rewrites.
  const rewrite = (request, headers) => {
    let path = new URL(request.url).pathname;
    for (const route of routes.before) {
      const match = applyRoute(route, path, request, headers);
      if (!match) continue;
      if (route.status && !route.dest) return { redirect: route.status };
      if (route.dest) path = substitute(route.dest, match);
      if (!route.continue) break;
    }
    return { path };
  };

  // A function for a route destination, unless static hosting is simulated.
  const functionFor = (destination) =>
    tamper.functions === false
      ? undefined
      : loadFunction(output, destination, functions);

  // A route's destination: a function's response or a static file.
  const serve = async (route, match, request, headers) => {
    const destination = substitute(route.dest ?? '', match);
    if (!destination) return undefined;
    const handler = await functionFor(destination);
    if (handler) return invoke(handler, request, headers);
    const file = findStatic(site, destination);
    return file && send(headers, route.status ?? 200, file.body, file.type);
  };

  // Routes after the filesystem: functions and error pages.
  const fallback = async (path, request, headers) => {
    for (const route of routes.after) {
      const match = applyRoute(route, path, request, headers);
      if (!match) continue;
      const response = await serve(route, match, request, headers);
      if (response) return response;
      if (!route.continue) break;
    }
    return send(headers, 404, 'Not Found', 'text/plain; charset=utf-8');
  };

  return async (request) => {
    const headers = new Headers();
    const { path, redirect } = rewrite(request, headers);
    if (redirect) return send(headers, redirect, null);
    const file = findStatic(site, path);
    if (file) return send(headers, 200, file.body, file.type);
    return fallback(path, request, headers);
  };
}

async function toRequest(incoming, origin) {
  const chunks = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  return new Request(`${origin}${incoming.url}`, {
    method: incoming.method,
    headers: Object.entries(incoming.headers).flatMap(([key, value]) =>
      Array.isArray(value) ? value.map((item) => [key, item]) : [[key, value]],
    ),
    body: body.length ? body : undefined,
  });
}

/**
 * Serves a Vercel Build Output (v3) directory on 127.0.0.1: its route table
 * (headers, redirects, `has`/`missing` rewrites, the filesystem phase and
 * function routes) over `static/` and the built server functions. Only the
 * route features this build uses are supported; anything else throws.
 *
 * `tamper` exists for negative controls: `files` replaces (string) or removes
 * (null) static files by URL path, `functions: false` serves the static files
 * alone, as static hosting would, and `render(request, response)` may replace
 * a function response.
 */
export async function startDeliveryServer({
  output = defaultOutput,
  tamper = {},
} = {}) {
  const route = createRouter({
    output,
    routes: await readRoutes(output),
    tamper,
  });
  let origin;
  const server = createServer(async (incoming, outgoing) => {
    try {
      const response = await route(await toRequest(incoming, origin));
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      outgoing.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      outgoing.end(String(error?.stack ?? error));
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
  return {
    origin,
    close: () =>
      new Promise((done) => {
        server.closeAllConnections();
        server.close(done);
      }),
  };
}

// --- HTTP clients ---------------------------------------------------------

async function get(origin, path, accept) {
  try {
    return await fetch(new URL(path, origin), {
      headers: accept ? { accept } : {},
      redirect: 'manual',
    });
  } catch (error) {
    throw new DeliveryError(
      'page-missing',
      `${path} could not be fetched (${error.cause?.code ?? error.message}).`,
      { cause: error },
    );
  }
}

/** The /version.json of the served build. */
export async function fetchPublishedVersion(origin) {
  const response = await get(origin, '/version.json', 'application/json');
  if (!response.ok)
    throw new DeliveryError(
      'version-missing',
      `/version.json answered HTTP ${response.status}.`,
    );
  return response.json();
}

/** A page's Markdown from `<route>.md`, or with `Accept: text/markdown`. */
export async function fetchMarkdown(origin, route, { negotiate = false } = {}) {
  const response = negotiate
    ? await get(origin, route, 'text/markdown')
    : await get(origin, `${route}.md`);
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || !type.startsWith('text/markdown'))
    throw new DeliveryError(
      'page-missing',
      `${route} Markdown${negotiate ? ' (Accept: text/markdown)' : ''} answered HTTP ${response.status} ${type}.`,
    );
  return response.text();
}

async function fetchHtml(origin, route) {
  const response = await get(origin, route, 'text/html');
  if (!response.ok)
    throw new DeliveryError(
      'page-missing',
      `${route} HTML answered HTTP ${response.status}.`,
    );
  return response.text();
}

// One JSON-RPC message to the MCP endpoint; unreachable is mcp-unavailable.
async function postMcp(endpoint, message, protocolVersion) {
  try {
    return await fetch(endpoint, {
      method: 'POST',
      headers: {
        accept: 'application/json, text/event-stream',
        'content-type': 'application/json',
        ...(protocolVersion ? { 'mcp-protocol-version': protocolVersion } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', ...message }),
    });
  } catch (error) {
    throw new DeliveryError(
      'mcp-unavailable',
      `${endpoint.pathname} could not be reached (${error.cause?.code ?? error.message}).`,
      { cause: error },
    );
  }
}

class McpClient {
  #endpoint;
  #id = 0;
  #protocolVersion;

  constructor(endpoint) {
    this.#endpoint = endpoint;
  }

  async request(method, params) {
    const response = await postMcp(
      this.#endpoint,
      { id: ++this.#id, method, params },
      this.#protocolVersion,
    );
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !type.includes('application/json'))
      throw new DeliveryError(
        'mcp-unavailable',
        `${this.#endpoint.pathname} ${method} answered HTTP ${response.status} ${type}.`,
      );
    const message = await response.json();
    if (message.error)
      throw new DeliveryError(
        'mcp-error',
        `${method} failed: ${message.error.message}`,
      );
    return message.result;
  }

  async initialize() {
    this.initialized = await this.request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'utakata-delivery-check', version: '1' },
    });
    this.#protocolVersion = this.initialized.protocolVersion;
    await postMcp(
      this.#endpoint,
      { method: 'notifications/initialized' },
      this.#protocolVersion,
    );
    return this;
  }

  async listTools() {
    return (await this.request('tools/list', {})).tools;
  }

  async #tool(name, args) {
    const result = await this.request('tools/call', { name, arguments: args });
    return {
      text: result.content?.map((part) => part.text).join('') ?? '',
      isError: result.isError === true,
    };
  }

  /** `search_docs` results; throws search-no-hit when there are none. */
  async search(query, options = {}) {
    const { text, isError } = await this.#tool('search_docs', {
      query,
      ...options,
    });
    if (isError)
      throw new DeliveryError('mcp-error', `search_docs ${query}: ${text}`);
    const results = JSON.parse(text);
    if (!results.length)
      throw new DeliveryError(
        'search-no-hit',
        `search_docs found nothing for "${query}".`,
      );
    return results;
  }

  /** A page's Markdown from `get_page`; throws page-missing for an unknown route. */
  async getPage(route) {
    const { text, isError } = await this.#tool('get_page', { route });
    if (isError)
      throw new DeliveryError('page-missing', `get_page ${route}: ${text}`);
    return text;
  }
}

/** Opens an HTTP MCP client for `<origin>/api/mcp` (stateless JSON mode). */
export const connectMcp = (origin, route = '/api/mcp') =>
  new McpClient(new URL(route, origin)).initialize();

// --- Verification ---------------------------------------------------------

function verifyVersionLine(document, release, published, context) {
  const flat = document.replace(/<[^>]+>|`/g, '').replace(/\s+/g, ' ');
  if (!flat.includes(`${release.name} ${release.version}`))
    throw new DeliveryError(
      'version-mismatch',
      `${context} does not name ${release.name} ${release.version}.`,
    );
  if (!flat.includes(published.commit))
    throw new DeliveryError(
      'version-mismatch',
      `${context} does not name source commit ${published.commit} from /version.json.`,
    );
}

function verifyContent(markdown, release, name, locale, context) {
  try {
    verifyPage(
      markdown,
      release.manifest.components[name],
      name,
      locale,
      dictionaries[locale](name),
    );
  } catch (error) {
    throw new DeliveryError('content-missing', `${context}: ${error.message}`, {
      cause: error,
    });
  }
}

const dictionaries = {
  en: () => ({}),
  ja: (name) =>
    JSON.parse(
      readFileSync(
        new URL(`../i18n/ja/components/${name}.json`, import.meta.url),
        'utf8',
      ),
    ),
};

const localeRoute = (locale, name) =>
  `${locale === 'en' ? '/en' : ''}/components/${slugOf(name)}`;

/** The /version.json of the build must describe the packed release. */
export async function verifyPublishedRelease(origin, release) {
  const published = await fetchPublishedVersion(origin);
  for (const key of ['name', 'version', 'formatVersion'])
    if (published[key] !== release[key])
      throw new DeliveryError(
        'version-mismatch',
        `/version.json ${key} is ${JSON.stringify(published[key])} but the packed archive has ${JSON.stringify(release[key])}.`,
      );
  if (!/^[0-9a-f]{7,40}$/.test(published.commit ?? ''))
    throw new DeliveryError(
      'version-mismatch',
      `/version.json has no source commit (${published.commit}).`,
    );
  // `release.commit` is set when the expected source commit is known, as for
  // a deployed site checked against main. Either side may be abbreviated.
  if (
    release.commit &&
    !release.commit.startsWith(published.commit) &&
    !published.commit.startsWith(release.commit)
  )
    throw new DeliveryError(
      'version-mismatch',
      `/version.json commit is ${published.commit} but the expected source commit is ${release.commit}.`,
    );
  return published;
}

const pages = (components) =>
  components.flatMap((name) =>
    ['ja', 'en'].map((locale) => ({
      name,
      locale,
      route: localeRoute(locale, name),
    })),
  );

// llms.txt -> `.md`, `Accept: text/markdown` and HTML for one page.
async function verifyMarkdownPage(origin, llms, page, release, published) {
  const { name, locale, route } = page;
  const link = new RegExp(`\\]\\((?:https?://[^/)\\s]+)?(${route})\\)`).exec(
    llms,
  );
  if (!link)
    throw new DeliveryError('page-missing', `llms.txt does not link ${route}.`);
  const markdown = await fetchMarkdown(origin, link[1]);
  const negotiated = await fetchMarkdown(origin, link[1], { negotiate: true });
  if (negotiated !== markdown)
    throw new DeliveryError(
      'content-missing',
      `${route} Accept: text/markdown differs from ${route}.md.`,
    );
  verifyVersionLine(markdown, release, published, `${route}.md`);
  verifyContent(markdown, release, name, locale, `${route}.md`);
  const html = await fetchHtml(origin, route);
  verifyVersionLine(html, release, published, `${route} HTML`);
}

async function connectDocsMcp(origin) {
  const mcp = await connectMcp(origin);
  if (!mcp.initialized.capabilities?.tools)
    throw new DeliveryError(
      'mcp-error',
      'initialize does not advertise tools.',
    );
  const tools = new Set((await mcp.listTools()).map((tool) => tool.name));
  for (const tool of ['search_docs', 'get_page'])
    if (!tools.has(tool))
      throw new DeliveryError('mcp-unavailable', `tools/list lacks ${tool}.`);
  return mcp;
}

// search_docs must find the page; get_page must carry the same release.
async function verifyMcpPage(mcp, page, release, published) {
  const { name, locale, route } = page;
  const results = await mcp.search(name, { locale, limit: 10 });
  if (!results.some((result) => result.route === route))
    throw new DeliveryError(
      'search-no-hit',
      `search_docs "${name}" (${locale}) does not return ${route}: ${results.map((result) => result.route).join(', ')}.`,
    );
  const markdown = await mcp.getPage(route);
  verifyVersionLine(markdown, release, published, `MCP get_page ${route}`);
  verifyContent(markdown, release, name, locale, `MCP get_page ${route}`);
}

/**
 * Fixed task queries in both locales. A query with a `route` is required: that
 * page must be in the top five `search_docs` results. The others are measured
 * against every page that publishes `recipe` and only recorded, because some
 * still miss; do not reword a query to make it pass. English queries also guard
 * against the all-tokens pass a Japanese-default index ran for Latin text.
 */
export const recipeQueries = [
  {
    query: 'アイコンだけの保存ボタン',
    locale: 'ja',
    recipe: 'icon-only-save',
    route: '/components/iconbutton',
  },
  {
    query: '入力エラーを表示',
    locale: 'ja',
    recipe: 'field-validation-errors',
    route: '/components/field',
  },
  {
    query: '削除する前に確認',
    locale: 'ja',
    recipe: 'confirm-before-delete',
    route: '/components/confirmdialog',
  },
  {
    query: 'icon-only save button',
    locale: 'en',
    recipe: 'icon-only-save',
    route: '/en/components/iconbutton',
  },
  {
    query: 'show form validation errors',
    locale: 'en',
    recipe: 'field-validation-errors',
    route: '/en/components/field',
  },
  {
    query: 'confirm before deleting',
    locale: 'en',
    recipe: 'confirm-before-delete',
    route: '/en/components/confirmdialog',
  },
  {
    query: '設定フォームの検証と再送信',
    locale: 'ja',
    recipe: 'settings-form',
  },
  {
    query: 'settings form validation and retry',
    locale: 'en',
    recipe: 'settings-form',
  },
  { query: '一覧を絞り込む', locale: 'ja', recipe: 'compact-filter-bar' },
  {
    query: 'filter a list by keyword and status',
    locale: 'en',
    recipe: 'compact-filter-bar',
  },
  { query: '選択肢から必ず1つ選ぶ', locale: 'ja', recipe: 'required-choice' },
  {
    query: 'require one choice from options',
    locale: 'en',
    recipe: 'required-choice',
  },
  { query: 'すべて選択', locale: 'ja', recipe: 'select-all-items' },
  { query: 'select all items', locale: 'en', recipe: 'select-all-items' },
  {
    query: '切り替えたらすぐに保存',
    locale: 'ja',
    recipe: 'switch-saves-immediately',
  },
  {
    query: 'save a setting immediately when switched',
    locale: 'en',
    recipe: 'switch-saves-immediately',
  },
  { query: '並べ替え順を選ぶ', locale: 'ja', recipe: 'select-sort-order' },
  { query: 'choose sort order', locale: 'en', recipe: 'select-sort-order' },
  { query: '候補を検索して選ぶ', locale: 'ja', recipe: 'search-and-choose' },
  {
    query: 'search options and choose one',
    locale: 'en',
    recipe: 'search-and-choose',
  },
  {
    query: '読み込み中と0件の表示',
    locale: 'ja',
    recipe: 'loading-empty-error',
  },
  {
    query: 'show loading and empty states',
    locale: 'en',
    recipe: 'loading-empty-error',
  },
  { query: '直前の操作を元に戻す', locale: 'ja', recipe: 'undo-notification' },
  {
    query: 'undo an action from a notification',
    locale: 'en',
    recipe: 'undo-notification',
  },
  {
    query: 'ページ移動はリンクかボタンか',
    locale: 'ja',
    recipe: 'link-or-button',
  },
  {
    query: 'link that looks like a button',
    locale: 'en',
    recipe: 'link-or-button',
  },
  {
    query: 'メニューの操作を確認してから実行',
    locale: 'ja',
    recipe: 'menu-item-with-confirm',
  },
  {
    query: 'confirm an action from a menu',
    locale: 'en',
    recipe: 'menu-item-with-confirm',
  },
  {
    query: '保存していない変更を破棄する前に',
    locale: 'ja',
    recipe: 'unsaved-changes-dialog',
  },
  {
    query: 'warn before discarding unsaved changes',
    locale: 'en',
    recipe: 'unsaved-changes-dialog',
  },
];

/** The pages that answer a query, in its locale. */
export function expectedRoutes({ locale, recipe: id, route }) {
  if (route) return [route];
  const prefix = locale === 'en' ? '/en' : '';
  return recipes
    .find((recipe) => recipe.id === id)
    .components.map((name) => `${prefix}/components/${slugOf(name)}`);
}

/**
 * Runs every query and records its top five results; a miss does not stop the
 * rest. `rank` is the position of the first expected page, or 0 for a miss.
 */
export async function evaluateRecipeSearch(mcp, queries = recipeQueries) {
  const evaluation = [];
  for (const expected of queries) {
    const { query, locale, recipe, route } = expected;
    let results = [];
    try {
      const found = await mcp.search(query, { locale, limit: 5 });
      results = found.map((result) => result.route);
    } catch (error) {
      // An empty result is a miss to record, not a reason to stop.
      if (error.code !== 'search-no-hit') throw error;
    }
    const routes = expectedRoutes(expected);
    const rank = results.findIndex((result) => routes.includes(result)) + 1;
    const required = Boolean(route);
    evaluation.push({ query, locale, recipe, required, routes, rank, results });
  }
  return evaluation;
}

/** Fails with every required query whose page is outside the top five. */
export function requireSearchHits(evaluation) {
  const missed = evaluation.filter(({ required, rank }) => required && !rank);
  if (missed.length)
    throw new DeliveryError(
      'search-no-hit',
      missed
        .map(
          ({ query, locale, routes, results }) =>
            `search_docs "${query}" (${locale}) does not return ${routes.join(' or ')} in the top 5: ${results.join(', ')}.`,
        )
        .join(' '),
    );
}

/**
 * Walks every delivery route of the served build for `components` (all
 * manifest components by default) and compares it with the packed release.
 */
export async function verifyDeliveryRoutes(
  origin,
  release,
  { components = Object.keys(release.manifest.components) } = {},
) {
  const published = await verifyPublishedRelease(origin, release);
  const index = await get(origin, '/llms.txt');
  if (!index.ok)
    throw new DeliveryError(
      'page-missing',
      `/llms.txt answered HTTP ${index.status}.`,
    );
  const llms = await index.text();
  const targets = pages(components);
  for (const page of targets)
    await verifyMarkdownPage(origin, llms, page, release, published);
  const mcp = await connectDocsMcp(origin);
  for (const page of targets)
    await verifyMcpPage(mcp, page, release, published);
  // Only for the full check: a partial run (`components`) may omit these pages.
  const searches =
    components.length === Object.keys(release.manifest.components).length
      ? await evaluateRecipeSearch(mcp)
      : [];
  // Log before judging, so a run with misses still records every result.
  if (searches.length)
    console.log(
      `Recipe search for ${release.name}@${published.version} (commit ${published.commit}), ${searches.filter(({ rank }) => rank).length} of ${searches.length} queries hit:\n${searches.map((search) => JSON.stringify(search)).join('\n')}`,
    );
  requireSearchHits(searches);
  return {
    ...published,
    markdownPages: targets.length,
    mcpPages: targets.length,
    searches,
  };
}

/**
 * The deployed site to check instead of the local build, from
 * `UTAKATA_DOCS_ORIGIN`. Only an https origin (or a loopback http one) is
 * accepted, and any path is dropped.
 */
export function remoteOrigin(value) {
  if (!value) return undefined;
  const url = new URL(value);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))
    throw new Error(`UTAKATA_DOCS_ORIGIN must be https: ${value}`);
  return url.origin;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const archive = process.argv[2] ?? packReact();
  const release = await readPackedRelease(archive);
  const expectedCommit = process.env.UTAKATA_EXPECTED_COMMIT?.trim();
  if (expectedCommit) {
    if (!/^[0-9a-f]{7,40}$/.test(expectedCommit))
      throw new Error(
        `UTAKATA_EXPECTED_COMMIT is not a commit: ${expectedCommit}`,
      );
    release.commit = expectedCommit;
  }
  const remote = remoteOrigin(process.env.UTAKATA_DOCS_ORIGIN);
  const server = remote ? undefined : await startDeliveryServer();
  try {
    const origin = remote ?? server.origin;
    const result = await verifyDeliveryRoutes(origin, release);
    console.log(
      `Verified ${release.name}@${release.version} (commit ${result.commit}) at ${remote ?? 'the local build'} over HTTP: ${result.markdownPages} Markdown/HTML pages and ${result.mcpPages} MCP get_page results (ja/en).`,
    );
  } finally {
    await server?.close();
  }
}
