import ael
import ael.impl
import ael.ref

ael.Component("react_drawer") {
    parent = ref.component("react_components")
    title = "Drawer"
    statement = "A modal panel attached to a viewport edge that can also be dismissed by swiping toward that edge, built on Base UI Drawer."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_drawer")) {
    owns = [impl.glob("packages/react/src/components/Drawer.tsx")]
}
