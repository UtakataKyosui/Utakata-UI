import ael
import ael.impl
import ael.ref

ael.Component("react_toast") {
    parent = ref.component("react_components")
    title = "Toast"
    statement = "Temporary notifications managed by the Base UI Toast manager, announced without moving focus."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_toast")) {
    owns = [impl.glob("packages/react/src/components/Toast.tsx")]
}
