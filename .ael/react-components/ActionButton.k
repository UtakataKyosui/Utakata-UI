import ael
import ael.impl
import ael.ref

ael.Component("react_action_button") {
    parent = ref.component("react_components")
    title = "ActionButton"
    statement = "An action whose visible text is a required `label`, with decorative start and end icons, sharing Button variants and sizes."
    preserves = [ref.invariant("control_target_floor")]
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_action_button")) {
    owns = [impl.glob("packages/react/src/components/ActionButton.tsx")]
}
