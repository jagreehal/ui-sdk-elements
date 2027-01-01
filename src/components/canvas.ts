import {
  createChange,
  createConnect,
  createMove,
  createViewport,
  css,
  definePrimitive,
  dispatch,
  elements,
  isComposing,
  live
} from "@ui-sdk/core"
import type { ChangeDetails, ConnectDraft, MoveDraft, MovePoint, Viewport } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { bindLinks } from "./canvas-links.ts"
import type { CanvasLink } from "./canvas-links.ts"
import { holdSelection } from "./hold-selection"

// A board of nodes people drag, link, pan and zoom. The nodes are the page's own markup; the links between them are
// drawn here from data. Each change comes as an event the page can refuse.

type LinkReason = "drag" | "connect-key" | "item-press" | "node-delete" | "imperative"

type CanvasOptions = {
  links?: Array<CanvasLink>
  defaultLinks?: Array<CanvasLink>
  onLinksChange?: (links: Array<CanvasLink>, details: ChangeDetails<LinkReason>) => void
  onPositionsChange?: (positions: Record<string, MovePoint>, details: ChangeDetails) => void
  /** Before a node and its links go. Cancel it to keep them. */
  onNodeDelete?: (value: string) => void
}

type CanvasState = {
  links: Array<CanvasLink>
  positions: Record<string, MovePoint>
  moving: MoveDraft | null
  connecting: ConnectDraft | null
  viewport: Viewport
  selected: string | null
  locked: boolean
  paused: boolean
}

/** `ask>search search>draft:active` as links. */
const parseLinks = (text: string | null): Array<CanvasLink> | undefined =>
  text
    ?.split(/\s+/)
    .map((part) => /^([^>:]+)>([^>:]+)(?::(active|pending))?$/.exec(part))
    .flatMap((match): Array<CanvasLink> => {
      if (!match) {
        return []
      }

      const link: CanvasLink = { from: match[1], to: match[2] }

      if (match[3] === "active" || match[3] === "pending") {
        link.kind = match[3]
      }

      return [link]
    })

/** The node a port's value names: `search:in` is on `search`. */
const nodeOf = (port: string) => port.replace(/:(in|out)$/, "")

const arrows = new Map([
  ["ArrowLeft", { x: -1, y: 0 }],
  ["ArrowRight", { x: 1, y: 0 }],
  ["ArrowUp", { x: 0, y: -1 }],
  ["ArrowDown", { x: 0, y: 1 }]
])

const fields = "input, select, textarea, [contenteditable]"

const isIn = (target: EventTarget | null, selector: string) =>
  target instanceof Element && target.closest(selector) !== null

/** Handled already, or typed into a field on the board. */
const isTaken = (event: KeyboardEvent) => event.defaultPrevented || isComposing(event) || isIn(event.target, fields)

const hasModifier = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey

type View = { zoomBy: (factor: number) => void; fit: () => void; toggleLock: () => void; togglePause: () => void }

/** What each `ui-canvas-control` does, and whether one that toggles is on. */
const controls = new Map<string, { run: (view: View) => void; isOn?: (state: CanvasState) => boolean }>([
  ["zoom-in", { run: (view) => view.zoomBy(1.25) }],
  ["zoom-out", { run: (view) => view.zoomBy(0.8) }],
  ["fit", { run: (view) => view.fit() }],
  ["lock", { run: (view) => view.toggleLock(), isOn: (state) => state.locked }],
  ["pause", { run: (view) => view.togglePause(), isOn: (state) => state.paused }]
])

