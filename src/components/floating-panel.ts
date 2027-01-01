import { bindLayer, createChange, createResize, css, definePrimitive, isRTL } from "@ui-sdk/core"
import type { ChangeDetails, ResizeBox, ResizeDraft, ResizeHandle } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { holdSelection } from "./hold-selection"

// A window over the page, which stays usable. createResize moves and sizes it; it keeps its place while closed.

type Reason = "trigger-press" | "escape-key" | "close-press" | "imperative"

type FloatingPanelOptions = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, details: ChangeDetails<Reason>) => void
  /** Its first size: 320 by 240 by default. */
  width?: number
  height?: number
}

type Stage = "default" | "minimized" | "maximized"

type FloatingPanelState = {
  open: boolean
  stage: Stage
  /** Unknown until the first opening measures the viewport. */
  box: ResizeBox | null
  draft: ResizeDraft | null
}

const MARGIN = 8
const MIN = { width: 240, height: 160 }
const KEY = "panel"

const arrows = new Map<string, readonly [number, number]>([
  ["ArrowLeft", [-1, 0]],
  ["ArrowRight", [1, 0]],
  ["ArrowUp", [0, -1]],
  ["ArrowDown", [0, 1]]
])

const viewport = () => ({ width: document.documentElement.clientWidth, height: innerHeight })

/** The box at its size or smaller, wholly inside the viewport. */
function inside(box: ResizeBox): ResizeBox {
  const room = viewport()
  const width = Math.min(box.width, room.width - 2 * MARGIN)
  const height = Math.min(box.height, room.height - 2 * MARGIN)

  return {
    width,
    height,
    x: Math.max(MARGIN, Math.min(box.x, room.width - width - MARGIN)),
    y: Math.max(MARGIN, Math.min(box.y, room.height - height - MARGIN))
  }
}

const onControl = (event: Event) =>
  event.target instanceof Element && !!event.target.closest("a, button, input, select, textarea")

