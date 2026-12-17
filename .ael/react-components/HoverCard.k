import ael
import ael.impl
import ael.ref

ael.Component("react_hover_card") {
    parent = ref.component("react_components")
    title = "HoverCard"
    statement = "A supplementary preview of a link target shown on pointer hover and keyboard focus, built on Base UI PreviewCard."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_hover_card")) {
    owns = [impl.glob("packages/react/src/components/HoverCard.tsx")]
}
