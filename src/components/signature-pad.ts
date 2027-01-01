import { createChange, definePrimitive } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { holdSelection } from "./hold-selection"

// A box people sign in with a mouse, a pen or a finger. The value is one SVG path per stroke.
// Nothing can be drawn from the keyboard, so offer a typed name beside it.

type Reason = "drag" | "undo" | "clear-press" | "imperative"

type SignaturePadOptions = {
  value?: Array<string>
  defaultValue?: Array<string>
  onValueChange?: (value: Array<string>, details: ChangeDetails<Reason>) => void
  label?: string
}

type SignaturePadState = { value: Array<string>; label: string }

type Point = { x: number; y: number }

const WIDTH = 480
const HEIGHT = 180
const INK = 2.5

const round = (value: number) => Math.round(value * 10) / 10

/** A smooth path: each point bends the line, and the middles between them lie on it. */
function pathOf(points: Array<Point>) {
  const first = points.at(0)
  const rest = points.slice(1)

  if (!first) {
    return ""
  }

  const last = rest.at(-1)
  const start = `M${round(first.x)} ${round(first.y)}`

  // A tap has no length, and a round cap paints it as a dot.
  if (!last) {
    return `${start}h0.01`
  }

  const arcs = rest.slice(0, -1).map((point, index) => {
    const next = rest[index + 1] ?? point

    return `Q${round(point.x)} ${round(point.y)} ${round((point.x + next.x) / 2)} ${round((point.y + next.y) / 2)}`
  })

  return `${start}${arcs.join("")}L${round(last.x)} ${round(last.y)}`
}

/** Stored strokes are anyone's text, so only what path data is made of. */
const safePath = (d: string) => d.replaceAll(/[^\w\s.,+-]/g, "")

