import { bindDrag, createChange, css, definePrimitive, isRTL } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { clamp, stepFromKey } from "@ui-sdk/core/number"
import { createParts } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"
import { holdSelection } from "./hold-selection"

// A round slider, clockwise from the top. The CSS draws it from `--angle`, so the page writes no markup inside.

type Reason = "drag" | "keyboard" | "imperative"

type DialOptions = {
  value?: number
  defaultValue?: number
  onValueChange?: (value: number, details: ChangeDetails<Reason>) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  /** Follows the number in the value's text, like `°` or ` °C`. */
  unit?: string
  /** Writes the value's text, in place of the number and `unit`. */
  format?: (value: number) => string
}

type DialState = {
  value: number
  min: number
  max: number
  step: number
  disabled: boolean
  unit: string
  format: DialOptions["format"]
  dragging: boolean
}

type Range = Pick<DialState, "min" | "max" | "step">

type DialDefaults = { min: number; max: number; unit: string; wraps: boolean }

/** The nearest value on the dial's steps. A dial that wraps reads its top as `min`, never `max`. */
function snap(value: number, { min, max, step }: Range, wraps: boolean) {
  const span = max - min

  if (span <= 0) {
    return min
  }

  const from = wraps ? (((value - min) % span) + span) % span : clamp(value, min, max) - min
  const snapped = Math.round(from / step) * step
  // Drops the noise a step like 0.1 adds.
  const next = Number((min + snapped).toFixed(6))

  if (wraps) {
    return snapped >= span ? min : next
  }

  return Math.min(next, max)
}

const lastStep = ({ min, max, step }: Range, wraps: boolean) =>
  wraps && max > min ? min + (Math.ceil((max - min) / step) - 1) * step : max

/** How far round the value is, from 0 to 1. */
const turnOf = ({ value, min, max }: DialState) => (max > min ? (value - min) / (max - min) : 0)

const settings = (options: DialOptions, defaults: DialDefaults) => ({
  min: options.min ?? defaults.min,
  max: options.max ?? defaults.max,
  step: options.step !== undefined && options.step > 0 ? options.step : 1,
  disabled: options.disabled ?? false,
  unit: options.unit ?? defaults.unit,
  format: options.format
})

const textOf = ({ value, unit, format }: DialState) => format?.(value) ?? `${value}${unit}`

/** Defines a round slider: `ui-angle-slider` here, and `ui-circular-slider`. */
export function defineDial(name: string, defaults: DialDefaults): void {
  const dial = definePrimitive({
    name,
    options: {
      value: "number",
      defaultValue: "number",
      onValueChange: "callback",
      min: "number",
      max: "number",
      step: "number",
      disabled: "boolean",
      unit: "string",
      format: "value"
    },
    state: (options: DialOptions): DialState => {
      const state = { ...settings(options, defaults), value: 0, dragging: false }

      return { ...state, value: snap(options.defaultValue ?? state.min, state, defaults.wraps) }
    },
    sync: (options) => settings(options, defaults),
    api: (context) => {
      const change = createChange(context)
      const { store } = context
      let stop: (() => void) | undefined
      context.onDestroy(() => stop?.())

      // New limits or steps move the value to one they allow, without an event, as a native range does.
      context.onOptions((options) => {
        const value = snap(store.get().value, settings(options, defaults), defaults.wraps)

        if (value !== store.get().value) {
          store.set({ value })
        }
      })

      const set = (value: number, reason: Reason, event?: Event) =>
        change("value", snap(value, store.get(), defaults.wraps), { reason, event })

      const turnTo = (el: HTMLElement, point: { x: number; y: number }, event: PointerEvent) => {
        const { min, max, value, disabled, dragging } = store.get()

        if (disabled) {
          return
        }

        const box = el.getBoundingClientRect()
        const turn = Math.atan2(point.x - box.x - box.width / 2, box.y + box.height / 2 - point.y) / (2 * Math.PI)
        const next = min + (turn < 0 ? turn + 1 : turn) * (max - min)
        // An amount stops at its ends: a drag over the top doesn't jump from nothing to all of it.
        const jumped = !defaults.wraps && dragging && Math.abs(next - value) > (max - min) / 2
        const end = next > value ? min : max
        set(jumped ? end : next, "drag", event)
      }

      return {
        getValue: () => store.get().value,
        setValue: (value: number) => set(value, "imperative"),
        press(event: PointerEvent, el: HTMLElement) {
          // A second finger leaves the first one's drag alone.
          if (event.button !== 0 || store.get().disabled || store.get().dragging) {
            return
          }

          turnTo(el, { x: event.clientX, y: event.clientY }, event)
          store.set({ dragging: true })
          stop = bindDrag(el, event, {
            onMove: (point) => turnTo(el, point, event),
            onEnd: () => store.set({ dragging: false })
          })
        },
        keydown(event: KeyboardEvent, el: HTMLElement) {
          const state = store.get()

          if (state.disabled || event.ctrlKey || event.metaKey || event.altKey) {
            return
          }

          const move = stepFromKey(event, { dir: isRTL(el) ? "rtl" : "ltr" })

          if (!move) {
            return
          }

          event.preventDefault()

          if (move.bound) {
            set(move.bound === "min" ? state.min : lastStep(state, defaults.wraps), "keyboard", event)

            return
          }

          // Ten steps, up to a quarter turn.
          const large = clamp(Math.floor((state.max - state.min) / 4 / state.step), 1, 10)
          set(state.value + move.direction * state.step * (move.size === "large" ? large : 1), "keyboard", event)
        }
      }
    },
    slots: (slot) => ({
      root: slot({
        role: "slider",
        focus: "tab-stop",
        keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"],
        attrs: (state) => ({
          tabindex: state.disabled ? undefined : "0",
          "aria-valuemin": String(state.min),
          "aria-valuemax": String(lastStep(state, defaults.wraps)),
          "aria-valuenow": String(state.value),
          "aria-valuetext": textOf(state),
          "aria-disabled": state.disabled ? "true" : undefined,
          "data-disabled": state.disabled ? "" : undefined,
          "data-dragging": state.dragging ? "" : undefined,
          style: css({ "--angle": `${turnOf(state) * 360}deg` })
        }),
        on: {
          pointerdown: (event, { api, el }) => {
            if (el) {
              holdSelection(event)
              api.press(event, el)
            }
          },
          keydown: (event, { api, el }) => el && api.keydown(event, el)
        }
      }),
      /** Shows the value as text. Screen readers hear it from the slider. */
      value: slot({ bind: (el, { store }) => liveText(el, store, textOf) })
    }),
    agent: { actions: ["setValue"] }
  })

  createParts(dial, {
    root: {
      tag: `ui-${name}`,
      display: "block",
      state: { value: { get: (api) => api.getValue(), set: (api, value: number) => api.setValue(value) } },
      api: ["getValue", "setValue"]
    },
    value: { tag: `ui-${name}-value`, display: "block" }
  })
}

defineDial("angle-slider", { min: 0, max: 360, unit: "°", wraps: true })

export type { DialOptions }
