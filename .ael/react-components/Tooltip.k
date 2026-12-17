import ael
import ael.impl
import ael.ref

ael.Component("react_tooltip") {
    parent = ref.component("react_components")
    title = "Tooltip"
    statement = "A short supplementary text label shown on hover and keyboard focus, built on Base UI Tooltip."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_tooltip")) {
    owns = [impl.glob("packages/react/src/components/Tooltip.tsx")]
}
