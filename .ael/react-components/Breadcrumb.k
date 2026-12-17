import ael
import ael.impl
import ael.ref

ael.Component("react_breadcrumb") {
    parent = ref.component("react_components")
    title = "Breadcrumb"
    statement = "Shows the current location within a hierarchy as a named navigation landmark."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_breadcrumb")) {
    owns = [impl.glob("packages/react/src/components/Breadcrumb.tsx")]
}
