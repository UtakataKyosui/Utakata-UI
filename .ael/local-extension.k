import ael
import ael.impl
import ael.ref

# Local extension contract (design/v2/style-extension.md).

ael.Invariant("valid_extension_not_diagnosed") {
    category = "consistency"
    title = "Allowed local extensions are not reported as violations"
    statement = "Development diagnostics report broken names or references on the elements a component owns; native HTML with style, external controls or a local class are never a reason to warn."
    scope = [ref.component("react_components")]
}

impl.Bind(ref.invariant("valid_extension_not_diagnosed")) {
    verified_by = [
        impl.symbol("development_accessibility_diagnostics::reports_only_the_broken_control_among_allowed_local_extensions", file="packages/react/src/tests/diagnostics.test.tsx", purpose="Renders styled native HTML, an external control and classed library controls next to a blank IconButton label and asserts that the blank label is the only warning.")
    ]
    unverified = [impl.Gap { reason = "One composition in jsdom: it does not cover every component that runs diagnostics, dynamic updates or consumer CSS that changes computed visibility." }]
}
