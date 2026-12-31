import { createChange, definePrimitive, elements } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"

// Several versions of one message, one in view, with arrows that wrap and a "2 of 3" count.

type Reason = "item-press" | "imperative"

type MessageBranchOptions = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: ChangeDetails<Reason>) => void
}

type MessageBranchState = {
  /** The version in view; undefined shows the first. */
  value: string | undefined
  /** Every version's value, in page order. */
  versions: Array<string>
}

const shown = (state: MessageBranchState) => Math.max(0, state.versions.indexOf(state.value ?? ""))

const messageBranch = definePrimitive({
  name: "message-branch",
  options: { value: "string", defaultValue: "string", onValueChange: "callback" },
  state: (options: MessageBranchOptions): MessageBranchState => ({
    value: options.defaultValue,
    versions: []
  }),
  api: (context) => {
    const change = createChange(context)

    const step = (by: number, reason: Reason, event?: Event) => {
      const state = context.store.get()
      const { length } = state.versions
      const next = state.versions.at((shown(state) + by) % length)

      if (next !== undefined && length > 1) {
        change("value", next, { reason, event })
      }
    }

    return {
      step,
      previous: () => step(-1, "imperative"),
      next: () => step(1, "imperative"),
      getValue: () => {
        const state = context.store.get()

        return state.versions[shown(state)]
      },
      setValue: (value: string) => change("value", value, { reason: "imperative" }),
      recount: () => context.store.set({ versions: elements(context, "version").map((part) => part.key) }),
      items: () => context.store.get().versions.map((value, index) => ({ value, label: `Version ${index + 1}` }))
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-single": state.versions.length < 2 ? "" : undefined }) }),
    version: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({ hidden: state.versions[shown(state)] === key ? undefined : "" }),
      bind: (_el, { api }) => {
        api.recount()

        return () => queueMicrotask(api.recount)
      }
    }),
    controls: slot({ role: "group", attrs: (state) => ({ hidden: state.versions.length < 2 ? "" : undefined }) }),
    previous: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.step(-1, "item-press", event)
    }),
    next: slot({ attrs: () => ({ type: "button" }), press: ({ api }, event) => api.step(1, "item-press", event) }),
    count: slot({
      attrs: () => ({ "aria-live": "polite" }),
      bind: (el, { store }) => liveText(el, store, (state) => `${shown(state) + 1} of ${state.versions.length}`)
    })
  }),
  agent: { actions: ["previous", "next", "setValue"], items: (api) => api.items() }
})

createParts(messageBranch, {
  root: {
    tag: "ui-message-branch",
    display: "block",
    state: { value: { get: (api) => api.getValue(), set: (api, value: string) => api.setValue(value) } },
    api: ["previous", "next", "getValue", "setValue"]
  },
  version: { tag: "ui-message-branch-version", display: "block" },
  controls: "ui-message-branch-controls",
  previous: { tag: "ui-message-branch-previous", display: "contents", target: wrappedButton },
  next: { tag: "ui-message-branch-next", display: "contents", target: wrappedButton },
  count: "ui-message-branch-count"
})

export { type MessageBranchOptions }
