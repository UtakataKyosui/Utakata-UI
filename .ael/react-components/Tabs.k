import ael
import ael.impl
import ael.ref

ael.Component("react_tabs") {
    parent = ref.component("react_components")
    title = "Tabs"
    statement = "Switches between related panels with a tab list, built on Base UI Tabs."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_tabs")) {
    owns = [impl.glob("packages/react/src/components/Tabs.tsx")]
}
