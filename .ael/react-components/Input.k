import ael
import ael.impl
import ael.ref

ael.Component("react_input") {
    parent = ref.component("react_components")
    title = "Input"
    statement = "A single-line native text input built on Base UI Input that integrates with Field."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_input")) {
    owns = [impl.glob("packages/react/src/components/Input.tsx")]
}
