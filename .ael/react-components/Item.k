import ael
import ael.impl
import ael.ref

ael.Component("react_item") {
    parent = ref.component("react_components")
    title = "Item"
    statement = "A row that composes an icon, body, supplementary meta and separate actions, optionally operable as one link or button."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_item")) {
    owns = [impl.glob("packages/react/src/components/Item.tsx")]
}
