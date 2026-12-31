import { bindLayer, createChange, definePrimitive } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

// A bar over the bottom of the page. The page puts a ui-toolbar in it and says when it's open.

type Reason = "escape-key" | "close-press" | "imperative"

type ActionBarOptions = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, details: ChangeDetails<Reason>) => void
}

const actionBar = definePrimitive({
  name: "action-bar",
  options: { open: "boolean", defaultOpen: "boolean", onOpenChange: "callback" },
  state: (options: ActionBarOptions) => ({ open: options.defaultOpen ?? false }),
  api: (context) => {
    const change = createChange(context)

    return {
      isOpen: () => context.store.get().open,
      setOpen: (open: boolean, reason: Reason = "imperative", event?: Event) => change("open", open, { reason, event }),
      close: () => change("open", false, { reason: "imperative" })
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ hidden: state.open ? undefined : "" }),
      bind: (el, { api, store }) => {
        let release: (() => void) | undefined
        let cameFrom: HTMLElement | undefined

        const entered = ({ relatedTarget }: FocusEvent) => {
          if (relatedTarget instanceof HTMLElement && !el.contains(relatedTarget)) {
            cameFrom = relatedTarget
          }
        }

        const follow = () => {
          const { open } = store.get()

          if (open && !release) {
            release = bindLayer(el, {
              topLayer: true,
              onDismiss: (reason, event) => {
                if (reason === "escape-key") {
                  api.setOpen(false, reason, event)
                }
              }
            })
          } else if (!open && release) {
            const held = el.contains(document.activeElement)
            release()
            release = undefined

            if (held) {
              cameFrom?.focus({ preventScroll: true })
            }
          }
        }

        el.addEventListener("focusin", entered)
        follow()
        const unsubscribe = store.subscribe(follow)

        return () => {
          unsubscribe()
          el.removeEventListener("focusin", entered)
          release?.()
        }
      }
    }),
    close: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.setOpen(false, "close-press", event)
    })
  }),
  agent: { actions: ["close"] }
})

createParts(actionBar, {
  root: {
    tag: "ui-action-bar",
    display: "block",
    state: { open: { get: (api) => api.isOpen(), set: (api, open: boolean) => void api.setOpen(open) } },
    api: ["isOpen", "setOpen", "close"]
  },
  close: { tag: "ui-action-bar-close", target: wrappedButton, display: "contents" }
})

export { type ActionBarOptions }
