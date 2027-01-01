// `<ui-animated-testimonials>` goes round a ui-carousel and a stack of portraits. The carousel does the paging; this
// lifts the portrait of the quote in view (`data-current`) and splits each quote into words, so the CSS can fade them.

if ("customElements" in globalThis && !customElements.get("ui-animated-testimonials")) {
  class AnimatedTestimonials extends HTMLElement {
    #mutations = new MutationObserver(() => this.#sync())

    connectedCallback() {
      this.dataset.slot = "animated-testimonials"

      // One already split, or with markup of its own, stays as it is.
      for (const quote of this.querySelectorAll("[data-slot=animated-testimonials-quote]:not(:has(*))")) {
        const words = quote.textContent.trim().split(/\s+/)
        quote.replaceChildren(
          ...words.flatMap((word, index) => {
            const span = document.createElement("span")
            span.textContent = word
            span.style.setProperty("--word", String(index))

            return [span, " "]
          })
        )
      }

      this.#mutations.observe(this, { subtree: true, attributeFilter: ["data-active"] })
      this.#sync()
    }

    disconnectedCallback() {
      this.#mutations.disconnect()
    }

    #sync() {
      const items = [...this.querySelectorAll("ui-carousel-item")]
      const active = items.findIndex((item) => item.hasAttribute("data-active"))

      if (active < 0) {
        return
      }

      const portraits = this.querySelectorAll("[data-slot=animated-testimonials-portrait]")

      for (const [index, portrait] of portraits.entries()) {
        portrait.toggleAttribute("data-current", index === active)
      }
    }
  }

  customElements.define("ui-animated-testimonials", AnimatedTestimonials)
}

export {}
