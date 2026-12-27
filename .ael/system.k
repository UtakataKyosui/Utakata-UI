import ael
import ael.impl
import ael.ref

# ---------------------------------------------------------------------------
# Intent
# ---------------------------------------------------------------------------

ael.Requirement("accessible_components") {
    title = "Accessible components by default"
    statement = "Applications get keyboard operation, focus management and name/description relationships from standard component usage, targeting applicable WCAG 2.2 A/AA criteria for the component's own guarantees."
}

ael.Requirement("machine_readable_spec") {
    title = "Machine-readable public specification"
    statement = "People and coding agents can read every public component's purpose, props, required parts and quality rules from one public manifest shipped with @utakata-ui/react."
}

ael.Requirement("typed_request_feedback") {
    title = "Exhaustive request feedback"
    statement = "Applications render a view for every asynchronous request state (idle, pending, success, rejected, failed, cancelled); omitting one is a type error."
}

ael.Requirement("source_distribution") {
    title = "Source distribution and palette checks"
    statement = "Consumers can copy component source from a registry into their project and check their color palette against WCAG contrast and visible-cue rules with the utakata-ui CLI."
}

ael.Invariant("unverified_is_not_passed") {
    category = "safety"
    title = "Unverified checks never count as passed"
    statement = "Missing, skipped, timed-out, incomplete or stale verification results never satisfy a required gate; only irrelevant skips backed by matching evidence may be excused."
    scope = [ref.component("ci_policy")]
}

ael.Invariant("manifest_lists_public_components") {
    category = "consistency"
    title = "Manifest covers the public API"
    statement = "Every public component exported from @utakata-ui/react has a manifest entry with its quality rules."
    scope = [ref.component("react_metadata"), ref.component("react_entry")]
}

ael.Invariant("jsdoc_baseline_only_shrinks") {
    category = "consistency"
    title = "Undocumented-export baseline only shrinks"
    statement = "Every own public export has JSDoc unless listed in scripts/public-api-jsdoc-baseline.json, and that baseline never gains entries."
    scope = [ref.component("react_entry"), ref.component("package_verification")]
}

# ---------------------------------------------------------------------------
# Reasoning
# ---------------------------------------------------------------------------

ael.Decision("base_ui_and_lism") {
    title = "Build on Base UI behavior and Lism CSS primitives"
    statement = "Components delegate keyboard, dismissal and focus behavior to Base UI and styling to Lism primitives and CSS custom properties."
    rationale = "Base UI already implements tested WAI-ARIA interaction patterns; a second interaction or styling system would duplicate them and drift."
    rejected_alternatives = {
        custom_interaction = "Re-implementing focus and keyboard handling per component multiplies accessibility regressions."
        second_styling_system = "A parallel styling layer would bypass the shared tokens that themes and contrast checks rely on."
    }
    governs = [ref.component("react_components")]
}

ael.Decision("manifest_is_data") {
    title = "Manifest and quality rules are runtime-free data"
    statement = "metadata/ holds plain typed data and evaluators; components import its types, never the reverse."
    rationale = "Docs generation, the Blume MCP and agents read the manifest without rendering React components, so it must not pull in component code."
    rejected_alternatives = {
        derive_from_components = "Reflecting specs from component modules would make the spec depend on React runtime and Base UI imports."
        docs_owned_spec = "Keeping the spec in the docs package would leave the published library without its own contract."
    }
    governs = [ref.component("react_metadata"), ref.component("react_components")]
}

ael.Decision("library_independent_of_tooling") {
    title = "Published library never depends on repository tooling"
    statement = "@utakata-ui/react source imports neither the CLI nor repository scripts; tooling depends on the library, not the reverse."
    rationale = "The library is published on its own; importing tooling would ship Node-only code to browsers and couple releases."
    governs = [ref.component("react")]
}

# ---------------------------------------------------------------------------
# Architecture
# ---------------------------------------------------------------------------

ael.Component("react") {
    title = "@utakata-ui/react"
    statement = "The published React UI library: components, public manifest and the package entry point."
    satisfies = [ref.requirement("accessible_components"), ref.requirement("machine_readable_spec")]
    forbids = [
        ael.Forbid(ref.component("cli")) { per = [ref.decision("library_independent_of_tooling")] }
        ael.Forbid(ref.component("ci_policy")) { per = [ref.decision("library_independent_of_tooling")] }
        ael.Forbid(ref.component("package_verification")) { per = [ref.decision("library_independent_of_tooling")] }
        ael.Forbid(ref.component("repo_tooling")) { per = [ref.decision("library_independent_of_tooling")] }
        ael.Forbid(ref.component("api_conventions")) { per = [ref.decision("library_independent_of_tooling")] }
    ]
}

