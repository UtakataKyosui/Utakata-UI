import ael
import ael.impl
import ael.ref

ael.Component("react_sheet") {
    parent = ref.component("react_components")
    title = "Sheet"
    statement = "A modal panel attached to the top, right, bottom or left edge of the viewport, composed from Base UI Dialog parts."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
        ael.Use(ref.component("react_dialog")) { purpose = "Reuses dialog parts for the modal panel." }
    ]
}
impl.Bind(ref.component("react_sheet")) {
    owns = [impl.glob("packages/react/src/components/Sheet.tsx")]
}
