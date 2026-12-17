import ael
import ael.impl
import ael.ref

ael.Component("react_checkbox") {
    parent = ref.component("react_components")
    title = "Checkbox"
    statement = "A checkbox with checked, unchecked and indeterminate states built on Base UI Checkbox."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_checkbox")) {
    owns = [impl.glob("packages/react/src/components/Checkbox.tsx")]
}
