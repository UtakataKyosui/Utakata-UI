import ael
import ael.impl
import ael.ref

ael.Component("react_table") {
    parent = ref.component("react_components")
    title = "Table"
    statement = "A static, semantic data table with a named horizontal scroll container."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_table")) {
    owns = [impl.glob("packages/react/src/components/Table.tsx")]
}
