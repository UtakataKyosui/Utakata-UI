import ael
import ael.impl
import ael.ref

ael.Component("react_command") {
    parent = ref.component("react_components")
    title = "Command"
    statement = "A searchable, always-visible list of commands built on Base UI Autocomplete (inline list) that is typically hosted in a Dialog as a command palette."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_command")) {
    owns = [impl.glob("packages/react/src/components/Command.tsx")]
}