const canvas = definePrimitive({
  name: "canvas",
  options: {
    links: parseLinks,
    defaultLinks: parseLinks,
    onLinksChange: "callback",
    onPositionsChange: "callback",
    onNodeDelete: "callback"
  },
  live: ["viewport", "moving", "connecting"],
  state: (options: CanvasOptions): CanvasState => ({
    links: options.defaultLinks ?? [],
    positions: {},
    moving: null,
    connecting: null,
    viewport: { x: 0, y: 0, zoom: 1 },
    selected: null,
    locked: false,
    paused: false
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const board = () => context.element("board")
    const labelOf = (value: string) => context.props<{ label?: string }>("node", value)?.label ?? value
    const portLabel = (value: string) => context.element("port", value)?.getAttribute("aria-label") ?? value

    const viewport = createViewport(context, {
      key: "viewport",
      surface: board,
      minZoom: () => 0.3,
      maxZoom: () => 2
    })

    const move = createMove(context, {
      key: "positions",
      draft: "moving",
      scale: () => store.get().viewport.zoom,
      disabled: () => store.get().locked,
      label: labelOf,
      set: (value, details) => change("positions", value, details)
    })

    const connect = createConnect(context, {
      slot: "port",
      draft: "connecting",
      canConnect: (from, to) =>
        !store.get().locked &&
        from.endsWith(":out") &&
        to.endsWith(":in") &&
        nodeOf(from) !== nodeOf(to) &&
        !store.get().links.some((link) => link.from === nodeOf(from) && link.to === nodeOf(to)),
      point: (x, y) => viewport.toCanvas(x, y),
      label: portLabel,
      connect: (from, to, details) =>
        change("links", [...store.get().links, { from: nodeOf(from), to: nodeOf(to) }], details)
    })

    /** Where a node is now, with a drag's offset, in the board's units. */
    const boxOf = (value: string) => {
      const el = context.element("node", value)
      const { moving, positions } = store.get()

      if (!el || !Object.hasOwn(positions, value)) {
        return
      }

      const at = positions[value]
      const [dx, dy] = moving?.keys.includes(value) === true ? [moving.dx, moving.dy] : [0, 0]

      return { left: at.x + dx, top: at.y + dy, right: at.x + dx + el.offsetWidth, bottom: at.y + dy + el.offsetHeight }
    }

    const portAt = (port: string): MovePoint | undefined => {
      const box = boxOf(nodeOf(port))

      return box && { x: port.endsWith(":in") ? box.left : box.right, y: (box.top + box.bottom) / 2 }
    }

    const fit = () => {
      const boxes = elements(context, "node").flatMap(({ key }) => boxOf(key) ?? [])

      if (boxes.length === 0) {
        return
      }

      const rect = {
        left: Math.min(...boxes.map(({ left }) => left)),
        top: Math.min(...boxes.map(({ top }) => top)),
        right: Math.max(...boxes.map(({ right }) => right)),
        bottom: Math.max(...boxes.map(({ bottom }) => bottom))
      }

      viewport.fit(rect, { padding: { top: 60, right: 24, bottom: 60, left: 24 } })
    }

    const cut = (from: string, to: string, event?: Event) => {
      if (store.get().locked) {
        return
      }

      const links = store.get().links.filter((link) => link.from !== from || link.to !== to)

      if (change("links", links, { reason: "item-press", event })) {
        board()?.focus({ preventScroll: true })
      }
    }

    /** Lets go of a node that's gone: its place, and the drag or link it was in. */
    const forget = (value: string) => {
      const { connecting, moving, positions, selected } = store.get()
      const { [value]: _gone, ...rest } = positions

      store.set({
        positions: rest,
        moving: moving?.keys.includes(value) === true ? null : moving,
        selected: selected === value ? null : selected
      })

      if (connecting && nodeOf(connecting.from) === value) {
        connect.cancel()
      }
    }

    const pan = ({ x, y }: MovePoint, far: boolean) => {
      const step = far ? -200 : -40
      viewport.panBy(x * step, y * step)
    }

    return {
      forget,
      viewport,
      move,
      connect,
      portAt,
      labelOf,
      fit,
      cut,
      getLinks: () => store.get().links,
      setLinks: (links: Array<CanvasLink>) => change("links", links, { reason: "imperative" }),
      getPositions: () => store.get().positions,
      moveNode: (value: string, x: number, y: number) => move.moveTo(value, { x, y }),
      place(value: string, at: MovePoint) {
        const { positions } = store.get()

        if (!Object.hasOwn(positions, value)) {
          store.set({ positions: { ...positions, [value]: at } })
        }
      },
      nudge(value: string, by: MovePoint) {
        if (!store.get().locked) {
          move.moveBy([value], by.x, by.y)
        }
      },
      select(value: string | null) {
        if (!store.get().locked) {
          store.set({ selected: value })
        }
      },
      deleteNode(value: string, event?: Event) {
        const { links, locked } = store.get()
        const el = context.element("node", value)

        if (locked || !el || dispatch(context, "onNodeDelete", value, { reason: "node-delete", event })) {
          return
        }

        const kept = links.filter((link) => link.from !== value && link.to !== value)

        if (kept.length < links.length) {
          change("links", kept, { reason: "node-delete", event })
        }

        el.remove()
        forget(value)
        board()?.focus({ preventScroll: true })
      },
      /** An output starts a link from a press, and an input ends the one being made. */
      pressPort(port: string) {
        if (port.endsWith(":in")) {
          // A link the pointer drags ends on its drop.
          if (store.get().connecting?.keyboard === true && connect.target(port)) {
            connect.commit()
          }

          return
        }

        const again = store.get().connecting?.from === port
        connect.cancel()

        if (!again && !store.get().locked) {
          connect.start(port)
        }
      },
      zoomBy: (factor: number) => viewport.zoomBy(factor),
      toggleLock() {
        connect.cancel()
        store.set({ locked: !store.get().locked, selected: null })
      },
      togglePause: () => store.set({ paused: !store.get().paused }),
      /** Whether a key pressed on a node was one of its own. */
      nodeKey(value: string, event: KeyboardEvent) {
        const arrow = arrows.get(event.key)
        const step = event.shiftKey ? 50 : 10

        if (arrow) {
          this.nudge(value, { x: arrow.x * step, y: arrow.y * step })
        } else if (event.key === "Enter" || event.key === " ") {
          this.select(store.get().selected === value ? null : value)
        } else if (event.key === "Delete" || event.key === "Backspace") {
          this.deleteNode(value, event)
        } else {
          return false
        }

        return true
      },
      boardKey(event: KeyboardEvent) {
        if (isTaken(event) || connect.keydown(event) || hasModifier(event)) {
          return
        }

        const arrow = event.target === event.currentTarget ? arrows.get(event.key) : undefined

        if (arrow) {
          pan(arrow, event.shiftKey)
        } else if (event.key === "0") {
          fit()
        } else if (event.key === "Escape" && store.get().selected !== null) {
          store.set({ selected: null })
        } else {
          viewport.keydown(event)

          return
        }

        event.preventDefault()
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        // Links run left to right, whatever the page's language.
        dir: "ltr",
        "data-locked": state.locked ? "" : undefined,
        "data-paused": state.paused ? "" : undefined
      }),
      live: live((state) => ({ "data-connecting": state.connecting ? "" : undefined }))
    }),
    board: slot({
      role: "application",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Escape"],
      attrs: () => ({ tabindex: "0", "aria-roledescription": "canvas" }),
      on: {
        // A plain wheel scrolls the page; with Control or Command, which is also a trackpad's pinch, it zooms.
        wheel: (event, { api }) => {
          if (event.ctrlKey || event.metaKey) {
            api.viewport.wheel(event)
          }
        },
        pointerdown: (event, { api, el, store }) => {
          // A second finger leaves a node's drag alone.
          if (event.target === el && store.get().moving === null) {
            holdSelection(event)
            api.viewport.pointerdown(event)
          }
        },
        click: (event, { api, el }) => {
          if (event.target !== el) {
            return
          }

          api.connect.cancel()
          api.select(null)
        },
        keydown: (event, { api }) => api.boardKey(event)
      },
      bind: (el, { api }) => {
        const unbind = api.viewport.bindPan(el)

        // A hidden board measures nothing, so wait for a real size to fit.
        const observer = new ResizeObserver(() => {
          if (el.offsetWidth === 0) {
            return
          }

          observer.disconnect()
          api.fit()
        })

        observer.observe(el)

        return () => {
          observer.disconnect()
          unbind()
        }
      }
    }),
    world: slot({
      live: live((state, { api }) => ({ style: api.viewport.style(state) })),
      bind: (el, { api, store }) => bindLinks(el, api, store)
    }),
    node: slot<{ value: string; label?: string; x?: number; y?: number }>({
      props: { value: "string", label: "string", x: "number", y: "number" },
      role: "group",
      attrs: (state, { key, props }) => {
        const { x, y } = state.positions[key] ?? { x: props.x ?? 0, y: props.y ?? 0 }
        const label = props.label ?? key
        const selected = state.selected === key

        return {
          tabindex: "0",
          "aria-roledescription": "node",
          "aria-label": selected ? `${label}, selected` : label,
          "data-selected": selected ? "" : undefined,
          style: css({ left: `${x}px`, top: `${y}px` })
        }
      },
      live: live((state, { api, key }) => ({
        "data-dragging": api.move.dragging(state, key) ? "" : undefined,
        style: api.move.style(state, key)
      })),
      on: {
        pointerdown: (event, { api, el, key }) => {
          if (el && !isIn(event.target, `a, button, ${fields}`)) {
            holdSelection(event)
            api.move.pointerdown(event, key, el)
          }
        },
        click: (event, { api, key }) => {
          if (!isIn(event.target, `a, button, ${fields}`)) {
            api.select(key)
          }
        },
        keydown: (event, { api, el, key }) => {
          if (event.target !== el || api.connect.active() || hasModifier(event)) {
            return
          }

          if (api.nodeKey(key, event)) {
            event.preventDefault()
          }
        },
        focus: (_event, { api, el }) => {
          if (el?.matches(":focus-visible") === true) {
            api.viewport.reveal(api.viewport.rectOf(el), { padding: 16 })
          }
        }
      },
      bind: (_el, { api, key, props }) => {
        api.place(key, { x: props.x ?? 0, y: props.y ?? 0 })

        return () => api.forget(key)
      }
    }),
    /** The dot a link starts from, `value="search:out"`, or ends at, `value="search:in"`. */
    port: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => ({
        type: "button",
        "data-side": key.endsWith(":in") ? "in" : "out",
        // While a link is made the arrow keys choose an input, so only outputs are in the tab order.
        tabindex: key.endsWith(":in") ? "-1" : undefined
      }),
      live: live((state, { api, key }) => ({ "data-connect": api.connect.role(state, key) })),
      on: {
        pointerdown: (event, { api, el, key, store }) => {
          event.stopPropagation()

          // The press that ends a link, or the second on its start, is left to the click.
          if (el && key.endsWith(":out") && !store.get().locked && store.get().connecting === null) {
            holdSelection(event)
            api.connect.pointerdown(event, key, el)
          }
        }
      },
      press: ({ api, key }) => api.pressPort(key)
    }),
    delete: slot<{ node: string }>({
      props: { node: { kind: "string", from: "node.value" } },
      attrs: (state, { props }) => ({ type: "button", hidden: state.selected === props.node ? undefined : "" }),
      press: ({ api, props }, event) => api.deleteNode(props.node, event)
    }),
    control: slot<{ action: string }>({
      props: {
        action: (attribute: string | null) => {
          if (attribute !== null && controls.has(attribute)) {
            return attribute
          }

          throw new Error(`"${attribute}" is not a canvas control. Use one of: ${[...controls.keys()].join(", ")}`)
        }
      },
      attrs: (state, { props }) => ({
        type: "button",
        "aria-pressed": controls.get(props.action)?.isOn?.(state).toString()
      }),
      press: ({ api, props }) => controls.get(props.action)?.run(api)
    })
  }),
  agent: { actions: ["setLinks", "moveNode", "deleteNode", "fit"] }
})

createParts(canvas, {
  root: {
    tag: "ui-canvas",
    display: "block",
    state: { links: { get: (api) => api.getLinks(), set: (api, links: Array<CanvasLink>) => api.setLinks(links) } },
    api: ["getLinks", "setLinks", "getPositions", "moveNode", "deleteNode", "fit"]
  },
  board: { tag: "ui-canvas-board", display: "block" },
  world: { tag: "ui-canvas-world", display: "block" },
  node: { tag: "ui-canvas-node", display: "block" },
  port: { tag: "ui-canvas-port", display: "contents", target: wrappedButton },
  delete: { tag: "ui-canvas-delete", display: "contents", target: wrappedButton },
  control: { tag: "ui-canvas-control", display: "contents", target: wrappedButton }
})

export { type CanvasLink, type CanvasOptions }
