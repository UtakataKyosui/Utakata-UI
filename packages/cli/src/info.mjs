import { lstat, readdir, readFile, realpath, stat } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { configName, projectDirectory } from './config.mjs';
import { parsePalette } from './palette.mjs';
import { describeCopy, findSkillCopies } from './skills.mjs';

const schemaVersion = 1;
const packageName = '@utakata-ui/react';
const dependencyFields = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];
const missing = ['ENOENT', 'ENOTDIR'];

const diagnostic = (code, severity, source, message, nextAction) => ({
  code,
  severity,
  source,
  message,
  nextAction,
});

async function statIfPresent(path, probe = stat) {
  try {
    return await probe(path);
  } catch (error) {
    if (missing.includes(error.code)) return undefined;
    throw error;
  }
}

// Separates a file that cannot be read (permissions, I/O) from one that was
// read but is not JSON, so callers can report unreadable and invalid apart.
async function readJson(path) {
  let text;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    return missing.includes(error.code)
      ? { missing: true }
      : { error, unreadable: true };
  }
  try {
    return { value: JSON.parse(text) };
  } catch (error) {
    return { error };
  }
}

const reason = (error) => error.code ?? error.message;

// Walk up directories until `test` finds something; never leaves the
// filesystem root and never switches to another workspace or a global install.
async function walkUp(start, test) {
  for (let dir = start; ; dir = dirname(dir)) {
    const found = await test(dir);
    if (found) return found;
    if (dirname(dir) === dir) return undefined;
  }
}

const findProjectRoot = (start) =>
  walkUp(start, async (dir) =>
    (await statIfPresent(join(dir, 'package.json'))) ? dir : undefined,
  );

// Node resolves bare specifiers through node_modules directories. The exports
// map may hide package.json, so find the package boundary directly instead of
// calling require.resolve or importing (and thereby executing) any module.
const locatePackage = (root) =>
  walkUp(root, async (dir) => {
    const packageRoot = join(dir, 'node_modules', ...packageName.split('/'));
    return (await statIfPresent(join(packageRoot, 'package.json')))
      ? packageRoot
      : undefined;
  });

function declarations(metadata) {
  return dependencyFields.flatMap((field) =>
    typeof metadata?.[field]?.[packageName] === 'string'
      ? [{ field, range: metadata[field][packageName] }]
      : [],
  );
}

function exportTarget(metadata, subpath, condition) {
  const target = metadata?.exports?.[subpath]?.[condition];
  return typeof target === 'string' ? target : undefined;
}

async function existingFile(root, target) {
  if (!target) return null;
  const path = resolve(root, target);
  if (!path.startsWith(`${root}${sep}`)) return null;
  return (await statIfPresent(path))?.isFile() ? path : null;
}

const emptyNpm = (declared) => ({
  declarations: declared,
  resolvedVersion: null,
  packageRoot: null,
  packageRealPath: null,
  entryPath: null,
  typesPath: null,
  manifestPath: null,
  resolutionStatus: 'not-resolved',
});

function npmNotFound(declared, diagnostics) {
  if (declared.length)
    diagnostics.push(
      diagnostic(
        'PACKAGE_DECLARED_NOT_RESOLVED',
        'warning',
        'npm',
        `${packageName} is declared but not found in node_modules.`,
        'Install dependencies with the project package manager, then run info again. Do not guess the version from the declared range.',
      ),
    );
}

function npmWarnings(npm, root, diagnostics) {
  if (!npm.declarations.length)
    diagnostics.push(
      diagnostic(
        'PACKAGE_RESOLVED_UNDECLARED',
        'warning',
        'npm',
        `${packageName} resolves from a parent node_modules but is not declared in ${join(root, 'package.json')}.`,
        'Do not treat it as a direct dependency; confirm which package.json owns it.',
      ),
    );
  if (!npm.manifestPath)
    diagnostics.push(
      diagnostic(
        'MANIFEST_UNAVAILABLE',
        'warning',
        'npm',
        `${packageName}@${npm.resolvedVersion} does not provide a resolvable ./manifest export.`,
        'Read the installed type declarations; this version may predate the public manifest.',
      ),
    );
}

async function describePackage(npm, packageRoot, metadata) {
  const physical = await realpath(packageRoot);
  npm.resolutionStatus = 'resolved';
  npm.resolvedVersion = metadata.version;
  npm.packageRoot = packageRoot;
  npm.packageRealPath = physical;
  npm.entryPath = await existingFile(
    physical,
    exportTarget(metadata, '.', 'import'),
  );
  npm.typesPath = await existingFile(
    physical,
    exportTarget(metadata, '.', 'types') ?? metadata.types,
  );
  npm.manifestPath = await existingFile(
    physical,
    exportTarget(metadata, './manifest', 'import'),
  );
}

