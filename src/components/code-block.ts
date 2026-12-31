import { drawTokens } from "./code-tokens.ts"

// Colours, numbers and marks the lines of a code block the page wrote. The text stays the page's own, so copying
// it, or reading `textContent`, gives the code back exactly.

/** Whether `line` is in ranges like "3, 7-9". */
const covers = (ranges: string, line: number) =>
  ranges.split(",").some((range) => {
    const [from = 0, to = from] = range.split("-").map(Number)

    return line >= from && line <= to
  })

const marks = ["highlighted", "added", "removed"]

function span(slot: string, ...children: Array<string | Node>) {
  const el = document.createElement("span")
  el.dataset.slot = slot
  el.append(...children)

  return el
}

/** Draws the lines of the `<pre><code>` in `block` from its text, so running it again changes nothing. */
function drawLines(block: HTMLElement) {
  const code = block.querySelector("pre > code")

  if (!code) {
    return
  }

  const plain = block.hasAttribute("plain")
  const lines = code.textContent.replace(/\n$/, "").split("\n")
  code.replaceChildren(
    ...lines.map((text, index) => {
      const line = span("code-block-line", ...(plain ? [text] : drawTokens(text)), index < lines.length - 1 ? "\n" : "")
      const mark = marks.find((name) => covers(block.getAttribute(name) ?? "", index + 1))

      if (mark !== undefined) {
        line.dataset.mark = mark
      }

      return line
    })
  )
}

if ("customElements" in globalThis && !customElements.get("ui-code-block")) {
  customElements.define(
    "ui-code-block",
    class extends HTMLElement {
      static observedAttributes = ["plain", ...marks]

      // The page can write the code late, or write other code.
      #written = new MutationObserver(() => this.#draw())

      connectedCallback() {
        this.#draw()
      }

      disconnectedCallback() {
        this.#written.disconnect()
      }

      attributeChangedCallback() {
        if (this.isConnected) {
          this.#draw()
        }
      }

      #draw() {
        // Off while drawing, so it reports only what the page writes.
        this.#written.disconnect()
        drawLines(this)
        this.#written.observe(this, { childList: true, characterData: true, subtree: true })
      }
    }
  )
}
