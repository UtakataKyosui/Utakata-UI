import ael
import ael.impl
import ael.ref

ael.Component("react_titled_dialog") {
    parent = ref.component("react_components")
    title = "TitledDialog"
    statement = "A modal dialog built on Dialog that requires its title, body and close button text."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_dialog")) { purpose = "Renders the Dialog parts for focus, dismissal and semantics." }
        ael.Use(ref.component("react_button")) { purpose = "Renders the close action." }
    ]
}
impl.Bind(ref.component("react_titled_dialog")) {
    owns = [impl.glob("packages/react/src/components/TitledDialog.tsx")]
}
