import ael
import ael.impl
import ael.ref

# Public API naming and vocabulary (openspec/changes/enforce-public-api-conventions).

ael.Requirement("consistent_public_props") {
    title = "One name and one vocabulary per public concept"
    statement = "Props declared by @utakata-ui/react use the same name and the same value vocabulary for the same concept in every public component, so people and coding agents can reuse what they learned from another component. The name alone tells what to pass, without reading its type or comment."
}

ael.Invariant("api_convention_violations_only_shrink") {
    category = "consistency"
    title = "No new public prop convention violations"
    statement = "Every own prop of every public component follows packages/api-conventions/src/rules.mjs, unless the violation is in the baseline, which never gains entries, or is a registered exception with a reason and a decision reference."
    scope = [ref.component("api_conventions"), ref.component("react_entry")]
}

ael.Invariant("unresolved_api_is_not_conforming") {
    category = "safety"
    title = "Unresolved public props never count as conforming"
    statement = "The inspection fails when it finds no public component or cannot resolve or classify one, and each state callback is compared with a state type or reported."
    scope = [ref.component("api_conventions")]
}

ael.Decision("conventions_checked_on_resolved_types") {
    title = "Check conventions on resolved public types in a private workspace package"
    statement = "@utakata-ui/api-conventions reads component props from the TypeScript program of the public entry and applies rules kept as data; it is never published or imported by the library."
    rationale = "Omit, unions and WithLismProps decide the final props, so only resolved types show what consumers see. A separate package keeps the detector, its rules and its invalid fixtures together without adding maintainer policy to the published manifest."
    rejected_alternatives = {
        syntax_lint = "Biome or ESLint syntax rules see one file and cannot tell own props from inherited ones after type composition."
        rules_in_manifest = "The manifest ships to consumers; internal naming policy and known violations do not belong there."
        prop_name_allowlist = "Registering every component-specific prop name costs more than it prevents; known synonyms are rejected instead."
    }
    motivated_by = [ref.requirement("consistent_public_props")]
    governs = [ref.component("api_conventions")]
}

ael.Decision("public_prop_vocabulary") {
    title = "Shared names and values for public props"
    statement = "size is sm, md or lg; variant names an appearance and never default; state callbacks are on<State>Change with the new value first. tone (meaning), color (a color) and kind (a type of content) are separate from variant unless they select a visual form. The end of opening or closing is onOpenChangeComplete, never onOpen or onClose."
    rationale = "These names already dominate the public API and match Base UI state callbacks, so existing components need the fewest exceptions."
    rejected_alternatives = {
        default_variant = "default says which value is used when omitted, not what it looks like, and hides the difference between components."
        ban_tone_color_kind = "Banning these names outright rejects props for a different concept, such as a color for chart data."
        bare_open_close = "onOpen and onClose do not say whether they fire on the state change or after its animation."
        rename_now = "Renaming the existing violations would break consumers; the baseline records them for a separate decision."
    }
    motivated_by = [ref.requirement("consistent_public_props")]
    governs = [ref.component("react_components"), ref.component("api_conventions")]
}

ael.Decision("prop_names_state_their_role") {
    title = "A prop name states its role without its type"
    statement = "errorMessage is the text of the error shown now and marks the control invalid; <action>ErrorMessage is the text prepared for a failed action; error is a caught value, never text. Booleans that HTML or Base UI already name keep that name; every other boolean is is<State>, such as isCurrent. icon, startIcon and endIcon are decorative graphics hidden from assistive technology, never information or controls. packages/api-conventions/src/rules.mjs keeps what each standard name takes, what it does not take and an example, and violation messages show them."
    rationale = "Call sites, diffs and coding agents often see a name without its type. One name for different roles, or a bare adjective that could also be a value, forces the reader to gather more context."
    rejected_alternatives = {
        one_error_name = "Calling every error text error merged the current field error, prepared failure text and caught values."
        bare_booleans = "current could be a page number and icon and iconOnly differed only by type."
        is_for_every_boolean = "isOpen or isDisabled would differ from the open and disabled that HTML and Base UI parts of the same component take."
        left_right_icons = "Left and right are wrong in right-to-left text; start and end follow the text direction."
    }
    motivated_by = [ref.requirement("consistent_public_props")]
    governs = [ref.component("react_components"), ref.component("api_conventions")]
}

ael.Decision("resizable_layout_is_uncontrolled") {
    title = "Resizable.Group reports layout without a controlled prop"
    statement = "Resizable.Group keeps panel sizes uncontrolled: panels take defaultSize and the group reports sizes through onLayoutChange, an exception to pairing state callbacks with a prop."
    rationale = "Sizes change continuously while dragging, and persistence only needs the reported layout. The layout prop that Lism contributes selects a CSS layout and is unrelated."
    governs = [ref.component("react_resizable")]
}

ael.Component("api_conventions") {
    title = "@utakata-ui/api-conventions"
    statement = "Private workspace package that lists the own props of public components and reports naming and vocabulary violations."
    satisfies = [ref.requirement("consistent_public_props")]
    preserves = [ref.invariant("api_convention_violations_only_shrink"), ref.invariant("unresolved_api_is_not_conforming")]
    uses = [
        ael.Use(ref.component("package_verification")) { purpose = "Reuses the public-entry TypeScript program and the base-revision reader of the JSDoc contract." }
        ael.Use(ref.component("react_entry")) { purpose = "Tests import the public entry so that component changes select them." }
    ]
}

impl.Bind(ref.component("api_conventions")) { owns = [impl.glob("packages/api-conventions/**")] }

impl.Bind(ref.invariant("api_convention_violations_only_shrink")) {
    verified_by = [
        impl.symbol("public_api_conventions::reports_no_violation_outside_the_baseline_and_exceptions", file="packages/api-conventions/src/public-api.test.mjs", purpose="Inspects the real public entry and fails on any unlisted violation.")
        impl.symbol("public_api_conventions::allows_the_baseline_only_to_shrink", file="packages/api-conventions/src/public-api.test.mjs", purpose="Compares the baseline with the base revision and fails on added entries.")
        impl.symbol("the_never_reused_scope_job_checks_baselines_unconditionally_before_selecting_gates", file="scripts/check-baselines.test.mjs", purpose="Asserts that reused evidence cannot skip the baseline comparison.")
    ]
    unverified = [impl.Gap { reason = "Synonyms missing from the alias table and names that are well-formed but misleading are not detected; reviewers must catch them." }]
}

impl.Bind(ref.invariant("unresolved_api_is_not_conforming")) {
    verified_by = [
        impl.symbol("inspect_public_props::fails_when_no_public_component_is_found", file="packages/api-conventions/src/inspect.test.mjs", purpose="Inspects an entry without components and asserts an error.")
        impl.symbol("inspect_public_props::fails_when_component_props_cannot_be_resolved", file="packages/api-conventions/src/inspect.test.mjs", purpose="Inspects a component whose props are any and asserts an error.")
    ]
}
