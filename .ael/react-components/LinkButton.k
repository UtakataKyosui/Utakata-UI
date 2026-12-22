import ael
import ael.impl
import ael.ref

ael.Component("react_link_button") {
    parent = ref.component("react_components")
    title = "LinkButton"
    statement = "A navigation link that looks like a Button: a native anchor with a required `href`, sharing Button variants and sizes."
    preserves = [ref.invariant("control_target_floor")]
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_link_button")) {
    owns = [impl.glob("packages/react/src/components/LinkButton.tsx")]
}
