import { createChange, definePrimitive } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"

// Variables with their values masked. Until they're shown, a value isn't in the page at all, and every mask is as
// long as the next, so it doesn't give the length away. Copying works either way.

type Reason = "press" | "imperative"

type EnvironmentVariablesOptions = {
  /** Each variable's value by its name, set as a property. A name left out isn't set. */
  values?: Record<string, string>
  shown?: boolean
  defaultShown?: boolean
  onShownChange?: (shown: boolean, details: ChangeDetails<Reason>) => void
}

type EnvironmentVariablesState = {
  values: Partial<Record<string, string>>
  shown: boolean
  /** The last copy: which variable, and whether it reached the clipboard. */
  copied: { name: string; done: boolean } | null
}

const environmentVariables = definePrimitive({
  name: "environment-variables",
  options: { values: "value", shown: "boolean", defaultShown: "boolean", onShownChange: "callback" },
  state: (options: EnvironmentVariablesOptions): EnvironmentVariablesState => ({
    values: options.values ?? {},
    shown: options.defaultShown ?? false,
    copied: null
  }),
  sync: (options) => ({ values: options.values ?? {} }),
  api: (context) => {
    const change = createChange(context)

    return {
      isShown: () => context.store.get().shown,
      setShown: (shown: boolean, reason: Reason = "imperative", event?: Event) =>
        change("shown", shown, { reason, event }),
      async copy(name: string) {
        const value = context.store.get().values[name]

        if (value === undefined) {
          return
        }

        let done = true

        try {
          await navigator.clipboard.writeText(value)
        } catch {
          done = false
        }

        context.store.set({ copied: { name, done } })
      }
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-shown": state.shown ? "" : undefined }) }),
    toggle: slot({
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.shown) }),
      press: ({ api }, event) => api.setShown(!api.isShown(), "press", event)
    }),
    value: slot<{ name: string }>({
      props: { name: "string" },
      attrs: (state, { props }) => ({ "data-unset": state.values[props.name] === undefined ? "" : undefined }),
      bind: (el, part) => {
        const write = () => {
          const { shown, values } = part.store.get()
          const value = values[part.props.name]

          if (value === undefined) {
            el.textContent = "Not set"
          } else if (shown) {
            el.textContent = value
          } else {
            const dots = document.createElement("span")
            dots.ariaHidden = "true"
            dots.textContent = "••••••••••••"
            const hidden = document.createElement("span")
            hidden.dataset.srOnly = ""
            hidden.textContent = "Hidden"
            el.replaceChildren(dots, hidden)
          }
        }

        write()
        const renamed = new MutationObserver(write)
        renamed.observe(el, { attributeFilter: ["name"] })
        const unsubscribe = part.store.subscribe(write)

        return () => {
          renamed.disconnect()
          unsubscribe()
        }
      }
    }),
    copy: slot<{ name: string }>({
      props: { name: "string" },
      attrs: (state, { props }) => ({
        type: "button",
        "aria-label": `Copy the value of ${props.name}`,
        disabled: state.values[props.name] === undefined ? "" : undefined
      }),
      press: ({ api, props }) => void api.copy(props.name)
    }),
    status: slot({
      role: "status",
      bind: (el, { store }) =>
        liveText(el, store, ({ copied }) => {
          if (copied === null) {
            return ""
          }

          return copied.done
            ? `Copied ${copied.name}.`
            : `The browser blocked the clipboard, so ${copied.name} wasn't copied.`
        })
    })
  }),
  // An agent never sees, shows or copies a value.
  agent: { actions: [], secret: true }
})

createParts(environmentVariables, {
  root: {
    tag: "ui-environment-variables",
    display: "block",
    state: { shown: { get: (api) => api.isShown(), set: (api, shown: boolean) => api.setShown(shown) } }
  },
  toggle: { tag: "ui-environment-variables-toggle", display: "contents", target: wrappedButton },
  value: "ui-environment-variables-value",
  copy: { tag: "ui-environment-variables-copy", display: "contents", target: wrappedButton },
  status: { tag: "ui-environment-variables-status", display: "block" }
})

export { type EnvironmentVariablesOptions }
