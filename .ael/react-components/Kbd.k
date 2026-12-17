import ael
import ael.impl
import ael.ref

ael.Component("react_kbd") {
    parent = ref.component("react_components")
    title = "Kbd"
    statement = "Displays a keyboard key or a key combination using the native kbd element."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_kbd")) {
    owns = [impl.glob("packages/react/src/components/Kbd.tsx")]
}
