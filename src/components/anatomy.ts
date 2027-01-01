// Stands each name in a `<ui-anatomy>` beside the part it names. It only measures and places what the page wrote:
// parts carry `data-anatomy-part`, names carry `data-anatomy-for` and a `data-side`. `active` picks one part out.

/** Between an outline and its part. */
const outline = 3

type Edge = "top" | "bottom" | "left" | "right"

/** Where a name's line starts on `edge` of `box`, and how long it is to clear `all`. */
function placement(edge: Edge, box: DOMRect, all: DOMRect) {
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2

  if (edge === "top") {
    return { x, y: box.top - outline, line: box.top - all.top }
  }

  if (edge === "bottom") {
    return { x, y: box.bottom + outline, line: all.bottom - box.bottom }
  }

  if (edge === "left") {
    return { x: box.left - outline, y, line: box.left - all.left }
  }

  return { x: box.right + outline, y, line: all.right - box.right }
}

function edgeOf(side: string | undefined, rtl: boolean): Edge {
  if (side === "top" || side === "bottom") {
    return side
  }

  return (side === "start") === rtl ? "right" : "left"
}

function place(stage: HTMLElement) {
  const frame = stage.getBoundingClientRect()
  const rtl = getComputedStyle(stage).direction === "rtl"
  const active = stage.getAttribute("active")
  const parts = [...stage.querySelectorAll<HTMLElement>("[data-anatomy-part]")]
  const boxes = parts.map((part) => part.getBoundingClientRect())
  const left = Math.min(...boxes.map((box) => box.left))
  const top = Math.min(...boxes.map((box) => box.top))
  const right = Math.max(...boxes.map((box) => box.right))
  const bottom = Math.max(...boxes.map((box) => box.bottom))
  const all = new DOMRect(left, top, right - left, bottom - top)
  // How far the names stand outside the component.
  const reach = stage.clientWidth < 400 ? 8 : 24

  for (const part of parts) {
    part.toggleAttribute("data-active", part.dataset.anatomyPart === active)
  }

  for (const name of stage.querySelectorAll<HTMLElement>("[data-anatomy-for]")) {
    const part = parts.find(({ dataset }) => dataset.anatomyPart === name.dataset.anatomyFor)
    name.hidden = !part
    name.toggleAttribute("data-active", name.dataset.anatomyFor === active)

    if (!part) {
      continue
    }

    const edge = edgeOf(name.dataset.side, rtl)
    const { line, x, y } = placement(edge, part.getBoundingClientRect(), all)
    name.dataset.edge = edge
    name.style.left = `${x - frame.x - stage.clientLeft}px`
    name.style.top = `${y - frame.y - stage.clientTop}px`
    name.style.setProperty("--anatomy-line", `${line + reach}px`)
  }

  stage.toggleAttribute("data-placed", true)
}

if ("customElements" in globalThis && !customElements.get("ui-anatomy")) {
  customElements.define(
    "ui-anatomy",
    class extends HTMLElement {
      static observedAttributes = ["active"]
      #sizes: ResizeObserver | undefined
      #parts: MutationObserver | undefined

      connectedCallback() {
        const sizes = new ResizeObserver(() => requestAnimationFrame(() => place(this)))

        const watch = () => {
          for (const el of [this, ...this.querySelectorAll("[data-anatomy-part]")]) {
            sizes.observe(el)
          }
        }

        // Parts drawn later get their name too. `place` adds no elements and sets none of these attributes.
        this.#parts = new MutationObserver(() => {
          watch()
          place(this)
        })
        this.#sizes = sizes
        watch()
        this.#parts.observe(this, {
          childList: true,
          subtree: true,
          attributeFilter: ["data-anatomy-part", "data-anatomy-for", "data-side"]
        })
      }

      disconnectedCallback() {
        this.#sizes?.disconnect()
        this.#parts?.disconnect()
      }

      attributeChangedCallback() {
        if (this.hasAttribute("data-placed")) {
          place(this)
        }
      }
    }
  )
}
