import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// The consumer Skill is installed on its own into other applications by
// `npx skills` / `gh skill`, so it must not depend on this repository.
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

function readSkill(directory) {
  return readFileSync(join(directory, 'SKILL.md'), 'utf8');
}

test('the consumer Skill stands alone and is safe to install elsewhere', () => {
  assert.deepEqual(problems(skillDirectory), []);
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
