# CI execution policy

Quality always starts on updates of PRs to main or a `claude/release-*` branch
and on main pushes, so the required `accessibility` check always reports. Scope selection first runs the dependency-free
CI regression suite. No required check is hidden behind workflow path filters.

Each gate hashes its committed inputs, including dependency pins, verification
code, file paths/modes and deleted files. CI orchestration is not a gate input:
workflow files, `actions.lock` and the scope/evidence/gate/release-reuse scripts
decide which gates run, not what a gate tests. Each gate keeps its own job
definition as an input (`quality.yml` for checks/unit/build/docs, `browser.yml`
for browser). The `whole` hash still covers every file. The small
`ci-verification-<attempt>` artifact records the tested tree, run, attempt,
results and expiration. A later run on any same-repository PR or branch targeting
main reuses a gate whose inputs match a successful record; main does not repeat
tests just because its commit SHA is a merge commit. Releases can reuse complete
Quality evidence for the exact tested tree and the actual eight-job browser
evidence for identical browser inputs. Every newly published archive is still
built, packed and tested.

Gate hashes do not cover the base revision, so reused unit evidence cannot prove
that a baseline only shrinks. `scripts/check-baselines.mjs` therefore runs in the
`scope` job of every Quality run, without dependencies and without reuse. It
rejects entries in the public prop and JSDoc baselines that are absent at the
base: the fetched base branch for PRs, `origin/main` for manual runs, or the
commit before a push to main. A manual run on a branch behind main can fail for entries main has
since removed; update the branch. A baseline that does not exist at the base is
compared with its initial list. A missing or unresolvable base and malformed
data fail. The unit tests keep their own comparison for local runs.

`branch-policy.yml` checks PR base branches, release order and package versions
against [BRANCHING.md](BRANCHING.md). It is a separate workflow because it also
runs on `edited`, when only the base branch of a PR changes. It installs no
dependencies.

Quality first checks the Actions cache for the same Git ref and all five
gate input hashes. This uses the cache service independently of the GitHub
REST API. GitHub scopes PR entries to their merge ref. A verified full run
can authorize skips on a later run of that ref until its original expiry.
A failed matching aggregate requests fresh gates. Partial successes never
replace full evidence, and runs that reuse cached evidence never extend its
expiry. Forks cannot publish evidence through this workflow. Manual Quality
runs always execute fresh gates and can seed the cache.

On a cache miss, scope lists completed Quality runs in the 14-day reuse window, then opens
records for at most the eight newest eligible runs, with two runs in flight.
Keeping a newest-first prefix preserves the order of passes and failures.
For a PR, the newest main push for the exact merge base can be opened as
one additional record. It can establish the baseline only, never gate reuse.
When GitHub reports a rate limit, lookup stops starting new requests and uses
the records it could verify. The run listing and each record's API reads and
artifact download are retried up to three times, with a short wait, only for
HTTP 5xx and network errors; 4xx errors, identity mismatches and malformed
artifacts fail at once, and a lookup that still fails falls back as before.
Test results are never retried here. Each run's head commit is fingerprinted locally
and fetched by SHA when its branch was deleted. The scope log lists which
gates each record authenticated. Older records outside the lookup limit
expire from consideration even if their artifacts are still available.

Only completed runs from this repository, targeting main, are eligible. Forks,
untrusted events, forged hashes, unavailable artifacts, incomplete matrices and
expired evidence cannot provide a pass. Artifact hashes are recomputed per gate
against GitHub's run head. When a PR's tested merge tree differs from its head,
only gates whose hashes match the head are authenticated; `whole` evidence then
does not apply. Only an authenticated gate can supply a pass. A run without an
evidence artifact, or whose head commit cannot be fetched, is ignored: it
neither supplies a pass nor invalidates one. If the run list is unavailable,
Quality runs full gates. Errors fetching or validating an individual record
are logged with the run and attempt. The affected run's verified head inputs
block older passes with matching hashes while unrelated records stay eligible.
A newer failed gate with a matching declared hash
invalidates an older green result, even when unauthenticated. A job timeout
reports `cancelled`, so a `cancelled` or `missing` gate also invalidates, except
in a first attempt whose overall conclusion is `cancelled` (superseded by a
newer push or cancelled manually). A cancelled rerun still invalidates, because
its record carries the earlier attempt's failures.
Browser evidence is proven per matrix job. Each job's outcome comes from
GitHub's job list for that run, not from the artifact, so one run can prove the
jobs that passed even when another job failed. A job that ran and failed or
timed out invalidates older passes of that job; a job the run did not plan to
execute neither proves nor invalidates anything. The browser gate is reused
only when all seven required jobs are proven, possibly by different runs, and the reuse
expires with the earliest of those proofs.

Quality reuses browser jobs one by one. Scope passes only the jobs without
proof to `browser.yml` (`browser_projects` and `screen_readers`, whose defaults
are the full required matrix for Release, plus VoiceOver for manual runs) and records the planned job
names as `browser_plan` in the evidence. Because the called workflow reports a
single result, the aggregate requires every job to be either planned or reused
with a matching, unexpired proof, never both, and requires that result to be
`success` when anything was planned and `skipped` otherwise. When only one job
failed, the next run with the same inputs reruns only that job.
Failed or unverified required work still blocks the aggregate. The summary
links the original run and attempt.

