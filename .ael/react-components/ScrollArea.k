import ael
import ael.impl
import ael.ref

ael.Component("react_scroll_area") {
    parent = ref.component("react_components")
    title = "ScrollArea"
    statement = "A named region with native horizontal and vertical scrolling."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_scroll_area")) {
    owns = [impl.glob("packages/react/src/components/ScrollArea.tsx")]
}
