import ael
import ael.impl
import ael.ref

ael.Component("react_input_otp") {
    parent = ref.component("react_components")
    title = "InputOTP"
    statement = "A multi-character one-time code input split into slots, built on Base UI OTP Field."
    uses = [
        ael.Use(ref.component("react_components")) { purpose = "Uses shared implementation helpers." }
    ]
}
impl.Bind(ref.component("react_input_otp")) {
    owns = [impl.glob("packages/react/src/components/InputOTP.tsx")]
}
