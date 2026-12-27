// Reads files from the revision a change is compared with, so that baselines
// can be checked to only shrink.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const git = (...args) =>
  execFileSync('git', args, {
    cwd: resolve(import.meta.dirname, '..'),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

function baseRevision() {
  if (process.env.GITHUB_EVENT_NAME === 'pull_request') {
    const eventPath = process.env.GITHUB_EVENT_PATH;
    if (!eventPath) throw new Error('Missing GitHub pull request event file');
    const event = JSON.parse(readFileSync(eventPath, 'utf8'));
    const sha = event.pull_request?.base?.sha;
    if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha))
      throw new Error('Missing GitHub pull request base commit');
    return sha;
  }
  try {
    return git('merge-base', 'HEAD', 'origin/main');
  } catch {
    return undefined;
  }
}

/**
 * Parsed JSON of a repository-relative path at the pull request base, or at the
 * merge base with origin/main outside pull requests. Undefined when there is no
 * local merge base or the file does not exist at that revision.
 */
export function readJsonAtBase(path) {
  const revision = baseRevision();
  return revision ? readJsonAtRevision(revision, path) : undefined;
}

/**
 * Parsed JSON of a repository-relative path at an explicit revision. Undefined
 * only when the file does not exist there; an unresolvable revision throws.
 */
export function readJsonAtRevision(revision, path) {
  // An empty tree listing means the file has not landed on the base yet.
  if (!git('ls-tree', revision, '--', path)) return undefined;
  return JSON.parse(git('show', `${revision}:${path}`));
}
