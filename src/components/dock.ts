import { isRTL } from "@ui-sdk/core"

// Decorative: buttons grow as a mouse comes near. It only sets `--dock-grow`, from 0 to 1, on each button; the CSS
// turns that into a size, and ignores it on a phone and under reduced motion.

/** How far from the pointer buttons still grow, and how far apart they rest, in rem. */
const REACH = 8.75
const PITCH = 3.5

if ("customElements" in globalThis) {
  class Dock extends HTMLElement {
    /** Measured on each visit, as the page may have scrolled or resized. Buttons grow around it, so it holds. */
    #center: number | null = null

    constructor() {
      super()
      this.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") {
          return
        }

        if (this.#center === null) {
          const box = this.getBoundingClientRect()
          this.#center = box.x + box.width / 2
        }

        this.#grow(event.clientX - this.#center)
      })
      this.addEventListener("pointerleave", () => {
        this.#center = null
        this.#grow(null)
      })
    }

    connectedCallback() {
      this.dataset.slot = "dock"
    }

    #grow(fromCenter: number | null) {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      const pointer = ((fromCenter ?? Infinity) / rem) * (isRTL(this) ? -1 : 1)
      const buttons = [...this.querySelectorAll("button")]
      buttons.forEach((button, index) => {
        const rest = (index - (buttons.length - 1) / 2) * PITCH
        const distance = Math.min(Math.abs(pointer - rest), REACH)
        button.style.setProperty("--dock-grow", ((1 + Math.cos((Math.PI * distance) / REACH)) / 2).toFixed(3))
      })
    }
  }

  if (!customElements.get("ui-dock")) {
    customElements.define("ui-dock", Dock)
  }
}
