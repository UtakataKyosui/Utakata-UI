import ael
import ael.impl
import ael.ref

ael.Component("react_progress") {
    parent = ref.component("react_components")
    title = "Progress"
    statement = "Shows determinate or indeterminate task progress, built on Base UI Progress."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_progress")) {
    owns = [impl.glob("packages/react/src/components/Progress.tsx")]
}
