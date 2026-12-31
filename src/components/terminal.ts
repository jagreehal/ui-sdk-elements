import { createStickToBottom, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/web"

// A command's output, scrolled to its newest line until the reader scrolls up.

const terminal = definePrimitive({
  name: "terminal",
  state: () => ({}),
  api: () => {
    const output = createStickToBottom()

    return { output, scrollToEnd: () => output.scrollToBottom() }
  },
  slots: (slot) => ({
    root: slot({
      role: "region",
      attrs: () => ({ tabindex: "0", dir: "ltr" }),
      bind: (el, { api }) => {
        const disconnect = api.output.connect(el)

        // Emptied output is a new run, so it follows again even if the reader had scrolled up.
        const emptied = new MutationObserver(() => {
          if (el.textContent.trim() === "") {
            api.scrollToEnd()
          }
        })

        emptied.observe(el, { childList: true, characterData: true, subtree: true })

        return () => {
          emptied.disconnect()
          disconnect()
        }
      }
    })
  }),
  agent: { actions: ["scrollToEnd"] }
})

createParts(terminal, { root: { tag: "ui-terminal", display: "block", api: ["scrollToEnd"] } })
