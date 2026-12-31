// `<ui-card-3d>` is the stage: it writes the pointer's place, -1 to 1 on each axis, to CSS variables that tilt the body.

if ("customElements" in globalThis && !customElements.get("ui-card-3d")) {
  class Card3D extends HTMLElement {
    constructor() {
      super()
      this.addEventListener("pointermove", ({ clientX, clientY }) => {
        const box = this.getBoundingClientRect()
        this.style.setProperty("--card-3d-x", (((clientX - box.x) / box.width) * 2 - 1).toFixed(3))
        this.style.setProperty("--card-3d-y", (((clientY - box.y) / box.height) * 2 - 1).toFixed(3))
      })
      this.addEventListener("pointerleave", () => this.#level())
      this.addEventListener("pointercancel", () => this.#level())
    }

    connectedCallback() {
      this.dataset.slot = "card-3d"
    }

    disconnectedCallback() {
      this.#level()
    }

    #level() {
      this.style.removeProperty("--card-3d-x")
      this.style.removeProperty("--card-3d-y")
    }
  }

  customElements.define("ui-card-3d", Card3D)
}

export {}
