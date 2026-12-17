import ael
import ael.impl
import ael.ref

ael.Component("react_date_picker") {
    parent = ref.component("react_components")
    title = "DatePicker"
    statement = "A labelled ISO date input with a single-day calendar in a popover and native form validation."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
        ael.Use(ref.component("react_button")) { purpose = "Renders the calendar trigger." }
        ael.Use(ref.component("react_calendar")) { purpose = "Presents the single-date selection grid." }
        ael.Use(ref.component("react_input")) { purpose = "Renders the editable date input." }
        ael.Use(ref.component("react_popover")) { purpose = "Hosts the calendar popup." }
    ]
}
impl.Bind(ref.component("react_date_picker")) {
    owns = [impl.glob("packages/react/src/components/DatePicker.tsx")]
}
