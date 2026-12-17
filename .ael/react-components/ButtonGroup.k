import ael
import ael.impl
import ael.ref

ael.Component("react_button_group") {
    parent = ref.component("react_components")
    title = "ButtonGroup"
    statement = "A named group that visually joins related Buttons horizontally or vertically."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_button_group")) {
    owns = [impl.glob("packages/react/src/components/ButtonGroup.tsx")]
}
