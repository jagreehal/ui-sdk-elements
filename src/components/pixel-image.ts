import { definePrimitive } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

// Covers the page's own <img> with pieces of it that fade in, then takes them away. Runs again when a new `src` loads.

type PixelImageOptions = { columns?: number; rows?: number }

/** Scattered, and the same every time. */
const delay = (index: number) => ((index * index * 31 + index * 17) % 97) / 97

// A pixel over its neighbours, or hairlines show between the pieces.
const edge = (part: number, of: number) => `calc(${((part / of) * 100).toFixed(3)}% - 1px)`

function piecesOf(src: string, columns: number, rows: number) {
  const box = document.createElement("div")
  box.dataset.slot = "pixel-image-pieces"
  box.ariaHidden = "true"

  for (let index = 0; index < columns * rows; index++) {
    const column = index % columns
    const row = Math.floor(index / columns)
    const piece = document.createElement("img")
    piece.src = src
    piece.alt = ""
    piece.style.clipPath = `inset(${edge(row, rows)} ${edge(columns - column - 1, columns)} ${edge(rows - row - 1, rows)} ${edge(column, columns)})`
    piece.style.animationDelay = `${Math.round(delay(index) * 1200)}ms`
    box.append(piece)
  }

  return box
}

const count = (value: number | undefined, fallback: number) => Math.min(Math.max(Math.round(value ?? fallback), 1), 24)

const pixelImage = definePrimitive({
  name: "pixel-image",
  options: { columns: "number", rows: "number" },
  state: (_options: PixelImageOptions) => ({ revealing: false }),
  api: (context) => {
    let pieces: HTMLElement | undefined

    const settle = () => {
      pieces?.remove()
      pieces = undefined
      context.store.set({ revealing: false })
    }

    context.onDestroy(() => pieces?.remove())

    return {
      settle,
      replay() {
        const root = context.element("root")
        const image = root?.querySelector("img")
        settle()

        if (!root || !image || image.naturalWidth === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
          return
        }

        const { columns, rows } = context.options()
        const box = piecesOf(image.currentSrc, count(columns, 6), count(rows, 4))
        pieces = box
        context.store.set({ revealing: true })
        image.after(box)

        // A replay has pieces of its own, which this one leaves alone.
        const uncover = () => {
          if (pieces === box) {
            settle()
          }
        }

        // The box turns from gray to color last, after every piece is in. Hiding it, or asking for less motion, stops
        // that before its end. There's none at all in a hidden picture.
        const color = box.getAnimations().at(0)

        if (color) {
          color.finished.then(uncover, uncover)
        } else {
          uncover()
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ "data-revealing": state.revealing ? "" : undefined }),
      bind: (el, { api }) => {
        // Also a new picture in the same <img>, or a new <img>. The pieces come after it, and load too.
        const load = (event: Event) => {
          if (event.target === el.querySelector("img")) {
            api.replay()
          }
        }

        if (el.querySelector("img")?.complete === true) {
          api.replay()
        }

        // A load doesn't bubble, but it can be captured on the way in.
        el.addEventListener("load", load, true)

        return () => el.removeEventListener("load", load, true)
      }
    }),
    replay: slot({ press: ({ api }) => api.replay() })
  }),
  agent: { actions: ["replay"] }
})

createParts(pixelImage, {
  root: { tag: "ui-pixel-image", display: "block", api: ["replay"] },
  replay: { tag: "ui-pixel-image-replay", display: "contents", target: wrappedButton }
})

export type { PixelImageOptions }
