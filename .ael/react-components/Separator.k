import ael
import ael.impl
import ael.ref

ael.Component("react_separator") {
    parent = ref.component("react_components")
    title = "Separator"
    statement = "A horizontal or vertical divider that is decorative by default."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_separator")) {
    owns = [impl.glob("packages/react/src/components/Separator.tsx")]
}