Incremental runs inherit only a complete, unexpired tested baseline. An unknown
baseline runs all gates. Inherited evidence keeps the earliest original expiry;
re-exporting does not extend its 14-day lifetime. Manual Quality runs and release
`full_verification` bypass reuse. Fallow remains a fresh PR diff audit.

To verify reuse on a PR, wait for a passing Quality run with a
`ci-verification-<attempt>` artifact, then push an edit limited to this CI guide
(or, across PRs, open another PR with only such an edit).
In the next run's **CI execution plan**, confirm that the changed documentation
is checked and that any reused unit, build, docs, or browser gate links to the
earlier run and attempt. The aggregate `accessibility` check must still pass.

A stable version-only edit to the React manifest runs lint, React build/packed
consumers and Docs/registry generation, without unrelated unit/browser jobs.
Changes to `tests/browser/v2-reference*` also select the packed-package step,
which compiles and runs the v2 sizing reference screen against the tarball.
A change limited to the React manifest's `files` field runs lint, the React
build and packed-package verification (`verify-react-package.mjs`) without
Docs, unit, browser or screen reader jobs. Other changed paths still add their
own gates. Mixed manifest edits (including `files` plus `version`) and changes
to dependencies, exports, scripts, engines or other metadata retain full gates.
Browser input hashes omit only the React distribution version; all remaining
manifest fields still invalidate browser evidence. No tests are skipped merely
because a component was not added.

`scripts/ci-scope.mjs` selects independent checks/unit/build/docs/browser/fallow jobs:

| Change                                                       | Required work                                                                                      |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Root README/accessibility policy                             | Changed-file Biome; agent checks if instructions changed                                           |
| GitHub Issue/PR templates, label workflows and Actions lock  | Changed-file Biome; workflow changes also trigger lockfile verification                            |
| OpenSpec artifacts                                           | Changed-file Biome; every checks job validates all OpenSpec artifacts                              |
| Docs content/examples                                        | Docs build; types/Markuplint for source examples                                                   |
| React component/API/metadata                                 | Types, related unit tests, React build/packed consumers, Docs, browser, fallow; Markuplint for TSX |
| React CSS                                                    | React/Docs build, rendered browser checks, fallow                                                  |
| React unit fixture                                           | Types, related unit tests, fallow                                                                  |
| Public prop conventions, base-revision/baseline checks       | Changed-file Biome, unit tests, fallow                                                             |
| Docs HTTP MCP configuration                                  | Docs build, agent Markdown contract and local HTTP delivery-route checks                           |
| CLI (bundled into React)                                     | Changed-file Biome, CLI tests, packed CLI and React consumers, fallow                              |
| Browser fixture/reporter                                     | Types, browser, fallow; Markuplint for markup                                                      |
| Dependency/shared config/scope script/unknown implementation | Full gates                                                                                         |

Root config and dependency changes clear the diff base. Other PRs use Biome's
changed mode and limit Markuplint to changed existing JSX/HTML. Markuplint's
detection controls and project-wide typechecking still run when applicable.
Deleted markup still selects its gates. Scope failure fails the aggregate.

Quality checks eligible Vitest and Chromium suites individually. A whole-job
historical result can cover the job when current suite evidence confirms it.
When the job runs, shared and unlisted suites execute. The same PR, other
same-repository PRs to main, and main runs can supply evidence from the eight
most recent completed candidates within the retention window. Manual runs
execute the full set. Chromium light and dark each require their own history.
The execution summary links each reused suite to the checkout SHA and the
original GitHub run and attempt.

The reviewed list in `scripts/ci-suites.mjs` pairs dedicated test files with
component ownership in AEL. Keep dedicated test files independent of one
another, and keep Chromium rule prefixes aligned with their spec names.
Each dedicated suite hashes its own implementation and test file. Remove a
component from the reviewed list when another control depends on it. The
scope tests reject direct imports of reviewed leaves by other controls.
Shared implementations, shared fixtures,
CSS, dependency lockfiles and workflow configuration (including the pinned
Node version and Linux container) invalidate the shared inputs. Both Chromium
themes still run shared page checks when a leaf implementation changes.

Quality checks actual Vitest and Playwright JSON reports and retains them with
the run. A suite must contain completed passing tests and the report verification
step and job must have succeeded. A recent matching failure, an unknown result,
an unavailable source commit, or expired evidence causes fresh execution.
Runs that reuse suites can export evidence for suites they actually executed.
They cannot supply whole-tree, full Chromium or release proof for that project.

### Local unit results

`pnpm test:local` runs unit tests before CI and lets the pull request skip the
`unit` job. `pnpm check`, which the pre-commit hook runs, includes it.

- It runs the tests related to the change from `origin/main`
  (`vitest run --changed`), and always the library tests that read files, the
  Vitest tests outside `packages/react` and the CLI tests. Deleted files and changes outside `packages/react/src` TypeScript that
  affect unit inputs run the entire suite. `pnpm test:local --full` forces that.
