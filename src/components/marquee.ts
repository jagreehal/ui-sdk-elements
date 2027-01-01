// Closes the loop of the page's own row of items with an inert copy; CSS moves them. `paused`, `reverse` and
// `vertical` are attributes that CSS reads.

/** Puts the copy's animation in step with the set's, which has been moving since the page showed. */
async function joinLoop(set: HTMLElement, copy: HTMLElement) {
  const lead = set.getAnimations().at(0)
  const follow = copy.getAnimations().at(0)

  if (!lead || !follow) {
    return
  }

  // Either stops for good when it leaves the page, and then there's nothing to join.
  await Promise.allSettled([lead.ready, follow.ready])

  if (lead.startTime === null) {
    follow.currentTime = lead.currentTime
  } else {
    follow.startTime = lead.startTime
  }
}

if ("customElements" in globalThis) {
  class Marquee extends HTMLElement {
    #copy: HTMLElement | undefined
    #watch = new MutationObserver(() => this.#close())

    connectedCallback() {
      if (!this.hasAttribute("role")) {
        this.setAttribute("role", "region")
      }

      if (!this.hasAttribute("aria-roledescription")) {
        this.setAttribute("aria-roledescription", "marquee")
      }

      // Focus holds it still, and scrolls the row that reduced motion shows.
      if (!this.hasAttribute("tabindex")) {
        this.tabIndex = 0
      }

      this.addEventListener("focusout", this.#rewind)
      this.#close()
    }

    disconnectedCallback() {
      this.#watch.disconnect()
      this.removeEventListener("focusout", this.#rewind)
      this.#copy?.remove()
    }

    #close() {
      const set = this.querySelector<HTMLElement>(":scope > [data-slot=marquee-set]")

      if (!set) {
        this.#copy?.remove()

        return
      }

      const copy = set.cloneNode(true)

      if (!(copy instanceof HTMLElement)) {
        return
      }

      for (const el of copy.querySelectorAll("[id]")) {
        el.removeAttribute("id")
      }

      copy.inert = true
      copy.ariaHidden = "true"
      copy.dataset.copy = ""

      // The copy in the page keeps its animation, which a new one would start over, out of step with the set.
      if (this.#copy?.isConnected === true) {
        this.#copy.replaceChildren(...copy.childNodes)

        return
      }

      set.after(copy)
      this.#copy = copy
      void joinLoop(set, copy)
      this.#watch.observe(set, { childList: true, subtree: true, characterData: true })
    }

    // Focus scrolls an item into view. Once it leaves, the loop starts from 0 again.
    #rewind = ({ relatedTarget }: FocusEvent) => {
      if (relatedTarget instanceof Node && this.contains(relatedTarget)) {
        return
      }

      // Under reduced motion people scroll it themselves.
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.scrollTo(0, 0)
      }
    }
  }

  if (!customElements.get("ui-marquee")) {
    customElements.define("ui-marquee", Marquee)
  }
}

export {}
