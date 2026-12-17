import ael
import ael.impl
import ael.ref

ael.Component("react_popover") {
    parent = ref.component("react_components")
    title = "Popover"
    statement = "A non-modal popup anchored to a trigger for small interactive content, built on Base UI Popover."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_popover")) {
    owns = [impl.glob("packages/react/src/components/Popover.tsx")]
}
