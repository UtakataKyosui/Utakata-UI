import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJsonAtBase } from '../../../scripts/base-revision.mjs';
import { createPublicProgram } from '../../../scripts/public-api-jsdoc.mjs';
import { evaluate, findViolations } from './check.mjs';
import { inspectPublicProps } from './inspect.mjs';
import { exceptions } from './rules.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ownRoot = resolve(packageRoot, '../react/src');
const readJson = (name) =>
  JSON.parse(readFileSync(join(packageRoot, name), 'utf8'));

/** Checks the public entry of @utakata-ui/react in `program`. */
export function checkPublicApi(program = createPublicProgram()) {
  const components = inspectPublicProps({
    program,
    entry: join(ownRoot, 'index.ts'),
    ownRoot,
  });
  const violations = findViolations(components);
  const baseline = readJson('baseline.json');
  const previousBaseline =
    readJsonAtBase('packages/api-conventions/baseline.json') ??
    readJson('baseline-initial.json');
  return {
    components: components.map(({ component }) => component),
    baseline,
    ...evaluate({ violations, baseline, previousBaseline, exceptions }),
  };
}

function main() {
  const result = checkPublicApi();
  const sections = [
    [
      'Violations to fix',
      result.unlisted.map(({ key, message }) => `${message}\n    key: ${key}`),
    ],
    ['Baseline entries that must not be added', result.added],
    ['Resolved baseline entries to remove', result.resolved],
    [
      'Exceptions without a valid reason or decision',
      result.invalidExceptions.map(
        ({ key, problems }) => `${key}: ${problems.join('; ')}`,
      ),
    ],
    ['Unused exceptions to remove', result.staleExceptions],
  ].filter(([, items]) => items.length > 0);
  for (const [title, items] of sections)
    console.error(
      `${title}:\n${items.map((item) => `  - ${item}`).join('\n')}\n`,
    );
  console.log(
    `${sections.length ? 'Failed' : 'Passed'}: ${result.unlisted.length} unlisted, ${result.baseline.violations.length} in the baseline, ${exceptions.length} registered exception(s).`,
  );
  if (sections.length) process.exitCode = 1;
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main();
