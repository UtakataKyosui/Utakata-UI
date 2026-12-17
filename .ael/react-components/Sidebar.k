import ael
import ael.impl
import ael.ref

ael.Component("react_sidebar") {
    parent = ref.component("react_components")
    title = "Sidebar"
    statement = "A named navigation sidebar that collapses on wide viewports and becomes a modal Sheet on narrow viewports, composed from Sheet and native navigation elements."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_button")) { purpose = "Renders the sidebar toggle." }
        ael.Use(ref.component("react_sheet")) { purpose = "Provides the modal sidebar on narrow viewports." }
    ]
}
impl.Bind(ref.component("react_sidebar")) {
    owns = [impl.glob("packages/react/src/components/Sidebar.tsx")]
}
