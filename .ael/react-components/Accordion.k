import ael
import ael.impl
import ael.ref

ael.Component("react_accordion") {
    parent = ref.component("react_components")
    title = "Accordion"
    statement = "A set of headed sections that expand and collapse, built on Base UI Accordion."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_accordion")) {
    owns = [impl.glob("packages/react/src/components/Accordion.tsx")]
}
