---

title: Quality checks
description: Accessibility quality rules, automated checks and what to check when changing components
---

## Accessibility quality rules [#quality-rules]

`packages/react/src/metadata/quality.ts` defines each rule's ID, requirement, verification method (`automated` / `manual`), severity (`error` / `warning`) and fix. Component-specific rules are referenced from each component's `qualityRules` in the manifest, and shared rules from `sharedQualityRules`. These are verification metadata for the library. Public documentation covers usage, Props and accessibility notes.

The public `evaluateQuality(rules, checks)` API returns each rule as `passed`, `failed` or `unverified`. `automatedPassed` means every required automated check passed, and `complete` means every rule passed, including manual ones. Warning failures do not block the automated pass. Manual items always stay `unverified`, and a CI success is not treated as overall accessibility approval. There is currently no feature for recording or approving manual results, so record the environment and results separately at release time.

## Automated checks [#automated]

`pnpm test:a11y` verifies the registered automated rules. It covers the automated rules registered in each component's metadata, starting with Button names and disabling, Field label and description association, and Dialog names, descriptions, closing with Escape and focus return. CI fails if a required automated rule fails or has no registered check. Duplicate rule IDs and checks for rules that do not exist are also errors. Failure reports include the rule ID, requirement and fix.

`pnpm test:a11y` also runs axe-core on each Button variant, Field labels and descriptions, and an open Dialog portal. Violations fail the test and show the violated rule and target element. A test that detects a button without a name confirms that the check itself works. jsdom cannot evaluate layout, so only the color contrast check is disabled.

## Adding or changing components [#changes]

- Update the rules and the checks in `packages/react/src/tests/accessibility.test.tsx` together, and add representative states.
- Before a release, manually check contrast, Tab / Shift+Tab order, focus indicators, Dialog focus movement, trapping, Escape and return, and screen reader output in real browsers.
- Passing automated checks does not guarantee overall WCAG conformance.

For requirements and verification design, see [ACCESSIBILITY.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY.md) and [ACCESSIBILITY-VERIFICATION.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/ACCESSIBILITY-VERIFICATION.md).

## CI [#ci]

On PRs to main, GitHub Actions `Quality` runs lint, type checks, a11y tests, all tests and the build. For gate selection, guarantees, static analysis and the Action lock, see [.github/CI.md](https://github.com/UtakataKyosui/Utakata-UI/blob/main/.github/CI.md).
