import ael
import ael.impl
import ael.ref

ael.Component("react_field") {
    parent = ref.component("react_components")
    title = "Field"
    statement = "A form field composed from Base UI Field parts."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_field")) {
    owns = [impl.glob("packages/react/src/components/Field.tsx")]
}
