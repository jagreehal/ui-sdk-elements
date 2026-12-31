// `<ui-animated-beam from="id" to="id" bend="20">` draws a line between two elements, with a light running along it.
// `paused` and `reverse` are CSS (src/styles/animated-beam.css); this only finds the ends and keeps the line on them.

if ("customElements" in globalThis && !customElements.get("ui-animated-beam")) {
  const svgNamespace = "http://www.w3.org/2000/svg"

  class AnimatedBeam extends HTMLElement {
    static observedAttributes = ["from", "to", "bend"]

    #paths: Array<SVGPathElement> = []
    // Redraws when the beam or either end changes size. A node that only moves keeps its line.
    #resize = new ResizeObserver(() => this.#draw())

    connectedCallback() {
      this.dataset.slot = "animated-beam"
      this.ariaHidden = "true"

      if (!this.#paths.length) {
        const svg = document.createElementNS(svgNamespace, "svg")
        // The line, then a long faint dash with a short bright one in its middle, so the light has soft ends.
        this.#paths = [0, 1, 2].map(() => document.createElementNS(svgNamespace, "path"))
        svg.append(...this.#paths)

        for (const path of this.#paths.slice(1)) {
          path.setAttribute("pathLength", "1")
        }

        this.replaceChildren(svg)
      }

      this.#watch()
    }

    disconnectedCallback() {
      this.#resize.disconnect()
    }

    attributeChangedCallback() {
      if (this.isConnected && this.#paths.length) {
        this.#watch()
      }
    }

    #end(name: "from" | "to") {
      return document.getElementById(this.getAttribute(name) ?? "")
    }

    #watch() {
      this.#resize.disconnect()

      for (const element of [this, this.#end("from"), this.#end("to")]) {
        if (element) {
          this.#resize.observe(element)
        }
      }

      this.#draw()
    }

    #draw() {
      const from = this.#end("from")
      const to = this.#end("to")

      if (!from || !to) {
        for (const path of this.#paths) {
          path.removeAttribute("d")
        }

        return
      }

      const frame = this.getBoundingClientRect()

      const middleOf = (element: Element) => {
        const box = element.getBoundingClientRect()

        return { x: box.x + box.width / 2 - frame.x, y: box.y + box.height / 2 - frame.y }
      }

      const a = middleOf(from)
      const b = middleOf(to)
      const bend = Number(this.getAttribute("bend")) || 0
      const x = (a.x + b.x) / 2

      for (const path of this.#paths) {
        path.setAttribute("d", `M ${a.x},${a.y} C ${x},${a.y - bend} ${x},${b.y - bend} ${b.x},${b.y}`)
      }
    }
  }

  customElements.define("ui-animated-beam", AnimatedBeam)
}

export {}
