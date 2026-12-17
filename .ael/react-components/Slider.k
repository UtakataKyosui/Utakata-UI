import ael
import ael.impl
import ael.ref

ael.Component("react_slider") {
    parent = ref.component("react_components")
    title = "Slider"
    statement = "A single-thumb slider for choosing a number in a range, built on Base UI Slider."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_slider")) {
    owns = [impl.glob("packages/react/src/components/Slider.tsx")]
}
