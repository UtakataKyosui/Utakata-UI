import ael
import ael.impl
import ael.ref

ael.Component("react_textarea") {
    parent = ref.component("react_components")
    title = "Textarea"
    statement = "A multi-line native textarea that integrates with Field labelling and validation."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_textarea")) {
    owns = [impl.glob("packages/react/src/components/Textarea.tsx")]
}
