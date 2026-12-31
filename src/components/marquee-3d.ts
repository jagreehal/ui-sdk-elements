// `<ui-marquee-3d>` lays its tiles out in four columns that loop. It's decoration, hidden from screen readers.
// `paused` is CSS (src/styles/marquee-3d.css).

if ("customElements" in globalThis && !customElements.get("ui-marquee-3d")) {
  const columnCount = 4
  // A column has to be taller than the tilted wall, or its loop shows a gap.
  const tilesPerSet = 6

  class Marquee3D extends HTMLElement {
    #tiles: Array<Element> = []
    #added = new MutationObserver(() => this.#build())

    connectedCallback() {
      this.dataset.slot = "marquee-3d"
      this.ariaHidden = "true"
      this.#build()
      this.#added.observe(this, { childList: true })
    }

    disconnectedCallback() {
      this.#added.disconnect()
    }

    /** Lays out the tiles the page added since the last time with the ones before. */
    #build() {
      const added = [...this.children].filter((tile) => !tile.matches("[data-slot=marquee-3d-wall]"))

      if (!added.length) {
        return
      }

      // Without its wall, the page replaced everything in here.
      const tiles = added.length < this.children.length ? [...this.#tiles, ...added] : added
      this.#tiles = tiles
      const wall = document.createElement("div")
      wall.dataset.slot = "marquee-3d-wall"

      for (let column = 0; column < columnCount; column++) {
        const own = tiles.filter((_, index) => index % columnCount === column)
        // An even number of copies, so moving by half a column lands on the same tiles.
        const copies = own.length ? Math.ceil(tilesPerSet / own.length) * 2 : 0
        const box = document.createElement("div")
        wall.append(box)

        for (let copy = 0; copy < copies; copy++) {
          box.append(...own.map((tile) => tile.cloneNode(true)))
        }
      }

      this.replaceChildren(wall)
    }
  }

  customElements.define("ui-marquee-3d", Marquee3D)
}

export {}
