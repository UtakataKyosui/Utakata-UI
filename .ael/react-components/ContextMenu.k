import ael
import ael.impl
import ael.ref

ael.Component("react_context_menu") {
    parent = ref.component("react_components")
    title = "ContextMenu"
    statement = "A menu of actions opened by right click, long press, or the ContextMenu key and Shift+F10, built on Base UI ContextMenu and sharing DropdownMenu parts."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_dropdown_menu")) { purpose = "Reuses menu parts and their styles." }
    ]
}
impl.Bind(ref.component("react_context_menu")) {
    owns = [impl.glob("packages/react/src/components/ContextMenu.tsx")]
}
