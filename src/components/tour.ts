import { bindLayer, createChange, definePrimitive, idPart, isRTL, position } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

// A walk through the page, one step at a time. It dims the page but blocks nothing, so people can try what it shows.

type Reason =
  | "trigger-press"
  | "next-press"
  | "back-press"
  | "keyboard"
  | "finish"
  | "escape-key"
  | "close-press"
  | "imperative"

type TourOptions = {
  /** The `value` of the step that shows. `null` while the tour isn't on. */
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null, details: ChangeDetails<Reason>) => void
}

type TourState = { value: string | null }

type StepProps = {
  value: string
  /** A selector for the element it's about. Without one, the step shows in the middle. */
  target?: string
  /** Stays until the page moves the tour on, once people have done what the step asks. */
  waits?: boolean
}

type LabelProps = { step: string }

const labelProps = { step: { kind: "string", from: "step.value" } } as const

const EDGE = 4

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"))

function bringIntoView(target: Element) {
  const { bottom, top } = target.getBoundingClientRect()
  let from = 80
  let to = innerHeight - 80

  for (let box = target.parentElement; box; box = box.parentElement) {
    if (box.scrollHeight > box.clientHeight && getComputedStyle(box).overflowY !== "visible" && box !== document.body) {
      const around = box.getBoundingClientRect()
      from = Math.max(from, around.top)
      to = Math.min(to, around.bottom)
    }
  }

  if (top >= from && bottom <= to) {
    return
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  target.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" })
}

/** Keeps the spotlight around the target. Returns a cleanup. */
function outline(spotlight: HTMLElement, target: Element) {
  let frame = 0

  // Every frame, as the step beside it does: no event says that the page above the target grew.
  const follow = () => {
    frame = requestAnimationFrame(follow)
    const { height, left, top, width } = target.getBoundingClientRect()
    Object.assign(spotlight.style, {
      left: `${left - EDGE}px`,
      top: `${top - EDGE}px`,
      width: `${width + 2 * EDGE}px`,
      height: `${height + 2 * EDGE}px`
    })
  }

  follow()

  return () => {
    cancelAnimationFrame(frame)
  }
}

const tour = definePrimitive({
  name: "tour",
  options: { value: "string", defaultValue: "string", onValueChange: "callback" },
  state: (options: TourOptions): TourState => ({ value: options.defaultValue ?? null }),
  api: (context) => {
    const change = createChange(context)
    let before: Element | null = null
    // Steps that don't show aren't bound, so their order comes from the page.
    const steps = () => [...(context.element("root")?.querySelectorAll<HTMLElement>("[data-slot='tour-step']") ?? [])]
    const values = () => steps().map((step) => step.getAttribute("value") ?? "")
    const set = (value: string | null, reason: Reason, event?: Event) => change("value", value, { reason, event })

    return {
      current: () => context.store.get().value,
      setValue: (value: string | null) => set(value, "imperative"),
      start: (reason: Reason = "imperative", event?: Event) => set(values()[0] ?? null, reason, event),
      end: (reason: Reason = "imperative", event?: Event) => set(null, reason, event),
      next(reason: Reason = "imperative", event?: Event) {
        const { value } = context.store.get()

        if (value === null || context.props<StepProps>("step", value)?.waits === true) {
          return
        }

        const at = values().indexOf(value) + 1

        if (at < values().length) {
          set(values()[at] ?? null, reason, event)
        } else {
          set(null, "finish", event)
        }
      },
      back(reason: Reason = "imperative", event?: Event) {
        const { value } = context.store.get()
        const at = value === null ? 0 : values().indexOf(value)

        if (at > 0) {
          set(values()[at - 1] ?? null, reason, event)
        }
      },
      steps: () =>
        steps().map((step) => ({
          value: step.getAttribute("value") ?? "",
          label: step.querySelector("[data-slot='tour-title']")?.textContent.trim() ?? ""
        })),
      /** Outlines the step's element, then puts the step beside it. Returns a cleanup. */
      show(el: HTMLElement, target: Element | null, dismiss: (event: Event) => void) {
        before ??= document.activeElement
        const spotlight = context.element("spotlight")

        // Shown again for each step, as the last one shown is on top.
        if (spotlight?.matches(":popover-open") === true) {
          spotlight.hidePopover()
        }

        spotlight?.removeAttribute("style")
        spotlight?.showPopover()

        const release = bindLayer(el, {
          topLayer: true,
          onDismiss: (reason, event) => {
            if (reason === "escape-key") {
              dismiss(event)
            }
          }
        })

        const place = target && position(target, el, { side: "bottom", align: "center", sideOffset: 14 })
        const unfollow = spotlight && target ? outline(spotlight, target) : undefined

        if (target) {
          bringIntoView(target)
        }

        el.focus({ preventScroll: true })

        return () => {
          const active = document.activeElement
          const held = active === document.body || el.contains(active)
          unfollow?.()
          place?.()
          release()

          if (context.store.get().value !== null) {
            return
          }

          if (spotlight?.matches(":popover-open") === true) {
            spotlight.hidePopover()
          }

          // Left alone when people have moved on to the page.
          if (held && before instanceof HTMLElement) {
            before.focus({ preventScroll: true })
          }

          before = null
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({}),
    trigger: slot({
      attrs: () => ({ type: "button", "aria-haspopup": "dialog" }),
      press: ({ api }, event) => api.start("trigger-press", event)
    }),
    spotlight: slot({ attrs: () => ({ popover: "manual", "aria-hidden": "true" }) }),
    step: slot<StepProps>({
      props: { value: "string", target: "string", waits: "boolean" },
      role: "dialog",
      keys: ["ArrowLeft", "ArrowRight"],
      present: (state, { key }) => state.value === key,
      attrs: (_state, { id, key }) => ({
        tabindex: "-1",
        "aria-labelledby": `${id}-${idPart(key)}-title`,
        "aria-describedby": `${id}-${idPart(key)}-description`
      }),
      on: {
        keydown: (event, { api, el }) => {
          const forward = event.key === "ArrowRight"

          if ((!forward && event.key !== "ArrowLeft") || event.altKey || event.ctrlKey || event.metaKey) {
            return
          }

          if (!el || isTyping(event.target)) {
            return
          }

          event.preventDefault()

          if (forward === isRTL(el)) {
            api.back("keyboard", event)
          } else {
            api.next("keyboard", event)
          }
        }
      },
      bind: (el, { api, props }) => {
        const target = props.target === undefined ? null : document.querySelector(props.target)
        el.toggleAttribute("data-centered", !target)

        return api.show(el, target, (event) => api.end("escape-key", event))
      }
    }),
    title: slot<LabelProps>({
      props: labelProps,
      attrs: (_state, { id, props }) => ({ id: `${id}-${idPart(props.step)}-title` })
    }),
    description: slot<LabelProps>({
      props: labelProps,
      attrs: (_state, { id, props }) => ({ id: `${id}-${idPart(props.step)}-description` })
    }),
    back: slot({ attrs: () => ({ type: "button" }), press: ({ api }, event) => api.back("back-press", event) }),
    next: slot({ attrs: () => ({ type: "button" }), press: ({ api }, event) => api.next("next-press", event) }),
    close: slot({ attrs: () => ({ type: "button" }), press: ({ api }, event) => api.end("close-press", event) })
  }),
  agent: { actions: ["setValue", "start", "next", "back", "end"], items: (api) => api.steps() }
})

const button = { target: wrappedButton, display: "contents" } as const

createParts(tour, {
  root: {
    tag: "ui-tour",
    display: "contents",
    state: { value: { get: (api) => api.current(), set: (api, value: string | null) => void api.setValue(value) } },
    api: ["current", "setValue", "start", "next", "back", "end"]
  },
  trigger: { tag: "ui-tour-trigger", ...button },
  spotlight: { tag: "ui-tour-spotlight" },
  step: { tag: "ui-tour-step", display: "block" },
  title: { tag: "ui-tour-title", display: "block" },
  description: { tag: "ui-tour-description", display: "block" },
  back: { tag: "ui-tour-back", ...button },
  next: { tag: "ui-tour-next", ...button },
  close: { tag: "ui-tour-close", ...button }
})

export { type TourOptions }
