import ael
import ael.impl
import ael.ref

ael.Component("react_toggle_group") {
    parent = ref.component("react_components")
    title = "ToggleGroup"
    statement = "A named group of Toggle items with single or multiple pressed values, built on Base UI ToggleGroup."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
        ael.Use(ref.component("react_toggle")) { purpose = "Renders the individual toggle items." }
    ]
}
impl.Bind(ref.component("react_toggle_group")) {
    owns = [impl.glob("packages/react/src/components/ToggleGroup.tsx")]
}