ael.Component("react_entry") {
    parent = ref.component("react")
    title = "Package entry point"
    statement = "index.ts defines the root public export surface; components.ts and hooks.ts define the @utakata-ui/react/components and @utakata-ui/react/hooks subpaths, re-exporting the same declarations as the root; styling.ts re-exports Lism style types; request.ts provides RequestState and matchRequest."
    satisfies = [ref.requirement("typed_request_feedback")]
    preserves = [ref.invariant("manifest_lists_public_components"), ref.invariant("jsdoc_baseline_only_shrinks"), ref.invariant("api_convention_violations_only_shrink")]
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared styling types, date helpers and Lism utilities." }
        ael.Use(ref.component("react_metadata")) { purpose = "Re-exports componentManifest and quality rule types." }
        ael.Use(ref.component("react_accordion")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_action_button")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_alert")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_alert_dialog")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_avatar")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_badge")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_breadcrumb")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_button")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_button_group")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_calendar")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_card")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_carousel")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_chart")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_checkbox")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_collapsible")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_combobox")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_command")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_context_menu")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_date_picker")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_dialog")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_drawer")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_dropdown_menu")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_empty")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_field")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_hover_card")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_icon_button")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_input")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_input_group")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_input_otp")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_item")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_kbd")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_link_button")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_menubar")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_native_select")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_navigation_menu")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_pagination")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_popover")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_progress")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_radio_group")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_resizable")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_scroll_area")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_select")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_separator")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_sheet")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_sidebar")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_skeleton")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_slider")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_spinner")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_switch")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_table")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_tabs")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_textarea")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_titled_dialog")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_toast")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_toggle")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_toggle_group")) { purpose = "Re-exports the public API." }
        ael.Use(ref.component("react_tooltip")) { purpose = "Re-exports the public API." }
    ]
}

ael.Component("react_components") {
    parent = ref.component("react")
    title = "Components"
    statement = "Public React components and their shared implementation helpers, including Base UI part adapters, Lism styling and development-time accessibility diagnostics."
    satisfies = [ref.requirement("accessible_components")]
    preserves = [ref.invariant("control_tokens_owned_by_root"), ref.invariant("valid_extension_not_diagnosed")]
}

ael.Component("react_metadata") {
    parent = ref.component("react")
    title = "Manifest and quality rules"
    statement = "Per-component manifest entries, shared and component quality rules, and verification-state annotations."
    satisfies = [ref.requirement("machine_readable_spec")]
    preserves = [ref.invariant("manifest_lists_public_components")]
    forbids = [ael.Forbid(ref.component("react_components")) { per = [ref.decision("manifest_is_data")] }]
}

ael.Component("cli") {
    title = "@utakata-ui/cli"
    statement = "utakata-ui command: init/list/add copy registry source into a project, info reports setup, a11y checks a palette for contrast and visible cues."
    satisfies = [ref.requirement("source_distribution")]
}

ael.Component("ci_policy") {
    title = "CI scope, evidence and gates"
    statement = "Decides which checks a change needs, reuses authenticated prior evidence, and aggregates required gates for CI and releases."
    preserves = [ref.invariant("unverified_is_not_passed")]
}

ael.Component("package_verification") {
    title = "Package and API verification"
    statement = "Verifies packed @utakata-ui/react and CLI tarballs, their declarations and the public-API JSDoc contract."
    preserves = [ref.invariant("jsdoc_baseline_only_shrinks")]
}

ael.Component("repo_tooling") {
    title = "Repository tooling"
    statement = "Markup and accessibility lint, docs compiler checks, agent hooks, stress runs and browser test configuration."
    uses = [
        ael.Use(ref.component("ci_policy")) { purpose = "Reuses changedFiles from ci-scope to limit lint and stress runs to the change." }
        ael.Use(ref.component("react_metadata")) { purpose = "Playwright config derives required browser projects and checks from the manifest's quality rules." }
    ]
}

# ---------------------------------------------------------------------------
# Bindings
# ---------------------------------------------------------------------------

