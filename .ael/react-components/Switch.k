import ael
import ael.impl
import ael.ref

ael.Component("react_switch") {
    parent = ref.component("react_components")
    title = "Switch"
    statement = "An on/off switch for settings that take effect immediately, built on Base UI Switch."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_switch")) {
    owns = [impl.glob("packages/react/src/components/Switch.tsx")]
}
