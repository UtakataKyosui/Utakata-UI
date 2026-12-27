// Fails when a shrinking baseline lists an entry that the base revision does
// not. Quality runs this in the scope job, which never reuses evidence.
// Usage: node scripts/check-baselines.mjs <base revision>
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJsonAtRevision } from './base-revision.mjs';

export const baselines = [
  {
    path: 'packages/api-conventions/baseline.json',
    initialPath: 'packages/api-conventions/baseline-initial.json',
    key: 'violations',
  },
  {
    path: 'scripts/public-api-jsdoc-baseline.json',
    initialPath: 'scripts/public-api-jsdoc-initial.json',
    key: 'undocumented',
  },
];

function entries(data, key, source) {
  const list = data?.[key];
  if (!Array.isArray(list) || list.some((entry) => typeof entry !== 'string'))
    throw new Error(`${source}: "${key}" must be an array of strings`);
  return list;
}

/** Entries of `current[key]` that `previous[key]` does not list. */
export function addedEntries(current, previous, key) {
  const allowed = new Set(entries(previous, key, 'previous baseline'));
  return entries(current, key, 'current baseline').filter(
    (entry) => !allowed.has(entry),
  );
}

const readJson = (path) =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, '..', path), 'utf8'));

function checkBaseline({ path, initialPath, key }, revision) {
  try {
    const base = readJsonAtRevision(revision, path);
    // Only an absent file uses the initial list; a JSON null is malformed.
    const previous = base === undefined ? readJson(initialPath) : base;
    return addedEntries(readJson(path), previous, key);
  } catch (error) {
    throw new Error(`${path}: ${error.message}`, { cause: error });
  }
}

function main([revision]) {
  // A leading dash would reach git as an option.
  if (!revision || revision.startsWith('-'))
    throw new Error('Usage: node scripts/check-baselines.mjs <base revision>');
  for (const baseline of baselines) {
    const added = checkBaseline(baseline, revision);
    if (added.length) process.exitCode = 1;
    console.log(
      `${baseline.path}: ${added.length} added since ${revision}${added.map((entry) => `\n  - ${entry}`).join('')}`,
    );
  }
  if (process.exitCode)
    console.error('Baselines may only shrink; fix the listed entries instead.');
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main(process.argv.slice(2));
