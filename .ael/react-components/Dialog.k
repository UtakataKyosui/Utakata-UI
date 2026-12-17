import ael
import ael.impl
import ael.ref

ael.Component("react_dialog") {
    parent = ref.component("react_components")
    title = "Dialog"
    statement = "A modal dialog composed from Base UI Dialog parts."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_dialog")) {
    owns = [impl.glob("packages/react/src/components/Dialog.tsx")]
}
