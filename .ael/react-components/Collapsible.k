import ael
import ael.impl
import ael.ref

ael.Component("react_collapsible") {
    parent = ref.component("react_components")
    title = "Collapsible"
    statement = "Shows and hides a single region with one trigger, built on Base UI Collapsible."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_collapsible")) {
    owns = [impl.glob("packages/react/src/components/Collapsible.tsx")]
}
