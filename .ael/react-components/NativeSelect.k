import ael
import ael.impl
import ael.ref

ael.Component("react_native_select") {
    parent = ref.component("react_components")
    title = "NativeSelect"
    statement = "A styled native single-value select that integrates with Field labelling."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_native_select")) {
    owns = [impl.glob("packages/react/src/components/NativeSelect.tsx")]
}
