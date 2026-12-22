import ael
import ael.impl
import ael.ref

ael.Component("react_icon_button") {
    parent = ref.component("react_components")
    title = "IconButton"
    statement = "An icon-only action whose accessible name is a required `label` string, built on the same Base UI button as Button."
    preserves = [ref.invariant("control_target_floor")]
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_icon_button")) {
    owns = [impl.glob("packages/react/src/components/IconButton.tsx")]
}