const floatingPanel = definePrimitive({
  name: "floating-panel",
  options: { open: "boolean", defaultOpen: "boolean", onOpenChange: "callback", width: "number", height: "number" },
  state: (options: FloatingPanelOptions): FloatingPanelState => ({
    open: options.defaultOpen ?? false,
    stage: "default",
    box: null,
    draft: null
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const barHeight = () => (context.element("bar")?.offsetHeight ?? 40) + 2

    // Only the bar has to fit while that's all that shows.
    const shown = ({ box, stage }: FloatingPanelState) =>
      box && stage === "minimized" ? { ...box, height: barHeight() } : box

    const keep = (box: ResizeBox, stage: Stage) =>
      stage === "minimized" ? { ...inside({ ...box, height: barHeight() }), height: box.height } : inside(box)

    const resize = createResize(context, {
      boxes: (state): Record<string, ResizeBox> => {
        const box = shown(state)

        return box ? { [KEY]: box } : {}
      },
      draft: "draft",
      set: ({ [KEY]: next }) => {
        const { box, stage } = store.get()

        if (!box) {
          return false
        }

        store.set({ box: stage === "minimized" ? { ...next, height: box.height } : next })

        return true
      },
      min: () => (store.get().stage === "minimized" ? { width: MIN.width, height: 0 } : MIN),
      bounds: () => {
        const { height, width } = viewport()

        return { left: MARGIN, top: MARGIN, right: width - MARGIN, bottom: height - MARGIN }
      },
      disabled: () => store.get().stage === "maximized",
      label: () => context.element("title")?.textContent.trim()
    })

    const setOpen = (open: boolean, reason: Reason = "imperative", event?: Event) =>
      change("open", open, { reason, event })

    const toggleStage = (stage: Stage) => {
      const { box, stage: now } = store.get()
      const next = now === stage ? "default" : stage
      store.set({ stage: next, box: box && keep(box, next) })
    }

    return {
      resize,
      setOpen,
      isOpen: () => store.get().open,
      open: () => setOpen(true),
      close: () => setOpen(false),
      toggleMinimized: () => toggleStage("minimized"),
      toggleMaximized: () => toggleStage("maximized"),
      /** Puts it inside the viewport: where it was, or first in the bottom corner, to cover as little as it can. */
      place(el: HTMLElement) {
        const { box, stage } = store.get()
        const { height = 240, width = 320 } = context.options()
        const room = viewport()
        const x = isRTL(el) ? 24 : room.width - width - 24
        store.set({ box: keep(box ?? { x, y: room.height - height - 24, width, height }, stage) })
      }
    }
  },
  slots: (slot) => ({
    root: slot({}),
    trigger: slot({
      attrs: (state) => ({ type: "button", "aria-haspopup": "dialog", "aria-expanded": String(state.open) }),
      press: ({ api }, event) => api.setOpen(true, "trigger-press", event)
    }),
    content: slot({
      role: "dialog",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
      present: (state) => state.open,
      attrs: (state, { api, id }) => {
        const box = state.box && state.stage !== "maximized" ? api.resize.box(state, KEY) : undefined

        return {
          popover: "manual",
          tabindex: "0",
          "aria-labelledby": `${id}-title`,
          "aria-describedby": `${id}-description`,
          "data-stage": state.stage,
          "data-dragging": state.draft ? "" : undefined,
          style:
            box && css({ left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` })
        }
      },
      on: {
        // The arrows belong to the control that has the focus, unless it's the panel itself.
        keydown: (event, { api, el }) => {
          if (event.target !== el) {
            return
          }

          if (!event.altKey) {
            api.resize.keydown(event, KEY, "move")

            return
          }

          const by = event.shiftKey ? 10 : 1
          const step = arrows.get(event.key)

          if (!step || el.dataset.stage === "minimized") {
            return
          }

          event.preventDefault()
          api.resize.resizeBy(KEY, "se", step[0] * by, step[1] * by, { reason: "resize-key", event })
        }
      },
      bind: (el, { api }) => {
        const before = document.activeElement
        let release: (() => void) | undefined

        // On top for Escape only while it has the focus, so the page keeps its own.
        const entered = () => {
          release ??= bindLayer(el, {
            onDismiss: (reason, event) => {
              if (reason === "escape-key") {
                api.setOpen(false, reason, event)
              }
            }
          })
        }

        const left = ({ relatedTarget }: FocusEvent) => {
          if (relatedTarget instanceof Node && el.contains(relatedTarget)) {
            return
          }

          release?.()
          release = undefined
        }

        const fit = () => api.place(el)
        el.addEventListener("focusin", entered)
        el.addEventListener("focusout", left)
        addEventListener("resize", fit)
        fit()
        el.showPopover()
        el.focus({ preventScroll: true })

        return () => {
          const active = document.activeElement
          const held = active === document.body || el.contains(active)
          removeEventListener("resize", fit)
          el.removeEventListener("focusin", entered)
          el.removeEventListener("focusout", left)
          release?.()

          if (el.matches(":popover-open")) {
            el.hidePopover()
          }

          // Left alone when people have moved on to the page.
          if (held && before instanceof HTMLElement) {
            before.focus({ preventScroll: true })
          }
        }
      }
    }),
    bar: slot({
      on: {
        pointerdown: (event, { api, el }) => {
          if (el && !onControl(event)) {
            holdSelection(event)
            api.resize.pointerdown(event, KEY, "move", el)
          }
        },
        dblclick: (event, { api }) => {
          if (!onControl(event)) {
            api.toggleMaximized()
          }
        }
      }
    }),
    title: slot({ attrs: (_state, { id }) => ({ id: `${id}-title` }) }),
    description: slot({ attrs: (_state, { id }) => ({ id: `${id}-description` }) }),
    minimize: slot({
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.stage === "minimized") }),
      press: ({ api }) => api.toggleMinimized()
    }),
    maximize: slot({
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.stage === "maximized") }),
      press: ({ api }) => api.toggleMaximized()
    }),
    close: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.setOpen(false, "close-press", event)
    }),
    body: slot({ attrs: (state) => ({ hidden: state.stage === "minimized" ? "" : undefined }) }),
    edge: slot<{ side: ResizeHandle }>({
      props: { side: "string" },
      attrs: (state, { api, props }) => ({
        ...api.resize.handleAttrs(props.side),
        "aria-hidden": "true",
        hidden: state.stage === "default" ? undefined : ""
      }),
      on: {
        pointerdown: (event, { api, el, props }) => {
          if (el) {
            holdSelection(event)
            api.resize.pointerdown(event, KEY, props.side, el)
          }
        }
      }
    })
  }),
  agent: { actions: ["open", "close", "toggleMinimized", "toggleMaximized"] }
})

const button = { target: wrappedButton, display: "contents" } as const

createParts(floatingPanel, {
  root: {
    tag: "ui-floating-panel",
    display: "contents",
    state: { open: { get: (api) => api.isOpen(), set: (api, open: boolean) => void api.setOpen(open) } },
    api: ["isOpen", "setOpen", "open", "close", "toggleMinimized", "toggleMaximized"]
  },
  trigger: { tag: "ui-floating-panel-trigger", ...button },
  content: { tag: "ui-floating-panel-content", display: "block" },
  bar: { tag: "ui-floating-panel-bar", display: "block" },
  title: { tag: "ui-floating-panel-title", display: "block" },
  description: { tag: "ui-floating-panel-description", display: "block" },
  minimize: { tag: "ui-floating-panel-minimize", ...button },
  maximize: { tag: "ui-floating-panel-maximize", ...button },
  close: { tag: "ui-floating-panel-close", ...button },
  body: { tag: "ui-floating-panel-body", display: "block" },
  edge: { tag: "ui-floating-panel-edge", display: "block" }
})

export { type FloatingPanelOptions }
