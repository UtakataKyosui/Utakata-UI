import ael
import ael.impl
import ael.ref

ael.Component("react_carousel") {
    parent = ref.component("react_components")
    title = "Carousel"
    statement = "A horizontal, one-slide-at-a-time carousel with native scroll snapping, previous and next buttons, and a localized position indicator."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_button")) { purpose = "Renders the previous and next controls." }
    ]
}
impl.Bind(ref.component("react_carousel")) {
    owns = [impl.glob("packages/react/src/components/Carousel.tsx")]
}
