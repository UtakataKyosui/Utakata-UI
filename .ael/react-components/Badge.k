import ael
import ael.impl
import ael.ref

ael.Component("react_badge") {
    parent = ref.component("react_components")
    title = "Badge"
    statement = "A static label that shows a status or category with short text and an optional icon."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_badge")) {
    owns = [impl.glob("packages/react/src/components/Badge.tsx")]
}
