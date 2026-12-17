import ael
import ael.impl
import ael.ref

ael.Component("react_button") {
    parent = ref.component("react_components")
    title = "Button"
    statement = "An action control built on the native button behavior from Base UI."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_button")) {
    owns = [impl.glob("packages/react/src/components/Button.tsx")]
}
