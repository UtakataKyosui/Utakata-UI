import ael
import ael.impl
import ael.ref

ael.Component("react_pagination") {
    parent = ref.component("react_components")
    title = "Pagination"
    statement = "Navigation between pages using native links; page state is owned by the consumer."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_pagination")) {
    owns = [impl.glob("packages/react/src/components/Pagination.tsx")]
}
