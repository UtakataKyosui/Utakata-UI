import ael
import ael.impl
import ael.ref

ael.Component("react_avatar") {
    parent = ref.component("react_components")
    title = "Avatar"
    statement = "Shows a person or organization image with a text fallback, built on Base UI Avatar."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_avatar")) {
    owns = [impl.glob("packages/react/src/components/Avatar.tsx")]
}
