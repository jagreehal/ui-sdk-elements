import { createChange, definePrimitive, dispatch } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

// A stopwatch, or a countdown with `countdown` in seconds. The time comes from clock readings, not from counting
// ticks, so a background tab that ticks late still shows the right time.

type TimerStatus = "idle" | "running" | "paused" | "finished"

type Reason = "press" | "timeout" | "imperative"

type TimerOptions = {
  countdown?: number
  onStatusChange?: (status: TimerStatus, details: ChangeDetails<Reason>) => void
}

type TimerState = {
  /** The length in ms, or null for a stopwatch. */
  length: number | null
  status: TimerStatus
  elapsed: number
}

const units = [
  { name: "days", one: "day", ms: 86_400_000 },
  { name: "hours", one: "hour", ms: 3_600_000 },
  { name: "minutes", one: "minute", ms: 60_000 },
  { name: "seconds", one: "second", ms: 1000 }
]

const lengthOf = ({ countdown }: TimerOptions) =>
  countdown === undefined || !Number.isFinite(countdown) ? null : Math.max(0, countdown * 1000)

/** The time split over the units named, largest first. The first takes the rest, so 90 minutes stay 90 without hours. */
function split({ length, elapsed }: TimerState, names: Array<string>) {
  const shown = units.filter((unit) => names.includes(unit.name))
  const smallest = shown.at(-1)?.ms ?? 1000

  // Rounded up on the way down, so 0 shows only at the end.
  let left =
    length === null
      ? Math.floor(elapsed / smallest) * smallest
      : Math.ceil(Math.max(0, length - elapsed) / smallest) * smallest

  return shown.map((unit) => {
    const count = Math.floor(left / unit.ms)
    left -= count * unit.ms

    return { ...unit, count }
  })
}

const timer = definePrimitive({
  name: "timer",
  options: { countdown: "number", onStatusChange: "callback" },
  state: (options: TimerOptions): TimerState => ({ length: lengthOf(options), status: "idle", elapsed: 0 }),
  sync: (options) => ({ length: lengthOf(options) }),
  api: (context) => {
    const change = createChange(context)
    const { store } = context
    let ticking: ReturnType<typeof setInterval> | undefined
    let startedAt = 0
    let banked = 0

    const rest = () => clearInterval(ticking)
    const elapsed = () => banked + Math.max(0, Date.now() - startedAt)
    context.onDestroy(rest)

    const tick = () => {
      const { length } = store.get()
      const now = elapsed()

      if (length === null || now < length) {
        store.set({ elapsed: now })

        return
      }

      rest()
      // Nobody can refuse the end of the time. It's set first, so a listener can start the next round.
      store.set({ elapsed: length, status: "finished" })
      dispatch(context, "onStatusChange", "finished", { reason: "timeout" })
    }

    const start = (reason: Reason = "imperative", event?: Event) => {
      const { status, elapsed: before } = store.get()

      if (status === "running" || !change("status", "running", { reason, event })) {
        return
      }

      banked = status === "paused" ? before : 0
      startedAt = Date.now()
      ticking = setInterval(tick, 100)
      tick()
    }

    const pause = (reason: Reason = "imperative", event?: Event) => {
      if (store.get().status !== "running") {
        return
      }

      // The round can end on this tick.
      tick()

      if (store.get().status !== "running" || !change("status", "paused", { reason, event })) {
        return
      }

      rest()
    }

    const reset = (reason: Reason = "imperative", event?: Event) => {
      if (store.get().status !== "idle" && !change("status", "idle", { reason, event })) {
        return
      }

      rest()
      store.set({ elapsed: 0 })
    }

    let { length } = store.get()
    context.onOptions((options) => {
      if (lengthOf(options) === length) {
        return
      }

      length = lengthOf(options)

      // A round that has ended doesn't linger over the next length.
      if (store.get().status === "finished") {
        reset()
      }
    })

    return {
      start: () => start(),
      pause: () => pause(),
      reset: () => reset(),
      toggle: (event?: Event) => (store.get().status === "running" ? pause("press", event) : start("press", event)),
      pressReset: (event?: Event) => reset("press", event)
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-status": state.status }) }),
    /** The digits, in the `units` named. `labels` names each unit under them. */
    display: slot<{ units?: Array<string>; labels?: boolean }>({
      props: { units: "list", labels: "boolean" },
      role: "timer",
      bind: (el, { store, props }) => {
        const lang = el.closest("[lang]:not([lang=''])")?.getAttribute("lang") ?? undefined
        let shown = ""

        const write = () => {
          const parts = split(store.get(), props.units ?? ["minutes", "seconds"])

          const text = parts.map(({ count, one }) =>
            new Intl.NumberFormat(lang, { style: "unit", unit: one, unitDisplay: "long" }).format(count)
          )

          if (text.join(" ") === shown) {
            return
          }

          shown = text.join(" ")
          el.setAttribute("aria-label", shown)
          el.replaceChildren(
            ...parts.map(({ count, name }) => {
              const unit = document.createElement("span")
              unit.dataset.slot = "timer-unit"
              const digits = document.createElement("span")
              digits.textContent = String(count).padStart(2, "0")
              unit.append(digits)

              if (props.labels === true) {
                const label = document.createElement("small")
                label.textContent = name
                unit.append(label)
              }

              return unit
            })
          )
        }

        write()

        return store.subscribe(write)
      }
    }),
    /** Starts the timer, and pauses it while it runs. One button, so focus stays on it. */
    toggle: slot({ press: ({ api }, event) => api.toggle(event) }),
    reset: slot({ press: ({ api }, event) => api.pressReset(event) })
  }),
  agent: { actions: ["start", "pause", "reset"] }
})

createParts(timer, {
  root: { tag: "ui-timer", display: "block", api: ["start", "pause", "reset"] },
  display: { tag: "ui-timer-display", display: "block" },
  toggle: { tag: "ui-timer-toggle", display: "contents", target: wrappedButton },
  reset: { tag: "ui-timer-reset", display: "contents", target: wrappedButton }
})

export type { TimerOptions, TimerStatus }
