import { createChange, definePrimitive } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import "@ui-sdk/web/command"
import { liveText } from "./live-text.ts"

// Picks the microphone a recording will use. The list follows the hardware, and the browser is only asked for access
// when people press for it. The page wraps it around a `ui-popover` that holds a `ui-command`.

type Reason = "item-press" | "imperative"

type Problem = "refused" | "missing" | "busy" | "unsupported"

type Microphone = { deviceId: string; label: string }

type MicSelectorOptions = {
  /** The chosen microphone's `deviceId`: record with `getUserMedia({ audio: { deviceId: { exact: value } } })`. */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: ChangeDetails<Reason>) => void
}

type MicSelectorState = {
  value: string | undefined
  /** The browser hides the names until the page may use the microphone. */
  access: "hidden" | "asking" | "granted" | Problem
  microphones: Array<Microphone>
}

const notices = {
  hidden: "Your browser hides the names of your microphones until you allow this page to use them.",
  asking: "Your browser is asking whether this page may use the microphone.",
  refused: "This page isn't allowed to use the microphone. Allow it in your browser's site settings, then try again.",
  missing: "No microphone was found. Plug one in and it will show up here.",
  busy: "The microphone couldn't be opened. Another app may be using it.",
  unsupported: "This browser can't list microphones.",
  granted: ""
}

const askLabel = (access: MicSelectorState["access"]) => {
  if (access === "asking") {
    return "Waiting for your browser"
  }

  return access === "hidden" ? "Allow microphone" : "Try again"
}

const problemOf = (name: string): Problem => {
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "refused"
  }

  return name === "NotFoundError" ? "missing" : "busy"
}

/** `Yeti Microphone (046d:0ab7)` as its name and its USB id. */
const nameOf = (label: string) => {
  const [, name = label, id = ""] = /^(.*?)\s*(\([\da-f]{4}:[\da-f]{4}\))$/i.exec(label) ?? []

  return { name, id }
}

const span = (text: string, slot: string) => {
  const el = document.createElement("span")
  el.dataset.slot = slot
  el.textContent = text

  return el
}

