import ael
import ael.impl
import ael.ref

ael.Component("react_skeleton") {
    parent = ref.component("react_components")
    title = "Skeleton"
    statement = "A decorative placeholder that previews the shape of content while it loads."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_skeleton")) {
    owns = [impl.glob("packages/react/src/components/Skeleton.tsx")]
}
