import ael
import ael.impl
import ael.ref

ael.Component("react_resizable") {
    parent = ref.component("react_components")
    title = "Resizable"
    statement = "Resizable panels separated by keyboard- and pointer-operable splitters (window splitter pattern). Implemented with React, Lism and CSS custom properties; Base UI has no equivalent."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_resizable")) {
    owns = [impl.glob("packages/react/src/components/Resizable.tsx"), impl.glob("packages/react/src/components/resizableLayout.ts")]
}