const micSelector = definePrimitive({
  name: "mic-selector",
  options: { value: "string", defaultValue: "string", onValueChange: "callback" },
  state: (options: MicSelectorOptions): MicSelectorState => ({
    value: options.defaultValue,
    access: "hidden",
    microphones: []
  }),
  api: (context) => {
    const change = createChange(context)

    /** `asked` says the browser has just answered, so a name still missing means there is no microphone. */
    const list = async (asked = false) => {
      const devices = await navigator.mediaDevices.enumerateDevices()
      const inputs = devices.filter(({ kind }) => kind === "audioinput")
      const microphones = inputs.filter(({ label }) => label !== "")
      const { access } = context.store.get()

      if (microphones.length > 0) {
        context.store.set({ access: "granted", microphones })
      } else if (access === "granted" || asked) {
        context.store.set({ access: "missing", microphones })
      }
      // One was plugged in, still unnamed: offer to ask again.
      else if (access === "missing" && inputs.length > 0) {
        context.store.set({ access: "hidden", microphones })
      }
    }

    const refresh = () => void list().catch(() => context.store.set({ access: "busy" }))

    return {
      getValue: () => context.store.get().value,
      setValue: (value: string, reason: Reason = "imperative", event?: Event) =>
        change("value", value, { reason, event }),
      microphones: () => context.store.get().microphones,
      /** Shows the browser's prompt. The microphone it opens is closed at once: only the names are wanted. */
      async allow() {
        if (context.store.get().access === "asking") {
          return
        }

        context.store.set({ access: "asking" })

        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

          try {
            await list(true)
            // The button leaves as the list comes, so focus goes to the search.
            context.element("list")?.querySelector("input")?.focus()
          } finally {
            for (const track of stream.getTracks()) {
              track.stop()
            }
          }
        } catch (error) {
          context.store.set({ access: problemOf(error instanceof DOMException ? error.name : "") })
        }
      },
      watch() {
        // A page without HTTPS has none.
        if (!("mediaDevices" in navigator)) {
          context.store.set({ access: "unsupported" })

          return
        }

        const media: MediaDevices = navigator.mediaDevices
        refresh()
        media.addEventListener("devicechange", refresh)

        return () => media.removeEventListener("devicechange", refresh)
      }
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-access": state.access }), bind: (_el, { api }) => api.watch() }),
    /** The chosen microphone's name. It keeps the page's own words until there is one. */
    value: slot({
      bind: (el, { store }) => {
        const placeholder = el.textContent

        const write = () => {
          const { microphones, value } = store.get()
          const chosen = microphones.find(({ deviceId }) => deviceId === value)
          el.textContent = chosen ? nameOf(chosen.label).name : placeholder
          el.toggleAttribute("data-placeholder", !chosen)
        }

        write()
        const unsubscribe = store.subscribe(write)

        return () => {
          unsubscribe()
          el.textContent = placeholder
        }
      }
    }),
    access: slot({ attrs: (state) => ({ hidden: state.access === "granted" ? "" : undefined }) }),
    notice: slot({
      role: "status",
      bind: (el, { store }) => liveText(el, store, ({ access }) => notices[access])
    }),
    allow: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.access === "asking" ? "true" : undefined,
        hidden: state.access === "unsupported" ? "" : undefined
      }),
      press: ({ api }) => void api.allow(),
      bind: (el, { store }) => liveText(el, store, ({ access }) => askLabel(access))
    }),
    /** Around the page's `ui-command`: it fills its list, and picks what it runs. */
    list: slot({
      attrs: (state) => ({ hidden: state.access === "granted" ? undefined : "" }),
      bind: (el, { api, store }) => {
        const command = el.querySelector("ui-command")
        const items = el.querySelector("ui-command-list")

        if (!command || !items) {
          return
        }

        const pick = (event: CustomEvent<{ value: string }>) => {
          api.setValue(event.detail.value, "item-press", event)
          const popover = el.closest<HTMLElement & { open: boolean }>("ui-popover")

          if (popover) {
            popover.open = false
          }

          // The next opening shows them all again.
          command.query = ""
        }

        let drawn: Array<Microphone> | undefined

        const write = () => {
          const { microphones, value } = store.get()

          if (drawn !== microphones) {
            drawn = microphones
            items.replaceChildren(
              ...microphones.map(({ deviceId, label }) => {
                const item = document.createElement("ui-command-item")
                item.setAttribute("value", deviceId)
                item.setAttribute("label", label)
                const { id, name } = nameOf(label)
                item.append(span(name, "mic-selector-name"), span(id, "mic-selector-id"))

                return item
              })
            )
          }

          for (const item of items.children) {
            if (item.getAttribute("value") === value) {
              item.setAttribute("aria-current", "true")
            } else {
              item.removeAttribute("aria-current")
            }
          }
        }

        write()
        const unsubscribe = store.subscribe(write)
        command.addEventListener("action", pick)

        return () => {
          unsubscribe()
          command.removeEventListener("action", pick)
        }
      }
    })
  }),
  agent: {
    actions: ["setValue"],
    items: (api) => api.microphones().map(({ deviceId, label }) => ({ value: deviceId, label }))
  }
})

createParts(micSelector, {
  root: {
    tag: "ui-mic-selector",
    display: "block",
    state: { value: { get: (api) => api.getValue(), set: (api, value: string) => api.setValue(value) } },
    api: ["getValue", "setValue", "microphones"]
  },
  value: "ui-mic-selector-value",
  access: { tag: "ui-mic-selector-access", display: "block" },
  notice: { tag: "ui-mic-selector-notice", display: "block" },
  allow: { tag: "ui-mic-selector-allow", display: "contents", target: wrappedButton },
  list: { tag: "ui-mic-selector-list", display: "block" }
})

export { type MicSelectorOptions, type Microphone }
