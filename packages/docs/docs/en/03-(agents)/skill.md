---

title: Consumer Skill
description: Use the Utakata-UI consumer Skill in your app
---

The consumer Skill (`utakata-ui`) is a procedure that lets an AI agent identify how your app uses Utakata-UI, then read the installed manifest, types and documentation in order before implementing UI. It covers only how to choose components and what stays your responsibility; it does not repeat per-component usage or list values such as variants and sizes. Version-specific details come from the manifest, types and usage guide (`dist/USAGE.md`) of the `@utakata-ui/react` installed in your app.

## Scope [#scope]

- It targets `@utakata-ui/react` 1.x. The top of the Skill states this range and the package version it ships with. Ask your agent for the Skill's version: if it differs from the installed version, the agent is reading an old copy. The Skill bundled with 1.2.0 does not state its version.
- It is for apps that use the npm package. Apps that use only copied source placed with the CLI are out of scope. In apps that use both, code that imports copied source follows the local source.
- The Skill ships inside the `@utakata-ui/react` package. Only the copy that comes from `node_modules` is distributed; installing it separately from GitHub is not supported. Updating the package updates the Skill to the same version.
- Only the consumer `utakata-ui` Skill is shipped. The repository's development Skills are not included.

## Install with pnpm [#pnpm]

With pnpm 12.11.0 or later, adding `@utakata-ui/react` as a direct dependency lets pnpm link the bundled `utakata-ui` Skill into your agent's Skill directories. This does not work in apps that use only copied source.

```sh
pnpm add @utakata-ui/react
pnpm approve
```

- A Skill is instructions the agent follows in every session, so nothing is linked until you approve it. `pnpm install` does not fail while approval is pending. Your decision is recorded under `permissions` in `pnpm-workspace.yaml`.
- Links go into the agent Skill directories that already exist in your project root, such as `.claude/skills` or `.agents/skills`. If none exists, nothing is linked. Follow the prompts of `pnpm approve` to choose the directories.
- Only direct dependencies are linked. Transitive dependencies, `pnpm dlx` and `pnpm deploy` are not, and `pnpm install --prod` skips the Skills of devDependencies.
- The links are symbolic links. pnpm lists them in a `.gitignore` in each directory, so they are not committed.
- Approving with `skills: true` also links every Skill that later versions ship. Review the differences after updating. You can instead name the Skill, for example `skills: [utakata-ui]`.
- If a `utakata-ui` copy installed earlier from GitHub with `npx skills` or `gh skill` remains, the agent may read it instead. Before you approve, remove it as described in [Remove old copies](#remove-github). If you approve while it is still there, pnpm links the bundled Skill under the name `pnpm-@utakata-ui+react-utakata-ui` instead. In that case, remove the old copy and run `pnpm install --force` to link it as `utakata-ui` again.

## Other package managers [#other-package-managers]

With npm, yarn or another package manager that does not link Skills, point your agent's Skill directory at the bundled Skill with a symbolic link. This example uses `.claude/skills` in the project root on macOS or Linux.

```sh
mkdir -p .claude/skills
ln -s ../../node_modules/@utakata-ui/react/skills/utakata-ui .claude/skills/utakata-ui
```

Codex uses `.agents/skills`. The link points into `node_modules`, so updating the package updates the Skill to the same version. The link has no target until dependencies are installed.

## Remove old copies [#remove-github]

Earlier versions of this guide installed the Skill from GitHub with `npx skills` or `gh skill`. Those copies stay separate from the Skill in `node_modules` and do not change when you update the package. Look for `utakata-ui` in these places. In a monorepo, check the git root as well.

- Project: `.claude/skills/utakata-ui`, `.agents/skills/utakata-ui`, `.codex/skills/utakata-ui`
- Home directory: `~/.claude/skills/utakata-ui`, `~/.agents/skills/utakata-ui`, `~/.codex/skills/utakata-ui`, `~/.config/agents/skills/utakata-ui`

`skills clean` in the CLI bundled with `@utakata-ui/react` searches these places, lists the copies installed from GitHub and removes them after you confirm. It keeps the bundled Skill in `node_modules` and copies without an installer record. Copies in your home directory are removed only with `--global`. Versions up to 1.2.1 do not include the CLI; use `npx -y @utakata-ui/cli@0.3.1 skills clean` there.

```sh
pnpm exec utakata-ui skills clean --dry-run
pnpm exec utakata-ui skills clean
```

With npm, replace `pnpm exec` with `npm exec --no --`.

After a copy installed with `npx skills add` is removed, `skills-lock.json` still lists it. Run `npx skills remove utakata-ui` or delete that entry.

To check by hand, tell them apart and remove them as follows:

- A symbolic link to `node_modules/@utakata-ui/react/skills/utakata-ui` is the bundled Skill. Keep it.
- A copy installed with `npx skills add` is removed with `npx skills remove utakata-ui`. Add `-g` if you installed it in your home directory.
- A copy installed with `gh skill install` records `github-repo` under `metadata` in its `SKILL.md`. `gh skill` has no removal command, so delete that `utakata-ui` directory.
- A copy with neither record was copied by hand. Check its contents before deleting it.
- Leave other Skills, AGENTS.md and CLAUDE.md untouched.

If the bundled Skill is not linked afterwards, link it with [pnpm](#pnpm) or as described in [Other package managers](#other-package-managers).

## Reference order [#order]

The Skill tells agents to read in this order. See [MCP](/en/mcp) for details.

1. Identify the installation mode with `info --json` from the bundled CLI when available, or from `package.json`, `utakata.json` and the actual imports.
2. For the npm package, read the installed manifest and types and the bundled usage guide (`dist/USAGE.md`). For copied source, read the local source. In apps that use both, decide for each import in the screen being changed.
3. Treat the hosted docs and MCP as supplementary. When they are unreachable or describe another version, do not guess APIs; prefer the types and source in your app.

## Limits [#limits]

The Skill is guidance and does not guarantee the accessibility of generated UI. Verify keyboard operation, screen readers, themes and zoom in your app.
