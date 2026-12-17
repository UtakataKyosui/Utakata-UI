import ael
import ael.impl
import ael.ref

ael.Component("react_calendar") {
    parent = ref.component("react_components")
    title = "Calendar"
    statement = "A named month calendar for choosing one day or a day range, with ISO date string values and Intl locale names; no date library is used."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_calendar")) {
    owns = [impl.glob("packages/react/src/components/Calendar.tsx")]
}
