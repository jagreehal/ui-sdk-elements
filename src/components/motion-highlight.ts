// `<ui-motion-highlight>` slides one background under the item marked `data-motion-item` that is pressed, selected or
// current, read from its ARIA. With `hover` it follows the pointer and the keyboard too. It only draws.

if ("customElements" in globalThis && !customElements.get("ui-motion-highlight")) {
  const itemSelector = "[data-motion-item]"
  const chosenSelector = `${itemSelector}:is([aria-pressed=true], [aria-selected=true], [aria-current]:not([aria-current=false]))`

  class MotionHighlight extends HTMLElement {
    #highlight = document.createElement("span")
    #pointed: Element | null = null
    #resize = new ResizeObserver(() => this.#move())
    #mutations = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList")) {
        // The page may have replaced everything in here.
        if (!this.contains(this.#highlight)) {
          this.prepend(this.#highlight)
        }

        this.#watch()
      }

      this.#move()
    })

    constructor() {
      super()
      this.#highlight.dataset.slot = "motion-highlight-background"
      this.#highlight.ariaHidden = "true"
      this.addEventListener("pointerover", ({ target }) => this.#point(target))
      this.addEventListener("pointerleave", () => this.#point(null))
      this.addEventListener("focusin", ({ target }) => {
        if (target instanceof Element && target.matches(":focus-visible")) {
          this.#point(target)
        }
      })
      this.addEventListener("focusout", ({ relatedTarget }) => {
        // Between two items `focusin` moves it, so it slides.
        if (!(relatedTarget instanceof Node && this.contains(relatedTarget))) {
          this.#point(null)
        }
      })
    }

    connectedCallback() {
      this.dataset.slot = "motion-highlight"
      this.prepend(this.#highlight)
      this.#mutations.observe(this, {
        subtree: true,
        childList: true,
        attributeFilter: ["aria-pressed", "aria-selected", "aria-current"]
      })
      this.#watch()
      this.#move()
    }

    disconnectedCallback() {
      this.#mutations.disconnect()
      this.#resize.disconnect()
      this.#pointed = null
    }

    #watch() {
      this.#resize.disconnect()

      for (const element of [this, ...this.querySelectorAll(itemSelector)]) {
        this.#resize.observe(element)
      }
    }

    #point(target: EventTarget | null) {
      this.#pointed = this.hasAttribute("hover") && target instanceof Element ? target.closest(itemSelector) : null
      this.#move()
    }

    #move() {
      const item = this.#pointed?.isConnected === true ? this.#pointed : this.querySelector(chosenSelector)

      if (!item) {
        this.#highlight.removeAttribute("data-shown")

        return
      }

      const box = item.getBoundingClientRect()
      const frame = this.getBoundingClientRect()
      const x = box.x - frame.x - this.clientLeft + this.scrollLeft
      const y = box.y - frame.y - this.clientTop + this.scrollTop
      this.#highlight.style.width = `${box.width}px`
      this.#highlight.style.height = `${box.height}px`
      this.#highlight.style.translate = `${x}px ${y}px`
      // Laid out here first, so a hidden highlight appears in place instead of flying in.
      this.#highlight.getBoundingClientRect()
      this.#highlight.toggleAttribute("data-shown", true)
    }
  }

  customElements.define("ui-motion-highlight", MotionHighlight)
}

export {}
