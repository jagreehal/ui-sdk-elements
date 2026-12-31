import { defineDial } from "./angle-slider.ts"

// A dial for an amount: its ring fills from `min` to `max`, and it stops at both.

defineDial("circular-slider", { min: 0, max: 100, unit: "", wraps: false })

export type { DialOptions as CircularSliderOptions } from "./angle-slider.ts"
