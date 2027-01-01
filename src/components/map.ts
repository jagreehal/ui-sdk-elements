import { bindLayer, createChange, createViewport, css, definePrimitive, elements, idPart } from "@ui-sdk/core"
import type { ChangeDetails, Viewport } from "@ui-sdk/core"
import { clamp } from "@ui-sdk/core/number"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { holdSelection } from "./hold-selection"

// One SVG in units of its own, without tiles, longitude or latitude.

type Reason = "item-press" | "close-press" | "escape-key" | "outside-press" | "imperative"

type MapOptions = {
  /** The drawing's size, in the units the markers use. */
  width?: number
  height?: number
  /** The place whose popup is open. */
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null, details: ChangeDetails<Reason>) => void
}

type MapState = {
  width: number
  height: number
  value: string | null
  /** The drawing's offset in pixels, and its scale: at 1 it fills the box. */
  view: Viewport
  /** The box in pixels, 0 until it's measured. */
  box: { width: number; height: number }
}

type Point = { x?: number; y?: number }

const MAX_ZOOM = 6
const STEP = 1.5

/** Where a point of the drawing is in the box, in percent. */
const placeOf = ({ width, height, view, box }: MapState, { x = 0, y = 0 }: Point) => ({
  x: ((x / width) * view.zoom + (box.width ? view.x / box.width : 0)) * 100,
  y: ((y / height) * view.zoom + (box.height ? view.y / box.height : 0)) * 100
})

const inView = (state: MapState, point: Point) => {
  const { x, y } = placeOf(state, point)

  return x >= 0 && x <= 100 && y >= 0 && y <= 100
}

