import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { digest, sourceFingerprint } from './evidence-contract.mjs';

function missingRuleChecks({ projects, requiredIds }, records) {
  const covered = new Set(
    records.flatMap(({ project, rules }) =>
      rules.map((rule) => JSON.stringify([project, rule])),
    ),
  );
  return projects.flatMap((project) =>
    requiredIds
      .filter((rule) => !covered.has(JSON.stringify([project, rule])))
      .map((rule) => `${project}: ${rule}`),
  );
}

function validateAttempt(attempt, requireAttachments) {
  const { status, attachments = [] } = attempt ?? {};
  return (
    status === 'passed' &&
    Array.isArray(attachments) &&
    (!requireAttachments || attachments.length > 0) &&
    attachments.every((attachment) => {
      try {
        const { path, sha256 } = attachment;
        return digest(readFileSync(path)) === sha256;
      } catch {
        return false;
      }
    })
  );
}

function validateRecord(record, { projects, requiredIds, requireAttachments }) {
  return (
    record?.status === 'passed' &&
    projects.includes(record.project) &&
    Array.isArray(record.rules) &&
    record.rules.every((rule) => requiredIds.includes(rule)) &&
    Array.isArray(record.attempts) &&
    record.attempts.length > 0 &&
    record.attempts.every((attempt) =>
      validateAttempt(attempt, requireAttachments && record.rules.length > 0),
    )
  );
}

function matchesEvidenceContext(
  evidence,
  { commit, contract, source, environment },
) {
  return (
    evidence.commit === commit &&
    evidence.contract === contract &&
    evidence.source === source &&
    evidence.environmentHash === environment &&
    typeof source === 'string' &&
    typeof environment === 'string' &&
    digest(JSON.stringify(evidence.environment)) === environment &&
    evidence.schemaVersion === 2 &&
    Array.isArray(evidence.requirements?.requiredIds) &&
    Array.isArray(evidence.requirements?.projects) &&
    digest(JSON.stringify(evidence.requirements)) === contract &&
    evidence.requireAttachments === evidence.requirements.requireAttachments
  );
}

// Evidence is valid only for this commit and this rule/environment contract.
export function validateEvidence(evidence, context) {
  return (
    !!evidence &&
    matchesEvidenceContext(evidence, context) &&
    evidence.status === 'passed' &&
    evidence.missing?.length === 0 &&
    evidence.axeFailures?.length === 0 &&
    Array.isArray(evidence.records) &&
    evidence.records.length > 0 &&
    evidence.records.every((record) =>
      validateRecord(record, evidence.requirements),
    ) &&
    missingRuleChecks(evidence.requirements, evidence.records).length === 0
  );
}

// A skipped/fixme/expected-failure check is missing evidence, not a passing gate.
export default class RequiredBrowserChecks {
  constructor(options = {}) {
    this.requiredIds = options.requiredIds ?? [];
    this.projects = options.projects ?? ['chromium-light', 'chromium-dark'];
    this.manualRules = options.manualRules ?? [];
    this.coverage = options.coverage ?? {};
    this.requireAttachments = options.requireAttachments ?? true;
    this.axeFailures = [];
    this.attachments = new Map();
    this.outputFile =
      options.outputFile ?? 'test-results/browser-evidence.json';
  }

  onBegin(config, suite) {
    this.axeFailures = [];
    this.attachments.clear();
    this.config = config;
    this.source = sourceFingerprint();
    this.tests = suite.allTests();
    this.rulesByTest = new Map(
      this.tests.map((test) => [
        test,
        {
          project: test.parent.project()?.name,
          rules: this.requiredIds.filter((id) =>
            test.title.includes(`[${id}]`),
          ),
        },
      ]),
    );
    this.missing = missingRuleChecks(
      { projects: this.projects, requiredIds: this.requiredIds },
      [...this.rulesByTest.values()],
    );
  }

