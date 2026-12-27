import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// The consumer Skill ships in @utakata-ui/react and is read from other
// applications' node_modules, so it must not depend on this repository.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skillDirectory = join(root, 'packages/react/skills/utakata-ui');

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(directory, entry.name))
      : [join(directory, entry.name)],
  );
}

function frontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text.replace(/^\s+/, ''));
  if (!match) return {};
  return Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .map((line) => /^([a-z-]+):\s*(.*)$/.exec(line))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.trim()]),
  );
}

function problems(directory, text = readSkill(directory)) {
  const found = [];
  const meta = frontmatter(text);
  if (meta.name !== 'utakata-ui') found.push('name must be utakata-ui');
  if (!meta.description) found.push('description is required');
  for (const path of files(directory)) {
    if (lstatSync(path).isSymbolicLink())
      found.push(`symlink: ${relative(directory, path)}`);
  }
  const internal =
    /(?:packages\/(?:react|docs|cli)\/|AGENTS\.md|ACCESSIBILITY[\w-]*\.md|\.claude\/|\.agents\/|\.\.\/|\bpnpm test:a11y\b|\bgh actions-lock\b)/;
  for (const line of text.split('\n'))
    if (internal.test(line))
      found.push(`repository-internal reference: ${line.slice(0, 80)}`);
  // Release tooling reads the frontmatter; agents answer from the body.
  if (!statesVersion(text)) found.push(`metadata.version must be "${version}"`);
  if (!text.includes(`ships with \`@utakata-ui/react\` ${version} `))
    found.push(`the Skill must state package version ${version}`);
  // Allowed values belong to the installed manifest and types.
  for (const [list] of text.matchAll(/[\w-]+(?: \(default\))? \| [\w-]+/g))
    found.push(`value list: ${list}`);
  // Per-component detail belongs in JSDoc and the packed USAGE.md. The Skill is
  // loaded into every session, so it only says which component to choose.
  if (Buffer.byteLength(text) > maxBytes)
    found.push(`the Skill must stay under ${maxBytes} bytes`);
  for (const name of componentNames)
    if (!new RegExp(`\\b${name}\\b`).test(text))
      found.push(`component missing from the Skill: ${name}`);
  for (const [, target] of text.matchAll(/\]\(([^)#]+?)(?:#[^)]*)?\)/g)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('/')) continue;
    try {
      statSync(resolve(directory, target));
    } catch {
      found.push(`broken relative reference: ${target}`);
    }
  }
  return found;
}

const maxBytes = 12_000;
const componentNames = readdirSync(join(root, 'packages/react/src/components'))
  .filter((name) => /^[A-Z]\w*\.tsx$/.test(name))
  .map((name) => name.replace('.tsx', ''));

// The Skill states the package version it ships with, so an agent can report
// which copy it read. Release changes must bump both together.
const { version } = JSON.parse(
  readFileSync(join(root, 'packages/react/package.json'), 'utf8'),
);

// One line, because Biome's Markdown formatter strips nested indentation here.
function statesVersion(text) {
  return frontmatter(text).metadata === `{ version: "${version}" }`;
}

function readSkill(directory) {
  return readFileSync(join(directory, 'SKILL.md'), 'utf8');
}

test('the consumer Skill stands alone and is safe to install elsewhere', () => {
  assert.deepEqual(problems(skillDirectory), []);
});

test('the component list is not empty', () => {
  assert.ok(componentNames.includes('Button'));
});

test('known-invalid Skills are detected', () => {
  const valid = readSkill(skillDirectory);
  const invalid = [
    valid.replace('name: utakata-ui', 'name: other'),
    valid.replace(/description:.*/, 'description:'),
    `${valid}\nSee packages/react/src/index.ts`,
    `${valid}\nRead ../../AGENTS.md`,
    `${valid}\n[missing](references/missing.md)`,
    `${valid}\nRun pnpm test:a11y`,
    valid.replace(
      `@utakata-ui/react\` ${version} `,
      '@utakata-ui/react` 0.0.1 ',
    ),
    valid.replace(`ships with \`@utakata-ui/react\` ${version} and `, ''),
    valid.replace(`version: "${version}"`, 'version: "0.0.1"'),
    valid.replace(/metadata:.*\n/, ''),
    valid.replace(
      `metadata: { version: "${version}" }`,
      `version: "${version}"`,
    ),
    `${valid}\n${'Per-component detail. '.repeat(600)}`,
    valid.replaceAll('`Carousel`', 'a carousel'),
    `${valid}\n\`size\`: sm | md | lg`,
    `${valid}\n\`variant\`: solid (default) | outline`,
  ];
  for (const text of invalid)
    assert.notDeepEqual(problems(skillDirectory, text), [], text.slice(-40));
});

test('only consumer-facing files are in the distributed Skill', () => {
  for (const path of files(skillDirectory))
    assert.match(
      relative(skillDirectory, path),
      /^(SKILL\.md|references\/.+)$/,
    );
});
