import ael
import ael.impl
import ael.ref

ael.Component("react_empty") {
    parent = ref.component("react_components")
    title = "Empty"
    statement = "An empty state with a heading, an explanation and optional actions."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_empty")) {
    owns = [impl.glob("packages/react/src/components/Empty.tsx")]
}
