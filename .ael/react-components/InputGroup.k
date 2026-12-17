import ael
import ael.impl
import ael.ref

ael.Component("react_input_group") {
    parent = ref.component("react_components")
    title = "InputGroup"
    statement = "A frame that adds prefix or suffix text, icons and buttons around an existing Input or Textarea."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
        ael.Use(ref.component("react_button")) { purpose = "Provides the action button part." }
    ]
}
impl.Bind(ref.component("react_input_group")) {
    owns = [impl.glob("packages/react/src/components/InputGroup.tsx")]
}
