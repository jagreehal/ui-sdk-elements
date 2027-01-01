import type { ConnectDraft, MovePoint } from "@ui-sdk/core"

// The links of a canvas, drawn as SVG under its nodes, each with a button that cuts it.

type CanvasLink = {
  from: string
  to: string
  /** `active` runs a dot along the link, and `pending` dashes it. */
  kind?: "active" | "pending"
}

type LinksState = {
  links: Array<CanvasLink>
  connecting: ConnectDraft | null
  selected: string | null
  locked: boolean
}

type LinksStore = { get: () => LinksState; subscribe: (listener: () => void) => () => void }

/** What the links need of the canvas they're on. */
type Board = {
  portAt: (port: string) => MovePoint | undefined
  labelOf: (node: string) => string
  cut: (from: string, to: string, event: Event) => void
}

const linkPath = (from: MovePoint, to: MovePoint) => {
  const bend = Math.max(32, Math.abs(to.x - from.x) / 2)

  return `M${from.x} ${from.y} C${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`
}

const svg = <Tag extends keyof SVGElementTagNameMap>(tag: Tag, slot: string) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag)
  el.dataset.slot = slot

  return el
}

/** Keeps the links in `el` on the state, and on their nodes as those move, resize, come and go. */
function bindLinks(el: HTMLElement, board: Board, store: LinksStore): () => void {
  const layer = svg("svg", "canvas-links")
  layer.ariaHidden = "true"
  const wire = svg("path", "canvas-wire")
  layer.append(wire)
  el.append(layer)
  const drawn = new Map<string, { path: SVGPathElement; dot: SVGCircleElement; button: HTMLButtonElement }>()

  const add = (key: string, { from, to }: CanvasLink) => {
    const path = svg("path", "canvas-link")
    const dot = svg("circle", "canvas-dot")
    dot.setAttribute("r", "4")
    const button = document.createElement("button")
    button.type = "button"
    button.dataset.slot = "canvas-cut"
    button.addEventListener("click", (event) => board.cut(from, to, event))
    layer.append(path, dot)
    el.append(button)
    const parts = { path, dot, button }
    drawn.set(key, parts)

    return parts
  }

  /** Draws a link between nodes that are both here, and returns its key. */
  const drawLink = (link: CanvasLink) => {
    const from = board.portAt(`${link.from}:out`)
    const to = board.portAt(`${link.to}:in`)

    if (!from || !to) {
      return
    }

    const { locked, selected } = store.get()
    const key = `${link.from}>${link.to}`
    const { button, dot, path } = drawn.get(key) ?? add(key, link)
    const d = linkPath(from, to)
    path.setAttribute("d", d)
    path.toggleAttribute("data-pending", link.kind === "pending")
    dot.toggleAttribute("data-active", link.kind === "active")
    dot.style.offsetPath = `path("${d}")`
    button.ariaLabel = `Remove the link from ${board.labelOf(link.from)} to ${board.labelOf(link.to)}`
    button.style.left = `${(from.x + to.x) / 2}px`
    button.style.top = `${(from.y + to.y) / 2}px`
    button.hidden = locked
    button.toggleAttribute("data-near", selected === link.from || selected === link.to)

    return key
  }

  const looseEnd = (connecting: ConnectDraft) => {
    if (connecting.to !== null) {
      return board.portAt(connecting.to)
    }

    // A link started from the keyboard has no loose end to draw.
    return connecting.keyboard ? undefined : connecting
  }

  const draw = () => {
    const { connecting, links } = store.get()
    const keep = new Set(links.map((link) => drawLink(link)))

    for (const [key, parts] of drawn) {
      if (keep.has(key)) {
        continue
      }

      for (const part of Object.values(parts)) {
        part.remove()
      }

      drawn.delete(key)
    }

    const start = connecting && board.portAt(connecting.from)
    const end = connecting && looseEnd(connecting)

    if (start && end) {
      wire.setAttribute("d", linkPath(start, end))
    } else {
      wire.removeAttribute("d")
    }
  }

  const sizes = new ResizeObserver(draw)

  const watch = () => {
    sizes.disconnect()

    for (const child of el.querySelectorAll("ui-canvas-node")) {
      sizes.observe(child)
    }

    draw()
  }

  const nodes = new MutationObserver(watch)
  nodes.observe(el, { childList: true })
  watch()
  const unsubscribe = store.subscribe(draw)

  return () => {
    unsubscribe()
    nodes.disconnect()
    sizes.disconnect()
    layer.remove()

    for (const { button } of drawn.values()) {
      button.remove()
    }
  }
}

export { bindLinks, type CanvasLink }
