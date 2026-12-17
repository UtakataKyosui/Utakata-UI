import ael
import ael.impl
import ael.ref

ael.Component("react_spinner") {
    parent = ref.component("react_components")
    title = "Spinner"
    statement = "An indeterminate loading indicator with a visually hidden status label."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_spinner")) {
    owns = [impl.glob("packages/react/src/components/Spinner.tsx")]
}
