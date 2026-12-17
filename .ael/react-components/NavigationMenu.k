import ael
import ael.impl
import ael.ref

ael.Component("react_navigation_menu") {
    parent = ref.component("react_components")
    title = "NavigationMenu"
    statement = "Site navigation made of links and triggers that open panels of more links, built on Base UI NavigationMenu."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_navigation_menu")) {
    owns = [impl.glob("packages/react/src/components/NavigationMenu.tsx")]
}
