// Checks a pull request against .github/BRANCHING.md. branch-policy.yml runs
// this without installing dependencies.
// Usage: BASE_REF=<branch> HEAD_REF=<branch> node scripts/release-branches.mjs
// HEAD must be the merge of the base (first parent) and the PR head.
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readJsonAtRevision } from './base-revision.mjs';

const prefix = 'claude/release-';
const manifest = 'packages/react/package.json';

/** The version a release branch is named after, or undefined. */
export function releaseVersion(branch) {
  if (!branch.startsWith(prefix)) return undefined;
  const version = branch.slice(prefix.length);
  return /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(version)
    ? version
    : undefined;
}

export function compareVersions(a, b) {
  const [left, right] = [a, b].map((value) => value.split('.').map(Number));
  const index = left.findIndex((part, i) => part !== right[i]);
  return index === -1 ? 0 : left[index] - right[index];
}

const invalidName = (branch) =>
  branch.startsWith(prefix) && !releaseVersion(branch);

/** The base of a release PR: the nearest earlier release not yet in main. */
function releaseBase(release, pending) {
  const earlier = pending
    .filter((branch) => compareVersions(releaseVersion(branch), release) < 0)
    .sort((a, b) => compareVersions(releaseVersion(b), releaseVersion(a)));
  return earlier[0] ?? 'main';
}

function releaseViolations({ base, head, pending, version }) {
  const found = [];
  const release = releaseVersion(head);
  const expected = releaseBase(release, pending);
  if (base !== expected)
    found.push(
      `${head} のベースは ${expected} にします。前の版を先に公開するためです（現在: ${base}）`,
    );
  if (base === 'main' && version !== release)
    found.push(
      `${manifest} の版を ${release} にします。マージすると ${version} として扱われます`,
    );
  return found;
}

function workViolations({ base, foreign, baseVersion, version }) {
  const found = foreign.map(
    (branch) =>
      `${branch} の変更が ${base} に入ります。作業ブランチは入れる先から作るか、PR のベースを ${branch} にします`,
  );
  const minor = (value) => value.split('.').slice(0, 2).join('.');
  if (base === 'main' && minor(version) !== minor(baseVersion))
    found.push(
      `${baseVersion} から ${version} への更新は、${prefix}${version} から行います。main へ直接上げられるのはパッチ版だけです`,
    );
  return found;
}

/**
 * Violations of the branch rules.
 * `pending`: release branches not yet in main. `foreign`: those among them
 * later than the base whose own commits the PR would bring into it.
 */
export function violations(pullRequest) {
  const { base, head, baseVersion, version } = pullRequest;
  const names = [base, head].filter(invalidName);
  if (names.length)
    return names.map(
      (branch) => `リリースブランチの名前は ${prefix}X.Y.Z にします: ${branch}`,
    );
  const release = releaseVersion(head);
  const target = releaseVersion(base);
  // An earlier release merged into a later one is a sync, not a publication.
  const sync = release && target && compareVersions(release, target) < 0;
  const found =
    release && !sync
      ? releaseViolations(pullRequest)
      : workViolations(pullRequest);
  if (target && ![baseVersion, release ?? target].includes(version))
    found.push(
      `${base} に入れる変更で、${manifest} の版を ${version} にはできません`,
    );
  return found;
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function isAncestor(commit, revision) {
  try {
    git('merge-base', '--is-ancestor', commit, revision);
    return true;
  } catch (error) {
    // 1 means "not an ancestor"; anything else is a failed check.
    if (error.status === 1) return false;
    throw error;
  }
}

/** Reads the PR from a repository whose origin branches are fetched. */
export function readPullRequest(base, head) {
  const remote = 'refs/remotes/origin/';
  // After the base of a PR changes, GitHub updates the merge commit later.
  if (!isAncestor('HEAD^1', remote + base))
    throw new Error(`HEAD is not a merge into ${base}; run the check again.`);
  const pending = git('for-each-ref', '--format=%(refname)', `${remote}claude/`)
    .split('\n')
    .map((ref) => ref.slice(remote.length))
    .filter(releaseVersion)
    .filter((branch) => !isAncestor(remote + branch, `${remote}main`));
  // Syncing an earlier release into a later one is allowed, so only releases
  // after the base matter. First-parent commits belong to the release branch
  // itself: a work branch that was also merged there is not foreign.
  const target = releaseVersion(base);
  const foreign = pending.filter(
    (branch) =>
      (!target || compareVersions(releaseVersion(branch), target) > 0) &&
      git('rev-list', '--first-parent', remote + branch, '^HEAD^1')
        .split('\n')
        .filter(Boolean)
        .some((commit) => isAncestor(commit, 'HEAD^2')),
  );
  return {
    base,
    head,
    pending,
    foreign,
    baseVersion: readJsonAtRevision('HEAD^1', manifest).version,
    version: readJsonAtRevision('HEAD', manifest).version,
  };
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { BASE_REF, HEAD_REF } = process.env;
  if (!BASE_REF || !HEAD_REF)
    throw new Error('BASE_REF and HEAD_REF are required.');
  const found = violations(readPullRequest(BASE_REF, HEAD_REF));
  for (const message of found) console.error(`- ${message}`);
  if (found.length) {
    console.error('規則: .github/BRANCHING.md');
    process.exitCode = 1;
  } else console.log(`Branch policy passed: ${HEAD_REF} -> ${BASE_REF}`);
}
