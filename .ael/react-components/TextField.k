import ael
import ael.impl
import ael.ref

ael.Component("react_text_field") {
    parent = ref.component("react_components")
    title = "TextField"
    statement = "A labeled single-line text input whose visible label is a required `label` string, built from Field and the Base UI Input."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
        ael.Use(ref.component("react_field")) { purpose = "Provides the label, description and error parts." }
    ]
}
impl.Bind(ref.component("react_text_field")) {
    owns = [impl.glob("packages/react/src/components/TextField.tsx")]
}
