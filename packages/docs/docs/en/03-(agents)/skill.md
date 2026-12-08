---

title: Consumer Skill
description: Install, update and remove the Utakata-UI consumer Skill in your app
---

The consumer Skill (`utakata-ui`) is a procedure that lets an AI agent identify how your app uses Utakata-UI, then read the installed manifest, types and documentation in order before implementing UI. It contains no API list. Version-specific details come from the manifest and types of the `@utakata-ui/react` installed in your app.

## Scope [#scope]

- It targets `@utakata-ui/react` 1.x. The same range is stated at the top of the Skill.
- It covers both the npm package and copied source placed with `@utakata-ui/cli`.
- Only `packages/react/skills/utakata-ui/` is distributed. The repository's development Skills are not included. Do not install every Skill at once.

## Install with pnpm [#pnpm]

With pnpm 12.11.0 or later, adding `@utakata-ui/react` as a direct dependency lets pnpm link the bundled `utakata-ui` Skill into your agent's Skill directories. This applies to apps that use the npm package, not to copied source placed with `@utakata-ui/cli`.

```sh
pnpm add @utakata-ui/react
pnpm approve
```

- A Skill is instructions the agent follows in every session, so nothing is linked until you approve it. `pnpm install` does not fail while approval is pending. Your decision is recorded under `permissions` in `pnpm-workspace.yaml`.
- Links go into the agent Skill directories that already exist in your project root, such as `.claude/skills` or `.agents/skills`. If none exists, nothing is linked. Follow the prompts of `pnpm approve` to choose the directories.
- Only direct dependencies are linked. Transitive dependencies, `pnpm dlx` and `pnpm deploy` are not, and `pnpm install --prod` skips the Skills of devDependencies.
- The links are symbolic links. pnpm lists them in a `.gitignore` in each directory, so they are not committed.
- Approving with `skills: true` also links every Skill that later versions ship. Review the differences after updating. You can instead name the Skill, for example `skills: [utakata-ui]`.
- Combining this with `npx skills` or `gh skill` below can leave the same Skill installed twice. Choose one.

## Install [#install]

Run these in the project root of your app. Replace `<ref>` with the tag or full commit SHA of the release you want. You do not need to clone the repository.

```sh
npx skills add UtakataKyosui/Utakata-UI@<ref> --skill utakata-ui -a codex
npx skills add UtakataKyosui/Utakata-UI@<ref> --skill utakata-ui -a claude-code

gh skill install UtakataKyosui/Utakata-UI packages/react/skills/utakata-ui --pin <ref> --agent codex --scope project
gh skill install UtakataKyosui/Utakata-UI packages/react/skills/utakata-ui --pin <ref> --agent claude-code --scope project
```

These commands follow each tool's public documentation. Utakata-UI has not yet verified installation, recognition, update or removal with specific tool or agent versions. Check each tool's current help before running them, and confirm in your app that the agent actually recognizes the Skill. Switching tools midway can leave the same Skill installed twice, so check the install location and tracking files.

## Copy manually [#manual]

If you cannot use an installer, copy `packages/react/skills/utakata-ui/` at the tag or commit you want into your agent's project Skill directory. Record the `<ref>` you copied from and replace the files the same way when updating.

## Update [#update]

To change the pinned version, install again with the new `<ref>`. Afterwards, check that the supported range at the top of the Skill matches the `@utakata-ui/react` version in your app. If a modified Skill or an unmanaged Skill with the same name exists, review the differences and back it up first; forced overwriting is not recommended.

## Remove [#remove]

If your installer provides a removal feature, use its documented procedure. If it does not, check where the Skill was placed and its tracking file, then delete only the `utakata-ui` entries by hand. Do not use a removal command that does not exist, and leave AGENTS.md, CLAUDE.md and other Skills untouched.

## Reference order [#order]

The Skill tells agents to read in this order. See [MCP](/en/mcp) for details.

1. Identify the installation mode with `info --json` from `@utakata-ui/cli` when available, or from `package.json`, `utakata.json` and the actual imports.
2. For the npm package, read the installed manifest and types; for copied source, read the local source.
3. Treat the hosted docs and MCP as supplementary. When they are unreachable or describe another version, do not guess APIs; prefer the types and source in your app.

## Limits [#limits]

The Skill is guidance and does not guarantee the accessibility of generated UI. Verify keyboard operation, screen readers, themes and zoom in your app.
