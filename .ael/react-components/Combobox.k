import ael
import ael.impl
import ael.ref

ael.Component("react_combobox") {
    parent = ref.component("react_components")
    title = "Combobox"
    statement = "A single-selection searchable combobox built on Base UI Combobox: a text input that filters a portalled listbox of options."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_combobox")) {
    owns = [impl.glob("packages/react/src/components/Combobox.tsx")]
}
