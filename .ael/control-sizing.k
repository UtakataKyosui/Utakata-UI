import ael
import ael.impl
import ael.ref

# Semantic control sizing (design/v2/adoption-adr.md, added in 1.3).

ael.Decision("semantic_control_sizing") {
    title = "Size controls by public tokens and intent, not by a layout component"
    statement = "Button takes width = hug | fill, Field.Control takes controlSize = sm | md | lg, and the Button family and Field.Control take their minimum size from the public tokens --ui-control-min-sm/md/lg."
    rationale = "Applications can state intent and retune sizes per theme while Lism props and local CSS stay available; a layout primitive or wrapper would duplicate Lism layout without removing app CSS."
    rejected_alternatives = {
        layout_components = "New Box, Stack or Grid equivalents would duplicate Lism layout primitives."
        numeric_size_prop = "Reusing the native size attribute for the semantic step would break the HTML contract."
        larger_default_in_v1 = "Raising md to 44px or stretching Field.Control changes existing screens, so it waits for v2; the md token opts in earlier."
    }
    governs = [ref.component("react_button"), ref.component("react_icon_button"), ref.component("react_field")]
}

ael.Invariant("control_target_floor") {
    category = "safety"
    title = "Control tokens never shrink a target below 24px"
    statement = "Every standard rule that reads --ui-control-min-sm/md/lg applies max(24px, token), and IconButton and square Buttons take their width from the same value."
    scope = [ref.component("react_button"), ref.component("react_icon_button"), ref.component("react_field"), ref.component("react_link_button"), ref.component("react_action_button")]
}

ael.Invariant("control_tokens_owned_by_root") {
    category = "consistency"
    title = "Components never redeclare the control tokens"
    statement = "--ui-control-min-sm/md/lg are declared once, on :root in the utakata.tokens layer, so consumer and theme overrides are inherited."
    scope = [ref.component("react_components")]
}

ael.Invariant("button_width_excludes_lism_width") {
    category = "consistency"
    title = "Button width has one owner"
    statement = "A Button with width set rejects the Lism w, min-w, max-w, sz, min-sz and max-sz props by type, a square Button rejects width, and omitting width adds no width CSS."
    scope = [ref.component("react_button")]
}

ael.Invariant("native_size_attribute_preserved") {
    category = "consistency"
    title = "The native size attribute stays an HTML attribute"
    statement = "Field.Control forwards a numeric size to the input unchanged; the semantic step is controlSize."
    scope = [ref.component("react_field")]
}

impl.Bind(ref.invariant("control_target_floor")) {
    verified_by = [
        impl.symbol("control_sizing_contract::applies_the_24px_floor_wherever_a_control_token_is_used", file="packages/react/src/tests/control-sizing.test.tsx", purpose="Reads the stylesheet and asserts every token use is wrapped in max(24px, ...).")
        impl.symbol("control_sizing_contract::keeps_iconbutton_square_at_every_size", file="packages/react/src/tests/control-sizing.test.tsx", purpose="Renders IconButton at every size and asserts the square class that takes its width from the token.")
    ]
    unverified = [impl.Gap { reason = "The vitest bindings read CSS text and classes. Rendered sizes are measured by tests/browser/control-sizing.spec.ts, which is not bound here; consumer CSS that overrides the component rules is outside the guarantee." }, impl.Gap { reason = "LinkButton and ActionButton token sizing is measured by tests/browser/control-sizing.spec.ts, which is not bound here; no anchor fails if only their rendered size regresses." }]
}

impl.Bind(ref.invariant("control_tokens_owned_by_root")) {
    verified_by = [
        impl.symbol("control_sizing_contract::declares_each_public_control_token_once_in_the_root_token_layer", file="packages/react/src/tests/control-sizing.test.tsx", purpose="Asserts each token is declared exactly once, in the root token layer.")
    ]
}

impl.Bind(ref.invariant("button_width_excludes_lism_width")) {
    verified_by = [
        impl.symbol("control_sizing_contract::adds_width_classes_only_for_fill", file="packages/react/src/tests/control-sizing.test.tsx", purpose="Asserts only width=fill adds a width class.")
        impl.symbol("control_sizing_contract::passes_fill_through_inputgroup_button_and_sidebar_trigger", file="packages/react/src/tests/control-sizing.test.tsx", purpose="Asserts inheriting components keep the width intent.")
    ]
    unverified = [impl.Gap { reason = "Type exclusivity is checked by @ts-expect-error fixtures under pnpm typecheck and scripts/verify-react-package.mjs, not by these runtime assertions; any values, className and style are not detectable." }]
}

impl.Bind(ref.invariant("native_size_attribute_preserved")) {
    verified_by = [
        impl.symbol("control_sizing_contract::keeps_the_native_size_attribute_and_defaults_controlsize_to_md", file="packages/react/src/tests/control-sizing.test.tsx", purpose="Asserts size reaches the input and controlSize defaults to md.")
    ]
}