async function inspectNpm(root, metadata, diagnostics) {
  const npm = emptyNpm(declarations(metadata));
  let packageRoot;
  try {
    packageRoot = await locatePackage(root);
  } catch (error) {
    npm.resolutionStatus = 'error';
    diagnostics.push(
      diagnostic(
        'PROJECT_UNREADABLE',
        'error',
        'npm',
        `Cannot inspect node_modules: ${reason(error)}`,
        'Check read permissions for node_modules and run info again.',
      ),
    );
    return npm;
  }
  if (!packageRoot) {
    npmNotFound(npm.declarations, diagnostics);
    return npm;
  }
  const { value, error } = await readJson(join(packageRoot, 'package.json'));
  if (
    error ||
    value?.name !== packageName ||
    typeof value.version !== 'string'
  ) {
    npm.resolutionStatus = 'error';
    npm.packageRoot = packageRoot;
    diagnostics.push(
      diagnostic(
        'PROJECT_UNREADABLE',
        'error',
        'npm',
        `${join(packageRoot, 'package.json')} is not a readable ${packageName} package.json.`,
        'Reinstall the package, then run info again.',
      ),
    );
    return npm;
  }
  await describePackage(npm, packageRoot, value);
  npmWarnings(npm, root, diagnostics);
  return npm;
}

const emptySource = (configPath) => ({
  configPath,
  configStatus: 'absent',
  registry: null,
  configuredDirectory: null,
  directoryStatus: 'unknown',
  files: [],
  originVersion: null,
  revision: null,
  localChanges: 'unknown',
});

function sourceProblem(source, status, code, message, nextAction, diagnostics) {
  source.configStatus = status;
  diagnostics.push(diagnostic(code, 'error', 'source', message, nextAction));
}

function validatedDirectory(root, config, source, diagnostics) {
  try {
    if (
      typeof config.registry !== 'string' ||
      !config.registry.trim() ||
      typeof config.directory !== 'string' ||
      !config.directory.trim()
    )
      throw new Error('Expected registry and directory strings');
    const directory = projectDirectory(root, config.directory);
    parsePalette(config.palette);
    source.configStatus = 'valid';
    source.registry = config.registry;
    source.configuredDirectory = directory;
    return directory;
  } catch (error) {
    sourceProblem(
      source,
      'invalid',
      'CONFIG_INVALID',
      `Invalid ${configName}: ${error.message}`,
      'Fix the file or run init --overwrite with a valid registry; info never repairs it.',
      diagnostics,
    );
    return undefined;
  }
}

// Reads utakata.json as data only. Returns the validated config directory.
async function readSourceConfig(root, source, diagnostics) {
  let info;
  try {
    info = await statIfPresent(source.configPath, lstat);
  } catch (error) {
    sourceProblem(
      source,
      'unreadable',
      'PROJECT_UNREADABLE',
      `Cannot read ${source.configPath}: ${reason(error)}`,
      'Check file permissions and run info again.',
      diagnostics,
    );
    return undefined;
  }
  if (!info) return undefined;
  const {
    value: config,
    error,
    unreadable,
  } = info.isFile() ? await readJson(source.configPath) : {};
  if (unreadable) {
    sourceProblem(
      source,
      'unreadable',
      'PROJECT_UNREADABLE',
      `Cannot read ${source.configPath}: ${reason(error)}`,
      'Check file permissions and run info again.',
      diagnostics,
    );
    return undefined;
  }
  if (!config || typeof config !== 'object') {
    sourceProblem(
      source,
      'invalid',
      'CONFIG_INVALID',
      `${configName} is not a regular JSON file (symlinks are not followed).`,
      'Fix or recreate the file; info never repairs it.',
      diagnostics,
    );
    return undefined;
  }
  if (config.schemaVersion !== 1) {
    sourceProblem(
      source,
      'unsupported',
      'UNSUPPORTED_SCHEMA',
      `${configName} schemaVersion ${JSON.stringify(config.schemaVersion)} is not supported by this CLI.`,
      'Update the package that provides utakata-ui, or check which version wrote the file.',
      diagnostics,
    );
    return undefined;
  }
  return validatedDirectory(root, config, source, diagnostics);
}

