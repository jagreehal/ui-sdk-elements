// `<ui-animated-cursor>` writes the pointer's place to `--cursor-x` and `--cursor-y`; the CSS moves the dot and its label.

if ("customElements" in globalThis && !customElements.get("ui-animated-cursor")) {
  const pressable =
    "a[href], button:enabled, input:enabled, select:enabled, textarea:enabled, label, summary, [data-cursor=interactive]"

  class AnimatedCursor extends HTMLElement {
    constructor() {
      super()
      this.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") {
          return
        }

        const box = this.getBoundingClientRect()
        this.style.setProperty("--cursor-x", `${event.clientX - box.x - this.clientLeft}px`)
        this.style.setProperty("--cursor-y", `${event.clientY - box.y - this.clientTop}px`)
        this.toggleAttribute("data-active", true)
        this.toggleAttribute(
          "data-interactive",
          event.target instanceof Element && event.target.closest(pressable) !== null
        )
      })
      this.addEventListener("pointerleave", () => this.#leave())
    }

    connectedCallback() {
      this.dataset.slot = "animated-cursor"
    }

    disconnectedCallback() {
      this.#leave()
    }

    #leave() {
      this.removeAttribute("data-active")
      this.removeAttribute("data-interactive")
    }
  }

  customElements.define("ui-animated-cursor", AnimatedCursor)
}

export {}
