import { createSpans, css, definePrimitive, dispatch, pageLocale } from "@ui-sdk/core"
import type { ChangeDetails, Span, SpansDraft, SpansReason } from "@ui-sdk/core"
import { addDays, daysBetween, formatDate, formatDateRange, isISODate, startOfMonth } from "@ui-sdk/core/date"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { holdSelection } from "./hold-selection"

type TaskChange = { task: string; start: string; end: string }

type GanttOptions = {
  /** The first and last day shown, as ISO dates. The tasks' own by default. */
  from?: string
  to?: string
  /** The width of a day in pixels, 8 by default. */
  dayWidth?: number
  /** The page's language by default. */
  locale?: string
  /** Fires once per drop or key, before the new dates take. `preventDefault()` on the event puts the bar back. */
  onTaskChange?: (value: TaskChange, details: ChangeDetails<SpansReason>) => void
}

/** Counted in days from 1970, so no time zone can move one. `end` is the day after the last. */
type Task = Span & { name: string }

type GanttState = {
  tasks: Array<Task>
  drag: SpansDraft<Task> | null
  from: string | undefined
  to: string | undefined
  dayWidth: number
  locale: string | undefined
}

const EPOCH = "1970-01-01"

/** Every bar shares one track, so a drag up or down leaves it in its row. */
const TRACK = "days"

const dayOf = (date: string) => daysBetween(EPOCH, date)
const dateOf = (day: number) => addDays(EPOCH, day)

const read = ({ from, to, dayWidth = 8, locale }: GanttOptions) => ({
  from: isISODate(from) ? from : undefined,
  to: isISODate(to) ? to : undefined,
  dayWidth: Math.max(1, dayWidth),
  locale
})

const rangeOf = ({ from, to, tasks }: GanttState) => {
  const start = from === undefined ? Math.min(...tasks.map((task) => task.start)) : dayOf(from)
  const end = to === undefined ? Math.max(...tasks.map((task) => task.end)) : dayOf(to) + 1

  return Number.isFinite(start) && end > start ? { start, end } : { start: 0, end: 1 }
}

/** Each month from `start`, cut to fit: its first day shown and how many show. */
const monthsIn = ({ start, end }: { start: number; end: number }) => {
  const months: Array<{ day: number; days: number }> = []

  for (let day = start; day < end;) {
    // 31 days on from the first is always in the next month.
    const next = dayOf(startOfMonth(addDays(startOfMonth(dateOf(day)), 31)))
    months.push({ day, days: Math.min(next, end) - day })
    day = next
  }

  return months
}

const gantt = definePrimitive({
  name: "gantt",
  options: { from: "string", to: "string", dayWidth: "number", locale: "string", onTaskChange: "callback" },
  state: (options: GanttOptions): GanttState => ({ tasks: [], drag: null, ...read(options) }),
  sync: read,
  api: (context) => {
    const locale = () => context.store.get().locale ?? pageLocale()
    const range = () => rangeOf(context.store.get())

    const dates = ({ start, end }: Task) =>
      formatDateRange(dateOf(start), dateOf(end - 1), locale(), { day: "numeric", month: "short", year: "numeric" })

    const label = (task: Task) => `${task.name}, ${dates(task)}`

    const spans = createSpans<GanttState, Task>(context, {
      key: "tasks",
      draft: "drag",
      axis: "x",
      min: () => range().start,
      max: () => range().end,
      label,
      set: (tasks, { id, reason, event }) => {
        const task = tasks.find((other) => other.id === id)
        const now = context.store.get().tasks.find((other) => other.id === id)

        // A drag can end on the dates it started from.
        if (!task || (task.start === now?.start && task.end === now.end)) {
          return false
        }

        const value = { task: id, start: dateOf(task.start), end: dateOf(task.end - 1) }

        if (dispatch(context, "onTaskChange", value, { reason, event })) {
          return false
        }

        context.store.set({ tasks })

        return true
      }
    })

    return {
      spans,
      range,
      label,
      dates,
      read(tasks: Array<Task>) {
        if (JSON.stringify(tasks) !== JSON.stringify(context.store.get().tasks)) {
          context.store.set({ tasks })
        }
      },
      reveal: (task: string) => context.element("bar", task)?.scrollIntoView({ block: "nearest", inline: "center" }),
      /** Gives a task new dates, both ISO, its last day included. Returns whether they took. */
      moveTask(task: string, start: string, end: string) {
        if (!isISODate(start) || !isISODate(end)) {
          throw new Error(`"${start}" and "${end}" must be dates like 2026-03-14`)
        }

        return spans.update(task, { start: dayOf(start), end: dayOf(end) + 1 })
      },
      months: () =>
        monthsIn(range()).map(({ day, days }) => ({
          days,
          text: formatDate(dateOf(day), locale(), { month: "short", year: "numeric" })
        })),
      length: (task: Task) =>
        new Intl.NumberFormat(locale(), { style: "unit", unit: "day", unitDisplay: "long" }).format(
          task.end - task.start
        )
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: (state, { api }) => {
        const { start, end } = api.range()

        return { style: css({ "--gantt-days": String(end - start), "--gantt-day": `${state.dayWidth}px` }) }
      }
    }),
    task: slot<{ value: string; status?: string }>({
      props: { value: "string", status: "string" },
      attrs: (_state, { props }) => ({ "data-status": props.status })
    }),
    name: slot<{ value: string }>({
      props: { value: { kind: "string", from: "task", required: true } },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.reveal(key)
    }),
    bar: slot<{ value: string }>({
      props: { value: { kind: "string", from: "task", required: true } },
      attrs: (state, { api, key }) => {
        const task = api.spans.spans(state).find((other) => other.id === key)

        if (!task) {
          return { type: "button" }
        }

        return {
          type: "button",
          title: api.dates(task),
          "aria-label": api.label(task),
          "aria-description": "Left and Right move the task by a day. With Shift, they move its end.",
          ...api.spans.spanAttrs(state, key),
          style: css({
            "--gantt-at": String(task.start - api.range().start),
            "--gantt-length": String(task.end - task.start)
          })
        }
      },
      on: {
        pointerdown: (event, { api, el, key }) => {
          // Safari doesn't focus a pressed button, and the arrow keys need it to.
          el?.focus({ preventScroll: true })
          holdSelection(event)
          api.spans.spanPointerdown(event, key)
        },
        // The other keys of a span delete it or change its track, which a task has no use for.
        keydown: (event, { api, key }) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            api.spans.keydown(event, key)
          }
        }
      },
      bind: (el, { api, key }) => api.spans.bindSpan(el, key)
    }),
    marker: slot<{ day: string }>({
      props: { day: "string" },
      attrs: (_state, { api, props }) => ({
        style: css({ "--gantt-at": isISODate(props.day) ? String(dayOf(props.day) - api.range().start) : "0" })
      })
    })
  }),
  agent: { actions: ["moveTask"] }
})

