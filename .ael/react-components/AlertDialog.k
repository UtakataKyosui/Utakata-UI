import ael
import ael.impl
import ael.ref

ael.Component("react_alert_dialog") {
    parent = ref.component("react_components")
    title = "AlertDialog"
    statement = "A modal confirmation for important or destructive actions, composed from Base UI Alert Dialog parts."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_dialog")) { purpose = "Reuses the backdrop, title and description parts." }
    ]
}
impl.Bind(ref.component("react_alert_dialog")) {
    owns = [impl.glob("packages/react/src/components/AlertDialog.tsx")]
}
