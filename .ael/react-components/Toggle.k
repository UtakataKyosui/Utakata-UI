import ael
import ael.impl
import ael.ref

ael.Component("react_toggle") {
    parent = ref.component("react_components")
    title = "Toggle"
    statement = "A two-state button that stays pressed or unpressed, built on Base UI Toggle."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
        ael.Use(ref.component("react_button")) { purpose = "Reuses the accessible-name prop type." }
    ]
}
impl.Bind(ref.component("react_toggle")) {
    owns = [impl.glob("packages/react/src/components/Toggle.tsx")]
}
