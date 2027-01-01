import { createChange, createRovingFocus, definePrimitive, pageLocale, selects } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { addDays, daysBetween, formatDate, isISODate, todayDate, weekday } from "@ui-sdk/core/date"
import { createParts, wrappedButton } from "@ui-sdk/web"

type Reason = "item-press" | "imperative"

type MiniCalendarOptions = {
  /** The chosen day, an ISO date like `2026-03-14`. */
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null, details: ChangeDetails<Reason>) => void
  /** Marked in the strip, which starts here while no day is chosen. Today by default. */
  today?: string
  /** How many days show, 5 by default. */
  days?: number
  /** The page's language by default. */
  locale?: string
}

type MiniCalendarState = {
  value: string | null
  today: string
  days: number
  locale: string | undefined
  /** The first day shown. */
  start: string
  /** The day the keys last reached. */
  focused: string | null
}

const dateOr = <Fallback>(day: string | null | undefined, fallback: Fallback) => (isISODate(day) ? day : fallback)

const read = (options: MiniCalendarOptions) => ({
  today: dateOr(options.today, todayDate()),
  days: Math.max(1, Math.floor(options.days ?? 5)),
  locale: options.locale
})

/** The first day of the page that shows `day`, counting whole pages from `start`. */
const pageOf = (day: string, { start, days }: Pick<MiniCalendarState, "start" | "days">) =>
  addDays(start, Math.floor(daysBetween(start, day) / days) * days)

const miniCalendar = definePrimitive({
  name: "mini-calendar",
  options: {
    value: "string",
    defaultValue: "string",
    onValueChange: "callback",
    today: "string",
    days: "number",
    locale: "string"
  },
  state: (options: MiniCalendarOptions): MiniCalendarState => {
    const shared = read(options)
    const value = dateOr(options.defaultValue, null)

    return { ...shared, value, start: value ?? shared.today, focused: null }
  },
  sync: read,
  api: (context) => {
    const change = createChange(context)

    const show = (day: string) => {
      const start = pageOf(day, context.store.get())

      if (start !== context.store.get().start) {
        context.store.set({ start })
      }
    }

    const roving = createRovingFocus(context, {
      slot: "day",
      key: "focused",
      preferred: ({ key }) => {
        const { value, today, start } = context.store.get()

        return key === (value !== null && pageOf(value, context.store.get()) === start ? value : today)
      },
      move: (event, { from, rtl }) => {
        if (event.ctrlKey || event.metaKey) {
          return undefined
        }

        const { start, days } = context.store.get()

        switch (event.key) {
          case "Home":
            return start
          case "End":
            return addDays(start, days - 1)
          case "PageUp":
            return addDays(from.key, -days)
          case "PageDown":
            return addDays(from.key, days)
          case "ArrowLeft":
            return addDays(from.key, rtl ? 1 : -1)
          case "ArrowRight":
            return addDays(from.key, rtl ? -1 : 1)
          default:
            return undefined
        }
      },
      // A day on another page renders first, then takes the focus.
      reveal: show
    })

    return {
      roving,
      getValue: () => context.store.get().value,
      pick: (day: string, event?: Event) => change("value", day, { reason: "item-press", event }),
      /** Chooses an ISO date and shows it, or clears the choice with `null`. */
      setValue(day: string | null) {
        if (day !== null && !isISODate(day)) {
          throw new Error("A mini calendar's value is a date like 2026-03-14")
        }

        change("value", day, { reason: "imperative" })

        if (day !== null && context.store.get().value === day) {
          show(day)
        }
      },
      /** Turns pages: 1 forward, -1 back. */
      page(pages: number) {
        const { start, days } = context.store.get()
        context.store.set({ start: addDays(start, pages * days) })
      },
      shown() {
        const { start, days } = context.store.get()

        return Array.from({ length: days }, (_, index) => addDays(start, index))
      },
      text: (day: string, options: Intl.DateTimeFormatOptions) =>
        formatDate(day, context.store.get().locale ?? pageLocale(), options)
    }
  },
  slots: (slot) => ({
    root: slot({ role: "group" }),
    previous: slot({ attrs: () => ({ type: "button" }), press: ({ api }) => api.page(-1) }),
    next: slot({ attrs: () => ({ type: "button" }), press: ({ api }) => api.page(1) }),
    days: slot({}),
    day: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => {
        const day = part.props.value

        return {
          type: "button",
          tabindex: part.api.roving.tabIndex(state, part),
          "aria-label": part.api.text(day, { dateStyle: "full" }),
          "aria-pressed": String(day === state.value),
          "aria-current": day === state.today ? "date" : undefined,
          "data-weekend": [0, 6].includes(weekday(day)) ? "" : undefined
        }
      },
      press: ({ api, props }, event) => api.pick(props.value, event),
      on: { keydown: (event, { api, el }) => el && api.roving.keydown(event, el) },
      bind: (el, part) => part.api.roving.bind(el, part)
    })
  }),
  agent: {
    actions: ["setValue", "page"],
    items: (api) => api.shown().map((day) => ({ value: day, label: api.text(day, { dateStyle: "full" }) }))
  }
})

const textSpan = (text: string) => {
  const span = document.createElement("span")
  span.textContent = text

  return span
}

createParts(miniCalendar, {
  root: {
    tag: "ui-mini-calendar",
    display: "block",
    state: {
      value: {
        get: (api) => api.getValue(),
        // An empty attribute clears the day, like a date input's.
        set: (api, value: string | null) => api.setValue(value === "" ? null : value)
      }
    },
    api: ["getValue", "setValue", "page"],
    render(el, instance) {
      let drawn = ""

      const draw = () => {
        const strip = el.querySelector("ui-mini-calendar-days")
        const days = instance.api.shown()
        const names = days.map((day) => instance.api.text(day, { weekday: "short" }))
        const key = [...days, ...names].join()

        if (!strip || key === drawn) {
          return
        }

        drawn = key
        strip.replaceChildren(
          ...days.map((day, index) => {
            const part = document.createElement("ui-mini-calendar-day")
            part.setAttribute("value", day)
            const button = document.createElement("button")
            button.append(textSpan(names[index]), textSpan(instance.api.text(day, { day: "numeric" })))
            part.append(button)

            return part
          })
        )
      }

      draw()

      return instance.subscribe(draw)
    }
  },
  previous: { tag: "ui-mini-calendar-previous", target: wrappedButton, display: "contents" },
  next: { tag: "ui-mini-calendar-next", target: wrappedButton, display: "contents" },
  days: { tag: "ui-mini-calendar-days", display: "block" },
  day: { tag: "ui-mini-calendar-day", target: wrappedButton, display: "contents" }
})

export { type MiniCalendarOptions }
