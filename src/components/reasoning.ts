import { definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/web"
import "@ui-sdk/web/collapsible"

// A model's thinking around a `<ui-collapsible>`: open while `streaming`, folded when it ends, unless the reader chose.

type ReasoningOptions = {
  /** Whether the thinking is still coming in. Turning it on again starts a new run, which forgets the reader's choice. */
  streaming?: boolean
}

const reasoning = definePrimitive({
  name: "reasoning",
  options: { streaming: "boolean" },
  state: (options: ReasoningOptions) => ({ streaming: options.streaming ?? false }),
  sync: (options) => ({ streaming: options.streaming ?? false }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ "data-streaming": state.streaming ? "" : undefined }),
      bind: (el, { store }) => {
        const fold = el.querySelector("ui-collapsible")

        if (!fold) {
          return
        }

        let chosen = false
        let { streaming } = store.get()

        if (streaming) {
          fold.open = true
        }

        // Setting `open` fires no event, so every `openchange` is the reader's.
        const choose = () => {
          chosen = true
        }

        fold.addEventListener("openchange", choose)

        const unsubscribe = store.subscribe(() => {
          const next = store.get().streaming

          if (next === streaming) {
            return
          }

          streaming = next

          if (next) {
            chosen = false
          }

          if (!chosen) {
            fold.open = next
          }
        })

        return () => {
          fold.removeEventListener("openchange", choose)
          unsubscribe()
        }
      }
    })
  }),
  agent: { actions: [] }
})

createParts(reasoning, { root: { tag: "ui-reasoning", display: "block" } })

export type { ReasoningOptions }