const map = definePrimitive({
  name: "map",
  options: {
    width: "number",
    height: "number",
    value: "string",
    defaultValue: "string",
    onValueChange: "callback"
  },
  state: (options: MapOptions): MapState => ({
    width: options.width ?? 800,
    height: options.height ?? 600,
    value: options.defaultValue ?? null,
    view: { x: 0, y: 0, zoom: 1 },
    box: { width: 0, height: 0 }
  }),
  sync: ({ width = 800, height = 600 }) => ({ width, height }),
  api: (context) => {
    const change = createChange(context)

    // The view never leaves the drawing.
    const look = ({ x, y, zoom }: Viewport, box = context.store.get().box) =>
      context.store.set({
        box,
        view: { zoom, x: clamp(x, box.width * (1 - zoom), 0), y: clamp(y, box.height * (1 - zoom), 0) }
      })

    const viewport = createViewport<MapState>(context, {
      key: "view",
      surface: () => context.element("surface"),
      minZoom: () => 1,
      maxZoom: () => MAX_ZOOM,
      set: (view) => {
        look(view)

        return true
      }
    })

    const setValue = (value: string | null, reason: Reason = "imperative", event?: Event) =>
      change("value", value, { reason, event })

    return {
      viewport,
      getValue: () => context.store.get().value,
      setValue: (value: string | null) => setValue(value),
      toggle: (value: string, event?: Event) =>
        setValue(context.store.get().value === value ? null : value, "item-press", event),
      close(reason: Reason, event?: Event) {
        const { value } = context.store.get()

        if (value === null || !setValue(null, reason, event)) {
          return
        }

        const { activeElement, body } = document
        const elsewhere = activeElement !== body && context.element("root")?.contains(activeElement) !== true

        // A press on the map keeps its own focus, and so does the rest of the page.
        if (reason !== "outside-press" && !elsewhere) {
          context.element("marker", value)?.focus()
        }
      },
      zoom: (factor: number) => viewport.zoomBy(factor),
      /** Pans by parts of the box: `pan(0.2, 0)` looks a fifth to the right. */
      pan(partX: number, partY: number) {
        const { box } = context.store.get()
        viewport.panBy(-partX * box.width, -partY * box.height)
      },
      resize(width: number, height: number) {
        // Hidden, as in a closed tab, it has no size, and keeps its place for when it's back.
        if (!width || !height) {
          return
        }

        const { box, view } = context.store.get()
        const scale = box.width ? width / box.width : 1
        look({ x: view.x * scale, y: view.y * scale, zoom: view.zoom }, { width, height })
      },
      /** A popup's place on the map, which is its marker's. */
      pointOf: (value: string): Point => context.props<Point>("marker", value) ?? {},
      items: () => elements(context, "marker").map(({ el, key }) => ({ value: key, label: el.textContent.trim() }))
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ style: css({ "aspect-ratio": `${state.width} / ${state.height}` }) }) }),
    surface: slot({
      role: "region",
      attrs: ({ view }) => ({
        tabindex: "0",
        style: css({ "--map-x": `${view.x}px`, "--map-y": `${view.y}px`, "--map-zoom": String(view.zoom) })
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          holdSelection(event)
          api.viewport.pointerdown(event)
          // Dragging keeps the press from focusing it, and the keys need it to.
          el?.focus({ preventScroll: true })
        },
        keydown: (event, { api, el }) => {
          if (event.target !== el || api.viewport.keydown(event)) {
            return
          }

          const by = new Map<string, [partX: number, partY: number]>([
            ["ArrowUp", [0, -0.2]],
            ["ArrowDown", [0, 0.2]],
            ["ArrowLeft", [-0.2, 0]],
            ["ArrowRight", [0.2, 0]]
          ]).get(event.key)

          if (!by || event.altKey || event.ctrlKey || event.metaKey) {
            return
          }

          event.preventDefault()
          api.pan(...by)
        }
      },
      bind: (el, { api }) => {
        const observer = new ResizeObserver(() => api.resize(el.clientWidth, el.clientHeight))
        observer.observe(el)

        // A plain wheel still scrolls the page; a trackpad's pinch comes with Ctrl. The listener can't be passive.
        const zoom = (event: WheelEvent) => {
          if (event.ctrlKey) {
            api.viewport.wheel(event)
          }
        }

        el.addEventListener("wheel", zoom, { passive: false })

        return () => {
          observer.disconnect()
          el.removeEventListener("wheel", zoom)
        }
      }
    }),
    marker: slot<{ value: string } & Point>({
      props: { value: "string", x: "number", y: "number" },
      attrs: (state, { id, key, props }) => {
        const { x, y } = placeOf(state, props)
        const open = state.value === key

        return {
          id: `${id}-marker-${idPart(key)}`,
          type: "button",
          // Out of view, it leaves the Tab order too.
          hidden: inView(state, props) ? undefined : "",
          "aria-expanded": String(open),
          "aria-controls": open ? `${id}-popup-${idPart(key)}` : undefined,
          style: css({ left: `${x}%`, top: `${y}%` })
        }
      },
      press: ({ api, key }, event) => api.toggle(key, event)
    }),
    popup: slot<{ value: string }>({
      props: { value: "string" },
      role: "group",
      present: (state, { api, key }) => state.value === key && inView(state, api.pointOf(key)),
      attrs: (state, { api, id, key }) => {
        const { x, y } = placeOf(state, api.pointOf(key))

        return {
          id: `${id}-popup-${idPart(key)}`,
          "aria-labelledby": `${id}-marker-${idPart(key)}`,
          "data-side": y < 50 ? "bottom" : "top",
          style: css({ "--map-popup-x": String(x), "--map-popup-y": String(y) })
        }
      },
      // A layer, so a menu opened from inside takes Escape first.
      bind: (el, { api }) =>
        bindLayer(el, {
          onDismiss: (reason, event) => {
            if (reason === "escape-key") {
              api.close(reason, event)
            }

            const target = event.target

            if (
              reason === "outside-press" &&
              target instanceof Element &&
              target.closest('[data-slot="map-surface"]')
            ) {
              api.close(reason, event)
            }
          }
        })
    }),
    close: slot({ attrs: () => ({ type: "button" }), press: ({ api }, event) => api.close("close-press", event) }),
    // `aria-disabled`, as `disabled` would drop the focus of whoever pressed it.
    "zoom-in": slot({
      attrs: ({ view }) => ({ type: "button", "aria-disabled": view.zoom >= MAX_ZOOM ? "true" : undefined }),
      press: ({ api }) => api.zoom(STEP)
    }),
    "zoom-out": slot({
      attrs: ({ view }) => ({ type: "button", "aria-disabled": view.zoom <= 1 ? "true" : undefined }),
      press: ({ api }) => api.zoom(1 / STEP)
    })
  }),
  agent: { actions: ["setValue", "zoom", "pan"], items: (api) => api.items() }
})

createParts(map, {
  root: {
    tag: "ui-map",
    display: "block",
    state: { value: { get: (api) => api.getValue(), set: (api, value: string | null) => api.setValue(value) } },
    api: ["getValue", "setValue", "zoom", "pan"]
  },
  surface: { tag: "ui-map-surface", display: "block" },
  marker: { tag: "ui-map-marker", target: wrappedButton, display: "contents" },
  popup: { tag: "ui-map-popup", display: "block" },
  close: { tag: "ui-map-close", target: wrappedButton, display: "contents" },
  "zoom-in": { tag: "ui-map-zoom-in", target: wrappedButton, display: "contents" },
  "zoom-out": { tag: "ui-map-zoom-out", target: wrappedButton, display: "contents" }
})

export { type MapOptions }
