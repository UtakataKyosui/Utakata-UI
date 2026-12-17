import ael
import ael.impl
import ael.ref

ael.Component("react_dropdown_menu") {
    parent = ref.component("react_components")
    title = "DropdownMenu"
    statement = "A menu of actions opened from a trigger button, built on Base UI Menu."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_dropdown_menu")) {
    owns = [impl.glob("packages/react/src/components/DropdownMenu.tsx")]
}
