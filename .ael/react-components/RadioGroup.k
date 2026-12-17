import ael
import ael.impl
import ael.ref

ael.Component("react_radio_group") {
    parent = ref.component("react_components")
    title = "RadioGroup"
    statement = "A single-selection group of radio items built on Base UI RadioGroup and Radio."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_radio_group")) {
    owns = [impl.glob("packages/react/src/components/RadioGroup.tsx")]
}
