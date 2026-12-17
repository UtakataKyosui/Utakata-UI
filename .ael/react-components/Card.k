import ael
import ael.impl
import ael.ref

ael.Component("react_card") {
    parent = ref.component("react_components")
    title = "Card"
    statement = "A container that groups related content with optional header, body and footer parts."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_card")) {
    owns = [impl.glob("packages/react/src/components/Card.tsx")]
}
