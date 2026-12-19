---

title: Developing with agents
description: Shared guidelines, development skills and hooks for working on this repository with Claude Code and Codex
---

The repository includes the shared development guidelines `AGENTS.md` and a `CLAUDE.md` that loads them. You can use them without changing your personal global settings.

The consumer skill for using Utakata-UI in an application is a different thing. See [Consumer Skill](/en/skill).

## Development skills [#skills]

The skills live in `skills/` and are shared through relative symbolic links from `.agents/skills/` (Codex) and `.claude/skills/` (Claude Code).

| Skill             | Purpose                                              | Claude Code          | Codex                |
| ----------------- | ---------------------------------------------------- | -------------------- | -------------------- |
| utakata-ui        | Implementing UI with the public components           | `/utakata-ui`        | `$utakata-ui`        |
| utakata-component | Developing components, the public API and manifest   | `/utakata-component` | `$utakata-component` |
| utakata-verify    | Verification and review for the scope of a change    | `/utakata-verify`    | `$utakata-verify`    |

Use the Node and pnpm versions specified in `package.json`. Reopen the repository to load the skills, and check the configuration with `/hooks` in Claude Code and Codex. Codex requires trusting the project and its hooks, and you approve that trust yourself. In environments without hook support, such as older clients, the shared guide, skills and manual verification commands still work.

## Hooks [#hooks]

The hooks share development notes at session start and, after edits and shell commands, run `git diff --check` to report whitespace errors in tracked files. They do no automatic fixes, installs or network access. They do not cover untracked files, staged diffs, or type, test and accessibility checks, so check those separately following the skill steps. The existing Vite Plus pre-commit hook is still used.

`pnpm test:agents` checks the shared links, the hook commands for both clients (including from subdirectories), whitespace error detection and that nothing is modified. It is also part of CI and `pnpm check`. Keep personal settings in files outside Git, such as `.claude/settings.local.json`.

Configuration format references: [Claude Skills](https://code.claude.com/docs/en/skills), [Claude Hooks](https://code.claude.com/docs/en/hooks), [OpenAI Skills](https://learn.chatgpt.com/docs/build-skills), [OpenAI Hooks](https://learn.chatgpt.com/docs/hooks).