  onTestEnd(test, result) {
    const attachments = (result.attachments ?? []).map((attachment, index) => {
      let path = attachment.path;
      if (attachment.body) {
        const name = createHash('sha256')
          .update(`${test.id}:${index}:${result.retry}`)
          .digest('hex');
        path = join(dirname(this.outputFile), 'evidence', `${name}.json`);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, attachment.body);
      }
      // Independently reject incomplete axe output, even if a spec omits its
      // assertion. Intentionally invalid detector fixtures do not attach -axe.
      if (attachment.name.endsWith('-axe')) {
        try {
          const axe = JSON.parse(
            attachment.body?.toString() ?? readFileSync(path, 'utf8'),
          );
          if (axe.violations?.length !== 0 || axe.incomplete?.length !== 0)
            this.axeFailures.push(`${test.title}: ${attachment.name}`);
        } catch {
          this.axeFailures.push(`${test.title}: unreadable ${attachment.name}`);
        }
      }
      let sha256;
      try {
        sha256 = digest(readFileSync(path));
      } catch {
        this.axeFailures.push(
          `${test.title}: missing attachment ${attachment.name}`,
        );
      }
      return {
        name: attachment.name,
        contentType: attachment.contentType,
        path,
        sha256,
      };
    });
    this.attachments.set(result, attachments);
  }

  onEnd(result) {
    const unverified = this.tests?.filter(
      (test) =>
        test.expectedStatus !== 'passed' ||
        test.results.length === 0 ||
        test.results.some(
          (result) =>
            result.status !== 'passed' ||
            (this.requireAttachments &&
              this.rulesByTest.get(test).rules.length > 0 &&
              !this.attachments.get(result)?.length),
        ),
    );
    let failed =
      !this.tests?.length ||
      unverified?.length ||
      this.missing?.length ||
      this.axeFailures.length ||
      this.source !== sourceFingerprint() ||
      (result && result.status !== 'passed');
    if (this.tests) {
      const commit =
        process.env.GITHUB_SHA ||
        execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
      const requirements = {
        requiredIds: this.requiredIds,
        projects: this.projects,
        manualRules: this.manualRules,
        coverage: this.coverage,
        requireAttachments: this.requireAttachments,
      };
      const contract = digest(JSON.stringify(requirements));
      const evidence = {
        schemaVersion: 2,
        requirements,
        commit,
        sourceDirty:
          execFileSync('git', ['status', '--porcelain'], {
            encoding: 'utf8',
          }).trim().length > 0,
        contract,
        source: this.source,
        requireAttachments: this.requireAttachments,
        createdAt: new Date().toISOString(),
        durationMs: result?.duration,
        environment: {
          platform: process.platform,
          arch: process.arch,
          node: process.version,
          playwright: this.config?.version,
          projects: this.config?.projects?.map(({ name, use }) => ({
            name,
            use,
          })),
        },
        status: failed ? 'failed' : 'passed',
        missing: this.missing,
        axeFailures: this.axeFailures,
        records: this.tests.map((test) => ({
          title: test.titlePath(),
          location: test.location,
          ...this.rulesByTest.get(test),
          cases: Object.entries(this.coverage).flatMap(([component, entry]) =>
            Object.entries(entry.states)
              .filter(([, id]) => test.title.includes(`[${id}]`))
              .map(([state]) => ({ component, state })),
          ),
          status: unverified.includes(test) ? 'unverified' : 'passed',
          attempts: test.results.map((attempt) => ({
            status: attempt.status,
            duration: attempt.duration,
            errors: attempt.errors,
            attachments:
              this.attachments.get(attempt) ??
              attempt.attachments?.map(({ name, contentType, path }) => ({
                name,
                contentType,
                path,
              })),
          })),
        })),
        residual: this.manualRules.map((rule) => ({
          ...rule,
          status: 'unverified',
          tracking: {
            issue: '#49',
            owner: 'release maintainer',
            procedure: 'ACCESSIBILITY-MANUAL.md',
            due: 'before a release claims this scope is verified',
          },
        })),
      };
      evidence.environmentHash = digest(JSON.stringify(evidence.environment));
      if (
        !failed &&
        !validateEvidence(evidence, {
          commit,
          contract,
          source: evidence.source,
          environment: evidence.environmentHash,
        })
      ) {
        evidence.status = 'failed';
        failed = true;
      }
      mkdirSync(dirname(this.outputFile), { recursive: true });
      writeFileSync(this.outputFile, `${JSON.stringify(evidence, null, 2)}\n`);
    }
    if (failed) {
      console.error(
        'Required browser checks have failed or unverified results.',
      );
      if (this.missing?.length)
        console.error('Missing coverage:', this.missing);
      return { status: 'failed' };
    }
  }
}
