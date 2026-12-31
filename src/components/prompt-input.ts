import { definePrimitive, dispatch, isComposing } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton, wrappedChild } from "@ui-sdk/web"
import { liveLabel } from "./live-text.ts"

// The box where people write to an agent, around a native form. Listen for the form's own `submit`, and call
// `form.reset()` once it's sent. Files come from a `<ui-file-input>` inside.

type PromptInputOptions = {
  /** Whether a reply is coming in. The send button stops it, and nothing is sent meanwhile. */
  streaming?: boolean
  /** The send button's name while it stops the reply: "Stop" by default. */
  stopLabel?: string
  onStop?: (value: null, details: ChangeDetails<"press" | "imperative">) => void
}

const promptInput = definePrimitive({
  name: "prompt-input",
  options: { streaming: "boolean", stopLabel: "string", onStop: "callback" },
  state: (options: PromptInputOptions) => ({
    streaming: options.streaming ?? false,
    stopLabel: options.stopLabel ?? "Stop"
  }),
  sync: (options) => ({ streaming: options.streaming ?? false, stopLabel: options.stopLabel ?? "Stop" }),
  api: (context) => ({
    /** Submits the form around the text, unless it's blank or a reply is coming in. */
    send: () => context.element("root")?.querySelector("form")?.requestSubmit(),
    stop(event?: Event) {
      if (context.store.get().streaming) {
        dispatch(context, "onStop", null, { reason: event ? "press" : "imperative", event })
      }
    }
  }),
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ "data-streaming": state.streaming ? "" : undefined }),
      bind: (el, { store }) => {
        // Capturing, so a refused submit never reaches the page's own listener on the form.
        const guard = (event: Event) => {
          const field = el.querySelector("textarea")
          const blank = (field?.value ?? "").trim() === "" && !el.querySelector("ui-file-input-item")

          if (!blank && !store.get().streaming) {
            return
          }

          event.preventDefault()
          event.stopImmediatePropagation()
          field?.focus()
        }

        el.addEventListener("submit", guard, true)

        return () => el.removeEventListener("submit", guard, true)
      }
    }),
    field: slot({
      attrs: () => ({ enterkeyhint: "send" }),
      on: {
        keydown: (event, { api }) => {
          if (event.key !== "Enter" || event.shiftKey || isComposing(event)) {
            return
          }

          event.preventDefault()
          api.send()
        }
      }
    }),
    submit: slot({
      attrs: (state) => ({
        "data-streaming": state.streaming ? "" : undefined
      }),
      bind: (el, { store }) => liveLabel(el, store, (state) => (state.streaming ? state.stopLabel : null)),
      press: ({ api, store }, event) => {
        // A native submit button: only Stop needs a handler.
        if (!store.get().streaming) {
          return
        }

        event?.preventDefault()
        api.stop(event)
      }
    })
  }),
  agent: { actions: ["send", "stop"] }
})

createParts(promptInput, {
  root: { tag: "ui-prompt-input", display: "block", api: ["send", "stop"] },
  field: { tag: "ui-prompt-input-field", target: wrappedChild("textarea"), display: "contents" },
  submit: { tag: "ui-prompt-input-submit", target: wrappedButton, display: "contents" }
})

export type { PromptInputOptions }
