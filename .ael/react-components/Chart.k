import ael
import ael.impl
import ael.ref

ael.Component("react_chart") {
    parent = ref.component("react_components")
    title = "Chart"
    statement = "A dependency-free accessible shell for charts: figure, caption, text description, series legend with shape markers and a data table alternative. Any renderer can be placed inside."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_metadata")) { purpose = "Keeps public prop types aligned with the manifest." }
    ]
}
impl.Bind(ref.component("react_chart")) {
    owns = [impl.glob("packages/react/src/components/Chart.tsx")]
}
