import ael
import ael.impl
import ael.ref

ael.Component("react_select") {
    parent = ref.component("react_components")
    title = "Select"
    statement = "A single-selection select built on Base UI Select with a portalled listbox popup."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_select")) {
    owns = [impl.glob("packages/react/src/components/Select.tsx")]
}
