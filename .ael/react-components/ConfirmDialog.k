import ael
import ael.impl
import ael.ref

ael.Component("react_confirm_dialog") {
    parent = ref.component("react_components")
    title = "ConfirmDialog"
    statement = "A confirmation dialog built on AlertDialog that requires its title, consequence, action labels and confirming handler."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_alert_dialog")) { purpose = "Renders the AlertDialog parts for focus, dismissal and semantics." }
        ael.Use(ref.component("react_button")) { purpose = "Renders the cancel and confirming actions." }
    ]
}
impl.Bind(ref.component("react_confirm_dialog")) {
    owns = [impl.glob("packages/react/src/components/ConfirmDialog.tsx")]
}
