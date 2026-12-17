import ael
import ael.impl
import ael.ref

ael.Component("react_alert") {
    parent = ref.component("react_components")
    title = "Alert"
    statement = "An in-page message with a title, description and optional decorative icon."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_alert")) {
    owns = [impl.glob("packages/react/src/components/Alert.tsx")]
}
