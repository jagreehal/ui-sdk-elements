// `<ui-animated-tooltip>` goes round a list of ui-tooltips and writes the pointer's place across each item, -1 to 1,
// to `--animated-tooltip-x`. ui-sdk's Tooltip opens and closes them; the CSS swings them.

if ("customElements" in globalThis && !customElements.get("ui-animated-tooltip")) {
  class AnimatedTooltip extends HTMLElement {
    #item: HTMLElement | null = null

    constructor() {
      super()
      this.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") {
          return
        }

        const item = event.target instanceof Element ? event.target.closest<HTMLElement>("li") : null

        if (item !== this.#item) {
          this.#level()
        }

        this.#item = item

        if (!item) {
          return
        }

        const box = item.getBoundingClientRect()
        const x = ((event.clientX - box.x) / box.width) * 2 - 1
        item.style.setProperty("--animated-tooltip-x", Math.max(-1, Math.min(1, x)).toFixed(3))
      })
      this.addEventListener("pointerleave", () => this.#level())
    }

    connectedCallback() {
      this.dataset.slot = "animated-tooltip"
    }

    disconnectedCallback() {
      this.#level()
    }

    #level() {
      this.#item?.style.removeProperty("--animated-tooltip-x")
      this.#item = null
    }
  }

  customElements.define("ui-animated-tooltip", AnimatedTooltip)
}

export {}