const signatureSvg = (strokes: ReadonlyArray<string>): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" fill="none" stroke="#000" stroke-width="${INK}" stroke-linecap="round" stroke-linejoin="round">${strokes
    .map((d) => `<path d="${safePath(d)}"/>`)
    .join("")}</svg>`

function signaturePng(strokes: ReadonlyArray<string>) {
  const canvas = document.createElement("canvas")
  canvas.width = WIDTH * 2
  canvas.height = HEIGHT * 2
  const context = canvas.getContext("2d")

  if (!context) {
    return Promise.resolve(null)
  }

  context.scale(2, 2)
  context.lineWidth = INK
  context.lineCap = "round"
  context.lineJoin = "round"

  for (const stroke of strokes) {
    context.stroke(new Path2D(stroke))
  }

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png")
  })
}

const signaturePad = definePrimitive({
  name: "signature-pad",
  options: { value: "list", defaultValue: "list", onValueChange: "callback", label: "string" },
  state: (options: SignaturePadOptions): SignaturePadState => ({
    value: options.defaultValue ?? [],
    label: options.label ?? "Signature"
  }),
  sync: (options) => ({ label: options.label ?? "Signature" }),
  api: (context) => {
    const change = createChange(context)
    const { store } = context

    const set = (value: Array<string>, reason: Reason, event?: Event) => {
      const changed = change("value", value, { reason, event })

      // The buttons go away with the last stroke, so focus stays on the pad.
      if (event && reason !== "drag" && store.get().value.length === 0) {
        context.element("canvas")?.focus()
      }

      return changed
    }

    return {
      getValue: () => store.get().value,
      setValue: (value: Array<string>, reason: Reason = "imperative", event?: Event) => set(value, reason, event),
      undo: (event?: Event) => set(store.get().value.slice(0, -1), "undo", event),
      clear: (event?: Event) => set([], "clear-press", event),
      /** The signature as an SVG file's text, in black on nothing. */
      toSvg: () => signatureSvg(store.get().value),
      /** The signature as a PNG, 960 by 360, in black on nothing. */
      toPng: () => signaturePng(store.get().value)
    }
  },
  slots: (slot) => ({
    root: slot({}),
    canvas: slot({
      role: "img",
      attrs: (state) => ({
        tabindex: "-1",
        "aria-label": `${state.label}, ${state.value.length === 0 ? "empty" : "signed"}`
      }),
      bind: (el, { api, store }) => {
        const svgNs = "http://www.w3.org/2000/svg"
        const svg = document.createElementNS(svgNs, "svg")
        svg.setAttribute("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
        svg.setAttribute("stroke-width", String(INK))
        svg.setAttribute("aria-hidden", "true")

        const draw = (d: string) => {
          const path = document.createElementNS(svgNs, "path")
          path.setAttribute("d", d)
          svg.append(path)

          return path
        }

        // The stroke being drawn, and the pointer that draws it.
        let stroke: { pointer: number; points: Array<Point>; path: SVGPathElement; box: DOMRect } | null = null

        const show = () => {
          svg.replaceChildren()

          for (const d of store.get().value) {
            draw(d)
          }

          if (stroke) {
            svg.append(stroke.path)
          }
        }

        const at = (event: PointerEvent, box: DOMRect) => ({
          x: ((event.clientX - box.left) * WIDTH) / box.width,
          y: ((event.clientY - box.top) * WIDTH) / box.width
        })

        const down = (event: PointerEvent) => {
          // A second finger neither starts over nor ends the first one's stroke.
          if (event.button !== 0 || (stroke && stroke.pointer !== event.pointerId)) {
            return
          }

          // The same pointer pressing again means its lift never came.
          stroke?.path.remove()
          const box = svg.getBoundingClientRect()
          const points = [at(event, box)]
          stroke = { pointer: event.pointerId, points, path: draw(pathOf(points)), box }
          el.setPointerCapture(event.pointerId)
        }

        const move = (event: PointerEvent) => {
          if (stroke?.pointer !== event.pointerId) {
            return
          }

          stroke.points.push(at(event, stroke.box))
          stroke.path.setAttribute("d", pathOf(stroke.points))
        }

        const lift = (event: PointerEvent) => {
          if (stroke?.pointer !== event.pointerId) {
            return
          }

          const { path, points } = stroke
          stroke = null
          path.remove()

          if (event.type === "pointerup") {
            api.setValue([...api.getValue(), pathOf(points)], "drag", event)
          }
        }

        const listeners = new AbortController()
        const { signal } = listeners
        el.append(svg)
        show()
        const unsubscribe = store.subscribe(show)
        el.addEventListener("pointerdown", holdSelection, { signal })
        el.addEventListener("pointerdown", down, { signal })
        // On the document, because a pad that moves in the page loses its hold on the pointer.
        const { ownerDocument } = el
        ownerDocument.addEventListener("pointermove", move, { signal })
        ownerDocument.addEventListener("pointerup", lift, { signal })
        ownerDocument.addEventListener("pointercancel", lift, { signal })

        return () => {
          unsubscribe()
          listeners.abort()
          svg.remove()
        }
      }
    }),
    undo: slot({
      present: (state) => state.value.length > 0,
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.undo(event)
    }),
    clear: slot({
      present: (state) => state.value.length > 0,
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.clear(event)
    })
  }),
  agent: { actions: ["undo", "clear"] }
})

createParts(signaturePad, {
  root: {
    tag: "ui-signature-pad",
    display: "block",
    state: { value: { get: (api) => api.getValue(), set: (api, value: Array<string>) => api.setValue(value) } },
    api: ["getValue", "setValue", "undo", "clear", "toSvg", "toPng"]
  },
  canvas: { tag: "ui-signature-pad-canvas", display: "block" },
  undo: { tag: "ui-signature-pad-undo", display: "contents", target: wrappedButton },
  clear: { tag: "ui-signature-pad-clear", display: "contents", target: wrappedButton }
})

export { signatureSvg, type SignaturePadOptions }
