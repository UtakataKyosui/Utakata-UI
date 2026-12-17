import ael
import ael.impl
import ael.ref

ael.Component("react_menubar") {
    parent = ref.component("react_components")
    title = "Menubar"
    statement = "A bar of menus (File, Edit, View) with arrow-key movement between menus, built on Base UI Menubar and Menu."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_dropdown_menu")) { purpose = "Reuses menu parts and their styles." }
    ]
}
impl.Bind(ref.component("react_menubar")) {
    owns = [impl.glob("packages/react/src/components/Menubar.tsx")]
}