- Stage changes first. A pass is recorded for the staged tree, and the
  `prepare-commit-msg` hook adds it as a `Local-Unit-Verification` commit
  trailer. After committing, run it and then `git commit --amend --no-edit`.
- Unstaged or untracked unit inputs, or a Node version outside `engines`, are
  not recorded. A repeated run with identical inputs is skipped.

Quality skips `unit` only for same-repository pull requests whose tested merge
tree has exactly the recorded unit input hash. A related-tests result also needs
a base verified by CI with the recorded base hash; without one, only a `--full`
result counts. Results expire after 14 days. A failed or unknown CI result for the
same inputs outranks them. The summary shows the commit, Node version and OS.

The trailer is a statement by someone with push access, not authenticated proof.
It therefore never applies to main, manual runs or releases, never supplies
evidence to later runs, and never makes a run a verified baseline. Main runs the
unit tests again on GitHub when no earlier CI run passed for the same inputs.
Browser, build, docs and static checks always need CI evidence.

pnpm stores are cached by setup-node's lockfile key; installs remain frozen.
Build and Release use separate store keys including their workflow policy,
package-manager pin and lockfile. A native compiler smoke check verifies the
actual Docs dependency graph immediately after install. Installation diagnostics
record why pnpm excluded the optional Astro parser or compiler bindings, and are
printed if the smoke check fails. Node must satisfy the entire development
graph, including optional parsers: `astro-eslint-parser@3.2.0` requires
`^22.22.3 || ^24.16.0 || >=26.3.0`. At Node 24.15, pnpm skipped that parser
with `unsupported_engine` and also excluded the shared compiler's optional
native children. A newer pnpm alone and cold caches did not fix this. CI uses
Node 24.16; development engines are `^24.16.0 || >=26.3.0`.
The separate build job caches npm's download cache
for the isolated packed consumer test. No dist, node_modules or test results
are reused as verification evidence. The Linux browser jobs use the official
Playwright Ubuntu 24.04 image for browser executables and OS libraries. Update
its version tag and SHA-256 digest together when changing the pinned Playwright
dependency. In warm mode the job uses the browsers supplied by the image.
`browser.yml` reports Chromium, Firefox and WebKit light/dark as six independent
results, with `fail-fast: false` to retain both sets of evidence. Each Chromium
theme runs in two `chromium-shard` jobs that only record their tests. The
`browser (chromium-*)` job then requires both shard reports, merges them, and
checks every required rule and suite across the merged results. A missing,
failed, timed-out or unrun test in either shard fails that job. Because
`playwright merge-reports` exits 0 even when a reporter fails, the job also
requires `status: passed` in `browser-evidence.json`. Evidence and
reuse keep using the `browser (chromium-*)` job names. Rerunning failed jobs
replaces only the failed shard's report. When adding a shard, update the matrix,
its total and the report's shard list together. The Chromium
jobs use up to three workers, limited by the CPUs available to the process.
Firefox and WebKit jobs use two workers. All jobs use
zero retries. On PR #240 (run 49997643284), Chromium ran 314 tests per theme
in about 4.5 minutes with two workers before this change. Compare the
**Playwright run** summary for each theme at comparable test counts and record
the full job duration for warm and cold runs.
The eight-minute suite timeout leaves time for setup and evidence upload within
the twelve-minute job limit. The previous six-minute limit left Chromium tests
unrun after the suite grew to about 315 tests (PR #243 run 49999161467 and
PR #222 run 49999180574). The original five-minute limit also left tests unrun
when the 283-test suite took 4.1 to 5.0 minutes or longer on hosted runners
(PR #165 run 43155608496 attempts 1 and 2, and PR #166 run 43153536887).
The required checks treat unrun tests as unverified. A suite that still exceeds
the timeout fails. Split the job rather
than extending it again. The job records elapsed
wall time (checkout through artifact upload), setup time, and test time in the
Actions summary. It fails above 540 seconds for those steps. The twelve-minute job
limit also covers container setup. Use the **Initialize containers** step and
full job duration when comparing image pull and end-to-end times. Six GitHub-hosted browser jobs on PR #85
(runs 42650709777–42660430846, job start to completion) took 119–149 seconds;
these runs were not separated by browser-cache hit or miss, so a cold-cache
budget remains unmeasured.
Artifacts are uploaded only after the test step runs. Release React calls the
same browser workflow and cannot publish if either theme fails. Manual main
release runs default to `release_mode: verify`; explicit `token` or `oidc` modes publish after verification.

Release workflows split into version selection, `prior`, optional verification,
and the final publication job. `scripts/prior-verification.mjs` first checks the
same immutable input evidence as Quality, including successful same-repository
PR runs. It falls back conservatively to release ancestor runs with actual
passing verification jobs when no input proof applies. An aggregate-only Quality
result cannot replace a missing input artifact. Browser proof requires all six engine /
theme jobs and both native reader jobs; an incremental main run that skipped
these jobs cannot masquerade as fresh browser evidence. API, identity, artifact
or coverage errors rerun verification. Publication always tests the exact tgz it
publishes; downloaded verification evidence is never used as a build artifact.

The browser fixture is built once per job and served with Vite preview. It has
no development optimizer that can reload a page during the first test. Unit
tests run independently from lint/types/Markuplint; CI limits Vitest to two
workers to bound contention without extending test timeouts. Docs builds run
independently from packed-package verification. Docs-only PRs do not install
isolated React/CLI consumers. CLI tests/pack verification run only when the
CLI is relevant (or on full gates).

`scripts/ci-gate.mjs` derives the required jobs from scope outputs: an applicable
job must succeed, including both themes of the reusable browser workflow.
Only irrelevant jobs may be skipped. Dependency-free negative tests cover
missing, failed, skipped and cancelled gates and run before scope selection.

The reporter writes `test-results/browser-evidence.json` and saves inline JSON
attachments under `test-results/evidence/`. The ledger records the commit,
working-tree dirty flag, timestamp, rule-contract hash, project/use settings,
Node/Playwright/platform, test locations, rule IDs, every attempt and its
duration/errors/artifact paths. Browser versions and actual measurements are
in the linked per-test attachments. Manifest manual rules and shared manual
rules remain `unverified` under `residual`. The reporter independently rejects
violations, incomplete or unreadable `*-axe` attachments. Global timeout,
expected failures, missing rules/themes, no results or any unsuccessful attempt
fail the gate. Evidence validation rejects a different commit/contract or
nonpassing records; results are always regenerated, never restored from cache.
The three baseline IDs additionally require rendered Button/Field axe,
Dialog keyboard/focus, and forced-colors tests in every selected theme.

`tests/browser/coverage.ts` explicitly registers every public component, its
public axes and relevant state checks. Manifest axes are compared against fixed
reviewed values: adding a component/value without reviewing fixtures fails.
The configuration test verifies actual rendered axis combinations (including
variant × size), and state entries reference required browser rule IDs. Each
ledger record links those component/state entries to the executed rule test.
This is axis coverage plus registered state transitions, not an assertion that
every axis × state × input × content permutation has run. Some older component
rules still combine properties; their assertions and failure artifacts remain
available. Actual assistive output, physical OS modes and browser zoom are
tracked separately in ACCESSIBILITY-MANUAL.md.

Evidence now hashes the actual nonignored source contents (including unstaged
and new files), environment/configuration and attachments. A changed source,
environment or deleted/replaced attachment invalidates evidence. Source changes
during a run fail it. Do not edit tracked source while gathering final evidence.

Browser workflow dispatch accepts `cache_mode: cold` or `warm`. Cold installs
packages into an empty pnpm store and downloads the selected browser into an
empty directory. Cold Chromium jobs also download the full Chromium build,
which the real page zoom test (`tests/browser/v2-zoom.spec.ts`) needs to load
its test-only extension. Both modes use the same image for OS libraries, enforce the
540-second budget for checkout through evidence upload, and retain both theme
artifacts. Quality's manual `browser_cache_mode` input also forwards the mode to
the reusable browser workflow, allowing verification on the PR branch. Record
run URLs, container setup times, and full job durations when comparing modes.

`pnpm test:stability` repeats the entire unit suite ten times, retaining every
JSON report and diagnostic log under `unit-stability-results/` (separate from
Playwright's cleaned output directory). Set
`STABILITY_RUNS=2..30` and `STABILITY_WORKERS=2|4|default` to reproduce load
conditions. Any failed/missing/skipped attempt fails the aggregate; later passes
cannot erase it. The manual Unit stability diagnostics workflow runs the same
command on Ubuntu. Repeated passing runs are stability evidence, not proof of
the original Skeleton failure's cause. That failure has no surviving log and
has not been reproduced; #83's cause-identification criterion remains open.

`pnpm verify:release-readiness` performs read-only checks of main's required
quality context, the protected npm environment and optional local npm authentication (the preflight is not a release gate). Unknown
or unauthorized responses are unverified and exit nonzero. npm scope rights
and Trusted Publisher settings need maintainer evidence; optionally provide
its JSON path as an argument. Each entry keyed by `npm.scope-publish-rights` or
`npm.trusted-publisher` must have `package: @utakata-ui/react`, `status: passed`,
`reviewer`, `evidence` reference and `checkedAt` within the last 30 days. Never
put tokens or private screenshots in this file. Trusted Publisher is a later
phase after the separately authorized initial token publication through Actions, not an initial
publication prerequisite. An unconfigured later phase is not overall CI-release
readiness.

For account/scope setup, GitHub Environment protection, initial Actions publication,
per-package Trusted Publisher values, and optional token/Secrets handling, see
[npm publishing setup](NPM-PUBLISHING.md). Release workflows default to verification. Manual `token` mode uses only the npm
Environment secret `NPM_TOKEN` at publication; manual `oidc` mode and version-changing main pushes
use Trusted Publishing. Initial publication needs no local login.

The reviewable `.github/required-checks.ruleset.json` requires the always
reporting `accessibility` aggregate on main, with strict checks and no bypass
actors. Applying it changes remote merge policy and requires confirmation under
AGENTS.md. After explicit user approval on 2026-11-10 JST, ruleset `26865507`
was applied and read back: active on `refs/heads/main`, strict `accessibility`
check from GitHub Actions (integration 15368), no bypass actors. This remote
setting is not applied automatically by a source PR. The `npm` environment now
permits only the main branch and has no manual reviewer gate, following the
user's explicit approval on 2026-11-11 JST. Scope ownership and the npm publisher
binding remain external prerequisites; no Secrets or publisher settings changed.

Blume hosts the documentation MCP at `/api/mcp`; it has no separate npm
package or release workflow. The Docs build verifies generated agent Markdown
against the public manifest: Props, defaults, composition, accessibility,
and usage cautions. Removed quality sections and the shared quality page must
not be published. Missing component pages or
unconverted reference components fail the build. This checks information
preservation, not WCAG conformance or assistive-technology behavior.

After the Docs build, `pnpm test:delivery-routes` packs `packages/react` and
serves the built Vercel output on 127.0.0.1 (static files through its route
table, `/api/mcp` through the built server function). Over real HTTP it checks
that `/version.json`, every ja/en component page reached from `llms.txt` (`.md`,
`Accept: text/markdown` and HTML), and MCP initialize → tools/list →
search_docs → get_page name the packed version and the same source commit, and
keep the packed manifest's Props, composition and recipe code. Fixed multi-word recipe queries in Japanese and English
(`recipeQueries`) must return their component page in the top five
`search_docs` results. `patches/blume@2.2.6.patch` makes Blume skip its
all-tokens pass for queries without Japanese or Chinese characters, which
otherwise dropped the right page for English queries; remove the patch once
Blume ships the same fix. Known-invalid
controls (tampered versions or commits, removed pages and links, empty search,
static-only hosting, a stopped server, dropped Props/composition/code) must
fail with a distinct reason. It does not contact the deployed site.

`docs-production.yml` runs the same checks daily (06:17 JST, and on demand)
against the deployed site and its MCP endpoint: it packs `packages/react` from
main and sets `UTAKATA_DOCS_ORIGIN=https://utakata-ui-docs.vercel.app`, which
makes `verify-delivery-routes.mjs` skip the local server, and
`UTAKATA_EXPECTED_COMMIT` to the checked-out commit, which `/version.json`
must match (either side may be abbreviated). Only https origins
(or loopback http) are accepted. A failure means production serves another
version or commit than main, for example after a failed or rate-limited
deployment, or that Vercel's routing or functions differ from the local build.

#### Production delivery record (2026-12-27 UTC, #186)

These passed against `https://utakata-ui-docs.vercel.app`, each with 120
Markdown/HTML pages and 120 MCP `get_page` results (ja/en). They describe the
named versions and commits only; later deployments need their own runs.

| Compared package            | Commit served and expected                                | Evidence                                                                                            |
| --------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1.2.0, packed from source   | `91d03e95dfae`, the commit in the npm provenance of 1.2.0 | [run 51700676385](https://github.com/UtakataKyosui/Utakata-UI/actions/runs/51700676385), 2026-12-25 |
| 1.2.0, packed from source   | `7f3888c32f27`                                            | [run 52033411815](https://github.com/UtakataKyosui/Utakata-UI/actions/runs/52033411815), 2026-12-27 |
| 1.2.1, npm registry tarball | `a659b083a2fd`                                            | Manual run, 2026-12-27 11:24 UTC, Linux, Node 24.16.0; no Actions run                               |

- sha256 of the 1.2.1 tarball:
  `416c690e9c6c9e5473941621d5a3e494dd105e0d0fdf315ee80abf68dc009c32`.
- The Actions runs pack the checked-out source; they do not download the npm
  tarball. 1.2.1 was published from `5867f152e3af`, an ancestor of the
  `a659b083a2fd` that production served in the manual run.
- In the manual run, expecting `7f3888c32f27` instead failed with
  `version-mismatch`, as intended.
- To compare a published tarball, build `packages/react`, set the two variables
  above and pass the `.tgz` path to
  `packages/docs/scripts/verify-delivery-routes.mjs`. Behind an HTTP proxy also
  set `NODE_USE_ENV_PROXY=1`.

The dedicated registry CLI has dependency-free Node tests (`pnpm test:cli`) in
the unit job. The build job also packs and installs it into an isolated
consumer, then tests package-name execution, catalog listing, dry-run, source
installation and repeated installs. Docs builds verify the registry's import
graph and typecheck valid/invalid consumer code installed through the CLI.
The React build copies the same CLI into `dist/cli`. `verify-react-package.mjs`
ends with `verify-bundled-cli.mjs`, which checks the packed React tarball: a
closed CLI file set, bin mode and shebang, no Node-only code or Node types behind
the public entries (static graph and a Vite browser build, both with negative
controls), the unchanged `packages/cli/tests` against the shipped files, and
npm/pnpm local, pinned temporary (through a loopback registry) and tarball runs.
`Release CLI` uses version-changing main pushes for `packages/cli/package.json` and its own `release-cli.yml` Trusted
Publisher. It does not require a published React package; sources are fetched
from the separately hosted Utakata UI registry.

Biome runs `pnpm exec biome ci .` in CI. fallow runs `audit` on PRs and reports
new problems compared with the base branch; the fallow Action and CLI are both
pinned to 3.38.1, and no PR comments are posted. To make `Quality / accessibility`
block merges, set it as a required check in branch protection. Do not make
`verify-lockfile` required: it starts only for some paths, and a required check
that a path filter skipped stays Pending
([GitHub's explanation](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)).
`gh actions-lock --verify` checks online and `--verify-local` checks reference
coverage offline; older runs for the same ref are cancelled.

Run `pnpm test:ci`, `actionlint`, and `gh actions-lock --verify` after workflow
changes. Run `gh actions-lock` whenever adding/changing an Action reference;
commit `.github/workflows/actions.lock` together with the workflow. The lockfile
verification workflow remains filtered to workflow changes, plus its scheduled
upstream verification. It downloads the pinned verifier from its release URL
and checks its SHA-256 before running full verification. Its job must not be
made a required check for every PR without an always-reporting aggregate.

Skipped _irrelevant jobs_ are allowed by the aggregate. Skipped required browser
test cases, incomplete axe results, failed jobs and cancellations are failures.
Measure cold and warm GitHub runs before claiming a duration improvement;
cache restoration itself has overhead, and parallel jobs trade runner work for
shorter elapsed time.

The React consumer verification also installs Vite 8.3.5 into its temporary
external project, imports the installed CSS and manifest with a rendered Button,
and runs a production build. The same declaration fixtures, SSR and production
build run for React/React DOM 18.3.1 with @types/react 18.3.31 / @types/react-dom
18.3.7 and React/React DOM 19.3.1 with types 19.3.0, using TypeScript 5.9.3.
These are tested versions, not a promise that every peer-range version has run.

## Verification record (2026-11-10 JST)

Local changes based on `2087236bb0305a839cbf5f2c7dd80d788792441f`,
with an uncommitted working tree; macOS arm64, Node 26.13.0, pnpm 10.18.3.
These results describe this working tree, not a GitHub run or released version.

- `pnpm check`: passed, including build/Docs and fallow (one complexity warning).
- `pnpm test:ci`: 12 passed; `actionlint` and `gh actions-lock --verify`: passed.
- `pnpm lint:markup`: 73 files clean plus both detection controls passed.
- `pnpm typecheck`, `pnpm lint`, `pnpm test:a11y`: passed (8 a11y tests).
- Full unit baseline: 194 passed; `CI=true pnpm test`: 194 passed with two
  workers. Five more full-suite runs, concurrent with the browser suite, each
  passed all 194 tests. Skeleton also passed its three focused tests. The
  original Skeleton failure was not reproduced; its root cause remains unknown.
  The worker cap is a contention mitigation, not evidence of a diagnosed fix.
- `CI=true pnpm test:a11y:browser`: 234 passed with two workers, zero retries,
  103.6 seconds including fixture build/startup. The ledger passed with no
  missing rule/theme or axe failure, 214 attachment references and 45 manual
  rules explicitly unverified. This is a local whole-suite run, not a measured
  GitHub matrix-job duration.
- Select's Escape test initially failed during the full browser run: listbox
  visibility preceded initial focus, so subsequent keys raced that effect.
  After asserting System → Dark → Light focus before Escape, all 40 cases in
  `select.spec.ts --repeat-each=10` passed. The narrow run's full-coverage
  reporter correctly failed for omitted unrelated rules; the later complete
  suite passed the reporter. For focused debugging use `--reporter=list`;
  required CI always retains the full coverage reporter.
- Packed `@utakata-ui/react@0.1.0`: isolated declaration positive/negative
  fixtures, SSR, CSS/manifest imports and Vite build passed.
- Read-only GitHub checks: branch protection returned `Branch not protected`
  (404); applicable rules for `main` returned `[]`. Therefore the aggregate is
  implemented but is not currently a repository-enforced merge requirement.
- npm public metadata lookup returned E404 for `@utakata-ui/react`. This does
  not establish scope ownership or publish rights. Initial publication, npm
  ownership/Trusted Publisher configuration, GitHub cold/warm timings, real
  assistive-technology output, OS modes and browser zoom remain unverified.

No repository settings, registry settings, tags or releases were changed.


## Browser and assistive-output extension

Chromium retains the complete browser suite. `playwright.cross-browser.config.ts`
runs the bounded Button/Field/Dialog foundation contract and detector controls on
Firefox/WebKit, light/dark. This does not extend all Chromium component/IME/
forced-color coverage to those engines. Each job preserves its own ledger and
14-day artifacts; missing/skipped/failed required cases fail the reusable gate.

The same reusable workflow runs Guidepup in serial on each disposable macos-15
(VoiceOver + headed WebKit) and windows-2025 (NVDA + headed Firefox) runner.
Setup and asset installation use the exact dev dependencies in pnpm-lock.yaml.
The NVDA job is required by Quality and React release through the existing
browser-accessibility aggregate; VoiceOver is temporarily manual (see below).
Prior evidence must prove all seven required jobs;
older Chromium-only evidence cannot skip this gate. There is no continue-on-error.
Output tests retain the actual reader transcript, reader/browser/OS versions,
commit and source fingerprint. WebKit is not Safari; no iOS or comprehension
claim follows. The broad residual manual rules remain unverified.

Output assertions read every phrase the reader spoke for the key press under
test, not only the last one. Known runner-side failures that the tests do
not hide or retry: VoiceOver failing to start (`osascript` ETIMEDOUT), another
window taking the focus from Firefox, and Firefox hanging while the page closes
in `afterEach` (both causes unknown). Each one fails the job; rerun the job and
record the run ID in #210 (NVDA) or #312 (VoiceOver).

The test page is loaded before the reader starts (`fixturePath`). When NVDA
started while Firefox was still loading, NVDA could drop its first focus event
and then report the window title as `Desktop` for the whole test, so
`navigateToWebContent` failed with "Unable to focus the application window"
although it could bring Firefox to the front (#210). The same error also occurs
when another window really has the focus: in run 52105189526 the Windows Start
menu search opened just after NVDA started, for an unknown reason. `nvda.log`
tells the two apart: `Desktop` after `error executing event: gainFocus`, or the
name of the other window. On NVDA, `reader-diagnosis` lists the
open windows, their parent processes and whether they respond, and `desktop` is
a screenshot. Both are recorded on a failure to reach the page or to hear
speech, 30 s into a hung page close, and once per worker for comparison.

VoiceOver failures seen so far (#312) are of two kinds. (1) VoiceOver does not
start: `osascript` times out on both of Guidepup's own start attempts. (2) The
name is missing from the capture: Guidepup polls VoiceOver's last phrase, and a
usage hint ("You are currently on a text field...") replaced the name before a
poll read it. The tests set VoiceOver's hint delay to 600 s for (2), so hints are
not part of this evidence. (1) has no fix here and still fails the job: in run
52118326727 a plain `osascript` answered in 0.1 s and no permission dialog was
open, but VoiceOver's start request did not return. The runner had booted about
two minutes earlier and its load average was 17; that this is the cause is
unconfirmed.
Each VoiceOver test first requires that VoiceOver announced the fixture's main
landmark after navigation, and fails at once otherwise. Every failure attaches
`voiceover-diagnosis` (what was captured, item texts, focus, frontmost
application, `osascript` response time, load and processes) and a desktop
screenshot. The `(-600)` and `(-1712)` `osascript failed` lines in the log are
Guidepup polling VoiceOver while it starts; passing runs have them too.

### VoiceOver is temporarily manual

Since 2026-12-24 the VoiceOver job is not part of the required aggregate or the
React release gate. GitHub cancelled 11 of the 12 macos-15 jobs created on
2026-12-23 and 2026-12-24 before any step ran ("The job was not acquired by
Runner of type hosted"; capacity constraints on macOS arm64 runners), which
blocked every merge and release without testing anything.

VoiceOver output is therefore **unverified** for commits without a successful
manual run; do not report it as passed. Run it when a runner is available and
record the run ID in the pull request or release notes:

```sh
gh workflow run browser.yml --ref <branch> \
  -f browser_projects='[]' -f screen_readers='["voiceover-webkit"]'
```

Manual runs are not reused as gate evidence. Make the job required again once
macOS arm64 runners are reliably assigned: move `voiceover-webkit` from
`manualScreenReaders` back to `browserJobs` in `scripts/ci-policy.mjs`, and
restore it in `scripts/verified-runs.mjs`, the `workflow_call` default in
`browser.yml`, the related tests, and this guide and `ACCESSIBILITY-TOOLS.md`.

Local extension verification: WebKit light/dark foundation and negative controls
passed (34 cases). Firefox could not launch its temporary profile on this Mac;
Firefox behavior and the OS screen reader jobs remain unverified until executed
in their respective runners. Workflow definitions are not execution evidence.


## Non-component PRs and the required aggregate

Docs configuration/assets, prose, agent instructions and CLI-only changes do not
require browser or screen reader jobs unless another changed path selects them.
The `accessibility` aggregate is the required **overall quality check**, so a
formatting/type/build failure still fails it on a non-component PR. Irrelevant
skipped jobs are accepted; required missing/skipped/failed jobs remain failures.
Regression tests combine the real scope selector and aggregate for these cases,
including Docs icon/config changes, and ensure real failures still block merging.

PR #138's run 42849682829 failed Biome formatting in
`packages/docs/blume.config.ts`; its browser gate was correctly skipped. Format
that config without changing its values rather than weakening merge protection.
No remote ruleset or required-check settings are changed by this work.


The aggregate logs each job's result and whether the changed paths require it,
and writes the same explanation to the Actions step summary. A failed Docs lint
job is therefore reported as `checks: failure; required for this change`; a skipped
browser/screen-reader workflow on that PR is explicitly `not required`. Scope
selection failures and missing/invalid outputs remain hard failures.


## package.json-driven publication

Release React and Release CLI run automatically on main pushes that touch their
own package.json. `release-version.mjs` compares the exact push-before manifest
with the checked-out manifest: only a stable version increase selects release.
Unchanged versions skip all publication work; a missing comparison base, name
mismatch or version decrease fails closed. Versions and archive filenames come
only from package.json; tag events no longer publish. Manual verify/token/oidc
remain available on main. No package version was bumped as part of this change.

The user approved removing npm Environment's reviewer gate while retaining main
restriction on 2026-11-11 JST. Remote readback confirms only main is allowed and
no required reviewer remains; no Secrets or npm publisher settings were changed.
The readiness preflight checks that new policy rather than requiring a reviewer.

Client-only Vite fixtures and the generated createRoot consumer suppress only
the known MODULE_LEVEL_DIRECTIVE warning for use client. Other warnings, including
use server, still use the default logger. Public library files are emitted by
tsc without bundling; packed consumer verification checks that every source client
boundary is present in its shipped JS. No directive is removed from the package.

## Automatic issue labels

Issue forms set their category label at submission. **Label new issues** also
reads the title of newly opened issues, including those created without a form.
It matches these prefixes case-insensitively:

| Title prefix      | Label           |
| ----------------- | --------------- |
| `[Bug]`           | `bug`           |
| `[Feature]`       | `enhancement`   |
| `[Docs]`          | `documentation` |
| `[Accessibility]` | `accessibility` |

The workflow adds the matching label while preserving existing labels. Issues
without a matching prefix stay available for manual triage. The workflow uses
the built-in token with `issues: write` and runs from the default branch.

## Outside comment labels

**Label issues with outside comments** adds `external-comment` to an issue
when someone outside the project comments on it. GitHub's
`author_association` decides who is outside: comments from `OWNER`, `MEMBER`
and `COLLABORATOR` are ignored, and so are bot accounts such as Codex and
Vercel. Comments on PRs are ignored. The workflow creates the label on first
use and never removes it, so remove it by hand once the comment is handled.

Run the workflow manually from `main` to check existing open issues. Without
the **apply** input it only lists matching issues in the run summary; with
**apply** checked it also adds the label. It uses the built-in token with
`issues: write` and never checks out repository code.

## Automatic PR labeling

When a PR targeting the default branch is opened, edited, or reopened, GitHub
resolves closing keywords such as `Closes #123` and `Fixes #456`. The workflow
adds the labels from all matching issues in this repository, deduplicates
shared labels, and preserves existing PR labels. Removing a closing reference
or changing an issue label does not remove labels already added to the PR.
The workflow uses `pull_request` because GitHub blocks `pull_request_target` in
public repositories by default, which ended every run in `startup_failure`.
Fork PRs receive a read-only token, so they are skipped; label them by hand. The
job uses only the GitHub API and never checks out PR code.

## Automatic PR branch updates

Update PR branches runs on pushes to `main` and can be dispatched manually
from `main`. It requests GitHub's merge-based **Update branch** for exactly
one PR per run: the lowest-numbered open, non-draft PR from this repository
that has auto-merge enabled and that GitHub reports as behind `main`. PRs
without auto-merge, forks, drafts and conflicting PRs are never updated.
Updating one PR at a time keeps a single full CI run in flight; when that PR
merges, the next push to `main` brings the next auto-merge PR up to date, like
a merge queue. If the updated PR fails CI and does not merge, the chain pauses
until the next push to `main` or a manual dispatch.
If a candidate's merge state is unknown, the workflow refreshes the candidate
list up to three times; PRs still unknown afterwards are skipped with a warning.
The update request includes the observed PR head SHA so GitHub can reject a
concurrent head change. A failed request fails the job.

Store `UPDATE_BRANCH_TOKEN` as a secret in the `CI` environment. Use a
fine-grained personal access token scoped to this repository with Pull requests
and Contents write permissions. The token lets the resulting PR synchronization
trigger Quality automatically. Allow `main` to use the environment without
required reviewers for unattended branch updates.

## AEL architecture contracts

The Quality scope job runs AEL before scope selection and evidence reuse. It
downloads the pinned CLI release and verifies its SHA-256 checksum. On PRs,
GitHub checks out the proposed merge commit. The job fetches the current
`main` tip, confirms it is an ancestor of that commit, and runs
`ael diff --base origin/main --fail-on-breaking HEAD` and
`ael check --allow-spec-edit --base origin/main --strict`. Main pushes and
manual runs use `ael check --strict`. A failure in any of these steps fails
the existing required `accessibility` aggregate.

Changes limited to `.ael/` do not select runtime jobs. The AEL gate validates
the model, ownership, boundaries and pins. Run affected verifiers separately
when reviewing their assertions or behavior. See the
[AEL workflow guide](https://ael.sh/docs/guides/workflow) for reviewing spec
and pin changes.

`CODEOWNERS` assigns the repository owner to review the spec and gate. The
CI flag allows validation of the proposed spec. Human review is separate.
Enforcing Code Owner approval requires a repository ruleset change and an
eligible reviewer other than the PR author.
