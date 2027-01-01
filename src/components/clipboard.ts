import { definePrimitive } from "@ui-sdk/core"
import { createParts, wrappedButton, wrappedChild } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"

// Text with a button that copies it, and says whether that worked. The page writes the label, the read-only
// input and the button, so without the script the text can still be selected.

type Outcome = "idle" | "copied" | "failed"

type ClipboardOptions = {
  /** Runs once the text is on the clipboard. */
  onCopied?: (value: string) => void
}

type ClipboardState = { outcome: Outcome }

const clipboard = definePrimitive({
  name: "clipboard",
  options: { onCopied: "callback" },
  state: (_options: ClipboardOptions): ClipboardState => ({ outcome: "idle" }),
  api: (context) => {
    let attempt = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    context.onDestroy(() => {
      attempt++
      clearTimeout(timer)
    })

    const field = () => {
      const input = context.element("value")

      if (input instanceof HTMLInputElement) {
        return input
      }

      throw new Error("ui-clipboard needs a ui-clipboard-value around an input")
    }

    return {
      /** Copies the text. False when the browser refused; the text is then selected to copy by hand. */
      async copy() {
        const input = field()
        const { value } = input
        const mine = ++attempt
        clearTimeout(timer)

        try {
          await navigator.clipboard.writeText(value)
        } catch {
          // Only the latest press may speak.
          if (mine !== attempt) {
            return false
          }

          context.store.set({ outcome: "failed" })
          input.focus()
          input.select()

          return false
        }

        if (mine !== attempt) {
          return true
        }

        context.store.set({ outcome: "copied" })
        context.options().onCopied?.(value)
        timer = setTimeout(() => context.store.set({ outcome: "idle" }), 3000)

        return true
      }
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-outcome": state.outcome }) }),
    value: slot({
      bind: (el) => {
        if (!(el instanceof HTMLInputElement)) {
          return
        }

        const select = () => el.select()

        // A click puts the caret down after `focus`, and Safari does so after `click` too.
        const reselect = () => {
          requestAnimationFrame(() => {
            if (el.selectionStart === el.selectionEnd) {
              el.select()
            }
          })
        }

        el.addEventListener("focus", select)
        el.addEventListener("click", reselect)

        return () => {
          el.removeEventListener("focus", select)
          el.removeEventListener("click", reselect)
        }
      }
    }),
    button: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => void api.copy()
    }),
    status: slot<{ copied?: string; failed?: string }>({
      props: { copied: "string", failed: "string" },
      role: "status",
      bind: (el, { props, store }) =>
        liveText(
          el,
          store,
          ({ outcome }) =>
            ({
              idle: "",
              copied: props.copied ?? "Copied.",
              failed:
                props.failed ??
                "Your browser didn't allow the copy. The text is selected: press Ctrl+C, or ⌘C on a Mac."
            })[outcome]
        )
    })
  }),
  agent: { actions: ["copy"] }
})

createParts(clipboard, {
  root: { tag: "ui-clipboard", display: "block", api: ["copy"] },
  value: { tag: "ui-clipboard-value", target: wrappedChild("input"), display: "contents" },
  button: { tag: "ui-clipboard-button", target: wrappedButton, display: "contents" },
  status: { tag: "ui-clipboard-status", display: "block" }
})

export { type ClipboardOptions }