const nameOf = (task: Element) => (task.querySelector('[data-slot="gantt-bar-text"]') ?? task).textContent.trim()

/** Only when it's new, as the gantt hears every write. */
const write = (el: Element | null, text: string) => {
  if (el && el.textContent !== text) {
    el.textContent = text
  }
}

const part = (tag: string, slot: string, text = "") => {
  const el = document.createElement(tag)
  el.dataset.slot = slot
  el.textContent = text

  return el
}

/** The name on the left and the bar on the timeline, from the task's own text. */
const drawTask = (el: HTMLElement) => {
  if (el.querySelector("ui-gantt-bar")) {
    return
  }

  const text = el.textContent.trim()
  const name = document.createElement("ui-gantt-name")
  const nameButton = document.createElement("button")
  const status = part("span", "gantt-status")
  status.dataset.srOnly = ""
  nameButton.append(part("span", "gantt-name-text", text), status, part("span", "gantt-length"))
  name.append(nameButton)

  const bar = document.createElement("ui-gantt-bar")
  const barButton = document.createElement("button")

  const [start, end] = (["start", "end"] as const).map((side) => {
    const edge = part("span", "gantt-edge")
    edge.dataset.spanEdge = side

    return edge
  })

  barButton.append(start, part("span", "gantt-bar-text", text), end)
  bar.append(barButton)
  el.replaceChildren(name, bar)
}

createParts(gantt, {
  root: {
    tag: "ui-gantt",
    display: "block",
    api: ["moveTask"],
    render(el, { api, subscribe, get }) {
      // A copy of a gantt comes with its months.
      const months = el.querySelector<HTMLElement>('[data-slot="gantt-months"]') ?? part("div", "gantt-months")
      el.prepend(months)
      const taskEls = () => [...el.querySelectorAll<HTMLElement>("ui-gantt-task")]

      const readTasks = () =>
        api.read(
          taskEls().flatMap((task) => {
            const [id, start, end] = [task.getAttribute("value"), task.getAttribute("start"), task.getAttribute("end")]

            if (id === null || id === "" || !isISODate(start) || !isISODate(end) || end < start) {
              return []
            }

            return [{ id, track: TRACK, name: nameOf(task), start: dayOf(start), end: dayOf(end) + 1 }]
          })
        )

      let drawn = ""

      const draw = () => {
        const shown = api.months()

        if (JSON.stringify(shown) !== drawn) {
          drawn = JSON.stringify(shown)
          months.replaceChildren(
            ...shown.map(({ days, text }) => {
              const month = part("span", "gantt-month", text)
              month.style.setProperty("--gantt-length", String(days))

              return month
            })
          )
        }

        const state = get()

        for (const task of taskEls()) {
          const id = task.getAttribute("value")
          const dates = state.tasks.find((other) => other.id === id)
          const now = api.spans.spans(state).find((other) => other.id === id)
          const status = task.getAttribute("status") ?? ""
          write(task.querySelector('[data-slot="gantt-status"]'), status === "" ? "" : `, ${status}, `)

          if (!dates || !now) {
            continue
          }

          write(task.querySelector('[data-slot="gantt-length"]'), api.length(now))

          // The attributes follow a change that took, so they always say where the task is.
          if (task.getAttribute("start") !== dateOf(dates.start)) {
            task.setAttribute("start", dateOf(dates.start))
          }

          if (task.getAttribute("end") !== dateOf(dates.end - 1)) {
            task.setAttribute("end", dateOf(dates.end - 1))
          }
        }
      }

      readTasks()
      draw()
      const releaseTrack = api.spans.bindTrack(months, TRACK)

      const observer = new MutationObserver(() => {
        // A page that writes a task's name writes over what was drawn in it.
        taskEls().forEach((task) => {
          drawTask(task)
        })
        readTasks()
        draw()
      })

      observer.observe(el, { childList: true, subtree: true, attributeFilter: ["value", "start", "end", "status"] })
      const unsubscribe = subscribe(draw)

      return () => {
        releaseTrack()
        observer.disconnect()
        unsubscribe()
        months.remove()
      }
    }
  },
  task: { tag: "ui-gantt-task", display: "block", render: drawTask },
  name: { tag: "ui-gantt-name", target: wrappedButton, display: "block" },
  bar: { tag: "ui-gantt-bar", target: wrappedButton, display: "block" },
  marker: { tag: "ui-gantt-marker", display: "block" }
})

export { type GanttOptions }
