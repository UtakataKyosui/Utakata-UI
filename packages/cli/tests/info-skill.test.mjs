import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import test from 'node:test';
import {
  app,
  codes,
  contract,
  info,
  installPackage,
  scenarios,
  schema,
  temp,
} from './helpers/info.mjs';

// The consumer Skill tells agents how to pick references from `info --json`.
// These tests follow that text mechanically on real reports. They show that the
// instructions and the JSON fit together, not that an agent follows them.
const skill = readFileSync(
  new URL('../../react/skills/utakata-ui/SKILL.md', import.meta.url),
  'utf8',
);

// The step that explains the JSON.
function infoStep(text) {
  const step = text.split('\n').find((line) => line.includes('info --json'));
  assert.ok(step, 'the Skill must explain info --json');
  return step;
}

const terms = (step) =>
  [...step.matchAll(/`([^`]+)`/g)].map(([, term]) => term);

// Report fields the step names: `status`, `mode`, or dotted paths under a report key.
const namedFields = (step) =>
  new Set(
    terms(step).filter(
      (term) =>
        ['status', 'mode'].includes(term) ||
        (/^[a-z]+(?:\[\])?\.[\w.[\]]+$/i.test(term) &&
          !/\.(?:json|md)$/.test(term)),
    ),
  );

// Fields frozen for schemaVersion 1, as dotted paths.
const frozenFields = new Set(
  Object.entries(contract.requiredKeys).flatMap(([parent, keys]) =>
    keys.map((key) => (parent ? `${parent}.${key}` : key)),
  ),
);

function drift(text) {
  const step = infoStep(text);
  const named = namedFields(step);
  return [
    ...[...named]
      .filter((field) => !frozenFields.has(field))
      .map((field) => `not in the schema: ${field}`),
    ...fieldsUsed
      .filter((field) => !named.has(field))
      .map((field) => `used here but not in the Skill: ${field}`),
    ...[...named]
      .filter((field) => !fieldsUsed.includes(field))
      .map((field) => `in the Skill but not used here: ${field}`),
    ...schema.properties.references.properties.order.items.enum
      .filter((kind) => !terms(step).includes(kind))
      .map((kind) => `reference kind not explained: ${kind}`),
    ...(step.match(/\b[A-Z]+(?:_[A-Z]+)+\b/g) ?? [])
      .filter((code) => !contract.enums['diagnostics[].code'].includes(code))
      .map((code) => `unknown diagnostic code: ${code}`),
    ...(/absolute local paths: remove them before publishing/.test(step)
      ? []
      : ['the Skill must warn about absolute paths']),
  ];
}

const fieldsUsed = [
  'status',
  'mode',
  'references.order',
  'references.npm',
  'references.source',
  'references.npm.manifest',
  'references.npm.types',
  'npm.packageRoot',
  'npm.resolvedVersion',
  'npm.declarations',
  'diagnostics[].nextAction',
];

// Reads a field for the procedure, which may use only what the Skill names.
function at(report, field) {
  assert.ok(fieldsUsed.includes(field), `${field} is not in fieldsUsed`);
  return field.split('.').reduce((value, key) => value?.[key], report) ?? null;
}

const readers = {
  npm: (report) => [
    at(report, 'references.npm.manifest') ?? at(report, 'references.npm.types'),
    join(at(report, 'npm.packageRoot'), 'dist/USAGE.md'),
  ],
  source: (report) => at(report, 'references.source').files,
};

// The Skill's procedure for one import. `kind` is what the import points to:
// 'npm' for a package import, 'source' for a local one.
function choose(report, kind) {
  const order = at(report, 'references.order') ?? [];
  const usable =
    at(report, `references.${kind}`) &&
    (order.includes(kind) || order.includes('per-import'));
  return {
    // `public` never comes before a local reference.
    publicIsLast: order.length === 0 || order.at(-1) === 'public',
    inspected: at(report, 'status') === 'complete',
    installed: at(report, 'mode') !== 'none',
    version: at(report, 'npm.resolvedVersion'),
    read: usable ? readers[kind](report) : null,
    nextActions: report.diagnostics.map((item) => item.nextAction),
  };
}

const manifest = 'dist/metadata/manifest.js';
const types = 'dist/index.d.ts';
const button = 'app/src/components/utakata/components/Button.tsx';
const installed = 'app/node_modules/@utakata-ui/react';
const usage = 'dist/USAGE.md';

// Expected state and references for every scenario. Paths are relative to the
// temporary directory; null means that there is no local reference.
const expected = {
  npm: {
    state: ['complete', 'npm'],
    npm: [`${installed}/${manifest}`, `${installed}/${usage}`],
    source: null,
    codes: ['REFERENCE_VERSION_UNKNOWN'],
  },
  'pnpm symlink': {
    state: ['complete', 'npm'],
    npm: [
      `store/@utakata-ui+react@1.1.0/react/${manifest}`,
      `${installed}/${usage}`,
    ],
    source: null,
    codes: ['REFERENCE_VERSION_UNKNOWN'],
  },
  'declared only': {
    state: ['complete', 'unknown'],
    npm: null,
    source: null,
    codes: ['PACKAGE_DECLARED_NOT_RESOLVED', 'REFERENCE_VERSION_UNKNOWN'],
  },
  'undeclared but resolvable': {
    state: ['complete', 'npm'],
    npm: [
      `node_modules/@utakata-ui/react/${manifest}`,
      `node_modules/@utakata-ui/react/${usage}`,
    ],
    source: null,
    codes: ['PACKAGE_RESOLVED_UNDECLARED', 'REFERENCE_VERSION_UNKNOWN'],
  },
  'old version without manifest': {
    state: ['complete', 'npm'],
    npm: [`${installed}/${types}`, `${installed}/${usage}`],
    source: null,
    codes: ['MANIFEST_UNAVAILABLE', 'REFERENCE_VERSION_UNKNOWN'],
  },
  'copied source': {
    state: ['complete', 'source'],
    npm: null,
    source: [button],
    codes: ['SOURCE_PROVENANCE_UNKNOWN', 'REFERENCE_VERSION_UNKNOWN'],
  },
  'config only': {
    state: ['complete', 'unknown'],
    npm: null,
    source: null,
    codes: ['SOURCE_MISSING', 'REFERENCE_VERSION_UNKNOWN'],
  },
  mixed: {
    state: ['complete', 'mixed'],
    npm: [`${installed}/${manifest}`, `${installed}/${usage}`],
    source: [button],
    codes: [
      'SOURCE_PROVENANCE_UNKNOWN',
      'MIXED_INSTALLATION',
      'REFERENCE_VERSION_UNKNOWN',
    ],
  },
  none: { state: ['complete', 'none'], npm: null, source: null, codes: [] },
  'broken utakata.json': {
    state: ['partial', 'unknown'],
    npm: null,
    source: null,
    codes: ['CONFIG_INVALID', 'REFERENCE_VERSION_UNKNOWN'],
  },
  'unknown utakata.json schema': {
    state: ['partial', 'unknown'],
    npm: null,
    source: null,
    codes: ['UNSUPPORTED_SCHEMA', 'REFERENCE_VERSION_UNKNOWN'],
  },
  'another package at the npm path': {
    state: ['partial', 'unknown'],
    npm: null,
    source: null,
    codes: ['PROJECT_UNREADABLE', 'REFERENCE_VERSION_UNKNOWN'],
  },
  'no package.json': {
    state: ['error', 'unknown'],
    npm: null,
    source: null,
    codes: ['PROJECT_UNREADABLE'],
  },
};

test('the Skill names exactly the info fields its procedure needs', () => {
  assert.deepEqual(drift(skill), []);
});

test('drift between the Skill and the info contract is detected', () => {
  const invalid = {
    'renamed field': skill.replace(
      '`references.npm.manifest`',
      '`references.npm.manifestPath`',
    ),
    'unexplained reference kind': skill.replace('`per-import`', 'per import'),
    'unknown diagnostic code': skill.replace(
      '`diagnostics[].nextAction`',
      '`diagnostics[].nextAction` (`PACKAGE_MISSING`)',
    ),
    'dropped field': skill.replace('`npm.resolvedVersion`', 'the version'),
    'dropped path warning': skill.replace('absolute local paths', 'paths'),
  };
  for (const [name, text] of Object.entries(invalid)) {
    assert.notEqual(text, skill, `${name}: the fixture must change the Skill`);
    assert.notDeepEqual(drift(text), [], name);
  }
});

test('every installation state and frozen diagnostic code has an expectation', () => {
  assert.deepEqual(Object.keys(expected).sort(), Object.keys(scenarios).sort());
  const covered = Object.values(expected);
  for (const [index, name] of ['status', 'mode'].entries())
    assert.deepEqual(
      [...new Set(covered.map(({ state }) => state[index]))].sort(),
      [...contract.enums[name]].sort(),
      name,
    );
  assert.deepEqual(
    [...new Set(covered.flatMap((item) => item.codes))].sort(),
    [...contract.enums['diagnostics[].code']].sort(),
  );
});

for (const [name, want] of Object.entries(expected))
  test(`the Skill's procedure picks the references: ${name}`, async () =>
    temp(async (root) => {
      const { report } = info(['--cwd', await scenarios[name](root)]);
      assert.deepEqual([report.status, report.mode], want.state);
      assert.deepEqual(codes(report), want.codes);
      for (const kind of ['npm', 'source']) {
        const decision = choose(report, kind);
        assert.equal(decision.publicIsLast, true);
        assert.equal(decision.inspected, want.state[0] === 'complete');
        assert.deepEqual(
          decision.read?.map((path) => relative(root, path)) ?? null,
          want[kind],
          kind,
        );
        if (decision.read) assert.ok((await stat(decision.read[0])).isFile());
        // Without a local reference the diagnostics say what to do next, unless
        // nothing is installed at all.
        else assert.equal(decision.nextActions.length > 0, decision.installed);
      }
    }));

test('the resolved version, not the range, shows a stale Skill', async () =>
  temp(async (root) => {
    const [, stated] = skill.match(/^metadata: \{ version: "([^"]+)" \}$/m);
    for (const version of [stated, '1.0.2']) {
      const cwd = await app(root, `app-${version}`, {
        '@utakata-ui/react': `^${stated}`,
      });
      await installPackage(cwd, { version });
      const { report } = info(['--cwd', cwd]);
      assert.equal(choose(report, 'npm').version, version);
      assert.equal(report.references.public.versionMatch, 'unknown');
    }
  }));