impl.Bind(ref.component("react_entry")) {
    owns = [
        impl.glob("packages/react/src/index.ts")
        impl.glob("packages/react/src/components.ts")
        impl.glob("packages/react/src/hooks.ts")
        impl.glob("packages/react/src/styling.ts")
        impl.glob("packages/react/src/request.ts")
    ]
}
impl.Bind(ref.component("react_components")) {
    owns = [
        impl.glob("packages/react/src/components/accessibility.ts")
        impl.glob("packages/react/src/components/calendarDate.ts")
        impl.glob("packages/react/src/components/classNames.ts")
        impl.glob("packages/react/src/components/formReset.ts")
        impl.glob("packages/react/src/components/lism.tsx")
        impl.glob("packages/react/src/components/parts.ts")
        impl.glob("packages/react/src/components/sidebarState.ts")
        impl.glob("packages/react/src/components/toastManager.ts")
    ]
}
impl.Bind(ref.component("react_metadata")) { owns = [impl.glob("packages/react/src/metadata/**")] }
impl.Bind(ref.component("cli")) { owns = [impl.glob("packages/cli/**")] }
impl.Bind(ref.component("ci_policy")) {
    owns = [
        impl.glob("scripts/ci-*.mjs")
        impl.glob("scripts/verified-runs.mjs")
        impl.glob("scripts/prior-verification.mjs")
        impl.glob("scripts/required-browser-checks.mjs")
        impl.glob("scripts/evidence-contract.mjs")
        impl.glob("scripts/release-*.mjs")
        impl.glob("scripts/publish-npm-token.mjs")
    ]
}
impl.Bind(ref.component("package_verification")) {
    owns = [impl.glob("scripts/verify-*.mjs"), impl.glob("scripts/public-api-jsdoc.mjs"), impl.glob("scripts/base-revision.mjs"), impl.glob("scripts/check-baselines.mjs")]
}
impl.Bind(ref.component("repo_tooling")) {
    owns = [
        impl.glob("scripts/lint-markup.mjs")
        impl.glob("scripts/check-docs-compiler.mjs")
        impl.glob("scripts/agent-hooks.mjs")
        impl.glob("scripts/stress-unit.mjs")
        impl.glob("playwright*.ts")
    ]
}

impl.Bind(ref.requirement("typed_request_feedback")) {
    verified_by = [impl.symbol("matchrequest::rejects_an_unknown_status_from_untyped_callers", file="packages/react/src/tests/request.test.tsx", purpose="Passes an unknown status from an untyped caller and asserts matchRequest throws instead of rendering nothing.")]
    unverified = [impl.Gap { reason = "The packed-consumer verifier in scripts/verify-react-package.mjs typechecks a fixture that omits the cancelled view. That fixture is generated by the verifier and has no AEL anchor; these bindings alone do not check exhaustiveness." }]
}

impl.Bind(ref.requirement("source_distribution")) {
    verified_by = [
        impl.symbol("wcag_color_checks::uses_the_unrounded_ratio_for_the_aa_threshold", file="packages/cli/src/a11y/check.test.ts", purpose="Asserts a ratio just below 4.5:1 fails even when it rounds to 4.5.")
        impl.symbol("wcag_color_checks::requires_a_declared_visible_cue_for_meaningful_colors", file="packages/cli/src/a11y/check.test.ts", purpose="Asserts meaningful colors without a declared non-color cue are rejected.")
    ]
    unverified = [impl.Gap { reason = "Registry install behavior is covered by packages/cli/tests/*.mjs, which are not bound here; a broken add/init would still pass these bindings." }]
}

impl.Bind(ref.requirement("accessible_components")) {
    verified_by = [
        impl.symbol("development_accessibility_diagnostics::warns_for_missing_names_on_each_public_control_without_crashing", file="packages/react/src/tests/diagnostics.test.tsx", purpose="Renders each public control without a name and asserts a development warning.")
    ]
    unverified = [impl.Gap { reason = "The jsdom binding checks development diagnostics only. See ACCESSIBILITY-VERIFICATION.md for the scope of browser, assistive-technology and manual evidence. Coverage varies by component, behavior and environment." }]
}

impl.Bind(ref.invariant("manifest_lists_public_components")) {
    verified_by = [impl.symbol("public_manifest_contract::lists_every_public_component", file="packages/react/src/tests/manifest-contract.test.tsx", purpose="Compares manifest component keys with the public component exports.")]
}

impl.Bind(ref.invariant("jsdoc_baseline_only_shrinks")) {
    verified_by = [
        impl.symbol("public_api_jsdoc::allows_the_baseline_only_to_shrink", file="packages/react/src/tests/public-api-jsdoc.test.tsx", purpose="Compares the baseline with the base revision and fails on added entries.")
        impl.symbol("public_api_jsdoc::documents_every_own_public_export_that_is_not_in_the_shrinking_baseline", file="packages/react/src/tests/public-api-jsdoc.test.tsx", purpose="Fails when an own public export outside the baseline lacks JSDoc.")
        impl.symbol("the_never_reused_scope_job_checks_baselines_unconditionally_before_selecting_gates", file="scripts/check-baselines.test.mjs", purpose="Asserts that reused evidence cannot skip the baseline comparison.")
        impl.symbol("a_missing_or_unresolvable_base_revision_fails", file="scripts/check-baselines.test.mjs", purpose="Asserts that an unknown base never counts as a pass.")
    ]
}

impl.Bind(ref.invariant("unverified_is_not_passed")) {
    verified_by = [impl.symbol("aggregate_permits_only_irrelevant_skips_every_missing_or_nonpassing_required_gate_fails", file="scripts/ci-gate.test.mjs", purpose="Feeds missing, skipped and failed required gates and asserts aggregation fails.")]
}