// Returns the first symlinked path component, if any, without following it.
async function findSymlink(root, directory) {
  let path = root;
  for (const part of directory.slice(root.length + 1).split(sep)) {
    path = join(path, part);
    const entry = await statIfPresent(path, lstat);
    if (!entry) return { exists: false };
    if (entry.isSymbolicLink()) return { exists: true, symlink: path };
  }
  return { exists: true };
}

async function listComponentFiles(components) {
  try {
    const entries = await readdir(components, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
      .map((entry) => join(components, entry.name))
      .sort();
  } catch (error) {
    if (missing.includes(error.code)) return [];
    throw error;
  }
}

function sourceWarning(message, nextAction) {
  return diagnostic('SOURCE_MISSING', 'warning', 'source', message, nextAction);
}

async function scanSource(root, directory, source, diagnostics) {
  const components = join(directory, 'components');
  const { exists, symlink: directorySymlink } = await findSymlink(
    root,
    directory,
  );
  const symlink =
    directorySymlink ??
    (exists && (await statIfPresent(components, lstat))?.isSymbolicLink()
      ? components
      : undefined);
  if (symlink) {
    source.directoryStatus = 'unscanned';
    diagnostics.push(
      sourceWarning(
        `${symlink} is a symlink; the copied source was not scanned.`,
        'Point the directory at a real folder inside the project.',
      ),
    );
    return;
  }
  source.files = exists ? await listComponentFiles(components) : [];
  source.directoryStatus = exists
    ? source.files.length
      ? 'present'
      : 'empty'
    : 'missing';
  diagnostics.push(
    source.files.length
      ? diagnostic(
          'SOURCE_PROVENANCE_UNKNOWN',
          'info',
          'source',
          'The copied source does not record its origin version or content hash.',
          'Read the local files as the source of truth; do not infer the origin version from the registry URL.',
        )
      : sourceWarning(
          `${configName} exists but no component files were found in ${directory}.`,
          'Run utakata-ui add <name>, or remove the stale config. Configuration alone does not mean the source is installed.',
        ),
  );
}

async function inspectSource(root, diagnostics) {
  const source = emptySource(join(root, configName));
  const directory = await readSourceConfig(root, source, diagnostics);
  if (directory) {
    try {
      await scanSource(root, directory, source, diagnostics);
    } catch (error) {
      source.directoryStatus = 'unscanned';
      diagnostics.push(
        diagnostic(
          'PROJECT_UNREADABLE',
          'error',
          'source',
          `Cannot scan ${directory}: ${reason(error)}`,
          'Check the source directory permissions and run info again.',
        ),
      );
    }
  }
  return source;
}

function isInconclusive(npm, source) {
  return (
    npm.declarations.length > 0 ||
    npm.resolutionStatus === 'error' ||
    source.configStatus !== 'absent' ||
    source.directoryStatus === 'unscanned'
  );
}

function summarize(npm, source) {
  const hasNpm = npm.resolutionStatus === 'resolved';
  const hasSource = source.files.length > 0;
  if (hasNpm && hasSource) return 'mixed';
  if (hasNpm) return 'npm';
  if (hasSource) return 'source';
  return isInconclusive(npm, source) ? 'unknown' : 'none';
}

const referenceOrder = {
  source: ['source', 'public'],
  mixed: ['per-import', 'public'],
};

function buildReferences(mode, npm, source) {
  return {
    npm:
      npm.resolutionStatus === 'resolved'
        ? {
            manifest: npm.manifestPath,
            types: npm.typesPath,
            entry: npm.entryPath,
          }
        : null,
    source: source.files.length
      ? { directory: source.configuredDirectory, files: source.files }
      : null,
    public: { docs: null, mcp: null, versionMatch: 'unknown' },
    order: referenceOrder[mode] ?? ['npm', 'public'],
  };
}

function modeDiagnostics(mode) {
  const items = [];
  if (mode === 'mixed')
    items.push(
      diagnostic(
        'MIXED_INSTALLATION',
        'warning',
        'project',
        'Both an npm package and copied source are present.',
        'Decide per import which one the screen uses; do not pick one globally.',
      ),
    );
  if (mode !== 'none')
    items.push(
      diagnostic(
        'REFERENCE_VERSION_UNKNOWN',
        'info',
        'references',
        'The public docs/MCP version cannot be verified from this command.',
        'Prefer the local references; use public docs only as supplementary, and never for APIs absent locally.',
      ),
    );
  return items;
}

// Lists Skill copies agents may read. Additive to schemaVersion 1, so it adds
// no diagnostic codes; the text output prints a warning instead.
async function inspectSkills(root) {
  try {
    const copies = await findSkillCopies({ projectRoot: root });
    return { status: 'scanned', copies };
  } catch {
    return { status: 'unscanned', copies: [] };
  }
}

function skillLines(skills) {
  if (!skills) return [];
  if (skills.status !== 'scanned')
    return ['skills: not scanned (a skill directory could not be read)'];
  const lines = skills.copies.map((item) => `skill: ${describeCopy(item)}`);
  if (skills.copies.some((item) => item.removable))
    lines.push(
      'warning: utakata-ui Skill copies installed from GitHub remain. Agents may read them instead of the Skill packaged with @utakata-ui/react. Run utakata-ui skills clean to remove them.',
    );
  return lines;
}

function projectError(diagnostics, message, nextAction) {
  diagnostics.push(
    diagnostic('PROJECT_UNREADABLE', 'error', 'project', message, nextAction),
  );
}

async function selectProject(requestedCwd, diagnostics) {
  let root;
  try {
    root = await findProjectRoot(requestedCwd);
  } catch (error) {
    projectError(
      diagnostics,
      `Cannot search for package.json: ${reason(error)}`,
      'Check the --cwd path and its permissions.',
    );
    return undefined;
  }
  if (!root)
    projectError(
      diagnostics,
      `No package.json found at or above ${requestedCwd}.`,
      'Run info with --cwd pointing at the application directory.',
    );
  return root;
}

async function inspectProject(cwd) {
  const requestedCwd = resolve(cwd ?? process.cwd());
  const diagnostics = [];
  const result = {
    schemaVersion,
    status: 'error',
    project: { requestedCwd, root: null, packageJsonPath: null },
    mode: 'unknown',
    npm: null,
    source: null,
    references: null,
    diagnostics,
  };
  const root = await selectProject(requestedCwd, diagnostics);
  if (!root) return result;
  result.project.root = root;
  result.project.packageJsonPath = join(root, 'package.json');
  const {
    value: metadata,
    error,
    unreadable,
  } = await readJson(result.project.packageJsonPath);
  if (unreadable || !metadata || typeof metadata !== 'object') {
    projectError(
      diagnostics,
      unreadable
        ? `Cannot read ${result.project.packageJsonPath}: ${reason(error)}`
        : `${result.project.packageJsonPath} is not valid JSON.`,
      unreadable
        ? 'Check file permissions and run info again.'
        : 'Fix package.json and run info again.',
    );
    return result;
  }
  result.npm = await inspectNpm(root, metadata, diagnostics);
  result.source = await inspectSource(root, diagnostics);
  result.skills = await inspectSkills(root);
  result.mode = summarize(result.npm, result.source);
  result.references = buildReferences(result.mode, result.npm, result.source);
  diagnostics.push(...modeDiagnostics(result.mode));
  result.status = diagnostics.some((item) => item.severity === 'error')
    ? 'partial'
    : 'complete';
  return result;
}

function describe(result) {
  const lines = [
    `status: ${result.status}`,
    `mode: ${result.mode}`,
    `project: ${result.project.root ?? 'not found'}`,
  ];
  if (result.npm)
    lines.push(
      `npm: ${result.npm.resolutionStatus}${result.npm.resolvedVersion ? ` ${packageName}@${result.npm.resolvedVersion}` : ''}`,
    );
  if (result.source)
    lines.push(
      `source: ${result.source.configStatus}, ${result.source.files.length} component file(s)`,
    );
  lines.push(...skillLines(result.skills));
  for (const item of result.diagnostics)
    lines.push(
      `${item.severity} ${item.code}: ${item.message} ${item.nextAction}`,
    );
  return `${lines.join('\n')}\n`;
}

// Exit codes: 0 inspection completed (including none and warnings),
// 1 inspection partly or fully failed, 2 invalid CLI arguments.
export async function runInfo(
  args,
  { stdout = process.stdout, stderr = process.stderr } = {},
) {
  let values;
  try {
    ({ values } = parseArgs({
      args,
      allowPositionals: false,
      options: { json: { type: 'boolean' }, cwd: { type: 'string' } },
    }));
  } catch (error) {
    stderr.write(`Utakata UI: ${error.message}\n`);
    return 2;
  }
  const result = await inspectProject(values.cwd);
  stdout.write(
    values.json ? `${JSON.stringify(result, null, 2)}\n` : describe(result),
  );
  return result.status === 'complete' ? 0 : 1;
}
