import { createChange, definePrimitive, elements } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

type Reason = "item-press" | "imperative"

type PinListOptions = {
  /** The pinned items' `value`s, in order. `preventDefault()` on the event refuses a pin. */
  onValueChange?: (value: Array<string>, details: ChangeDetails<Reason> & { item?: string }) => void
}

type PinListState = { value: Array<string> }

const pinList = definePrimitive({
  name: "pin-list",
  options: { onValueChange: "callback" },
  // The markup says what starts out pinned, so the element fills this in when it connects.
  state: (_options: PinListOptions): PinListState => ({ value: [] }),
  api: (context) => {
    const change = createChange(context)
    const get = () => context.store.get().value

    return {
      getValue: get,
      setValue: (value: Array<string>) => change("value", value, { reason: "imperative" }),
      read: (value: Array<string>) => context.store.set({ value }),
      toggle(item: string, event?: Event) {
        const value = get().includes(item) ? get().filter((other) => other !== item) : [...get(), item]
        change("value", value, { reason: event ? "item-press" : "imperative", event, item })
      },
      items: () => elements(context, "item").map(({ el, key }) => ({ value: key, label: el.textContent.trim() }))
    }
  },
  slots: (slot) => ({
    root: slot({}),
    group: slot<{ pinned?: boolean }>({ props: { pinned: "boolean" }, role: "list" }),
    item: slot<{ value: string }>({
      props: { value: "string" },
      role: "listitem",
      attrs: (state, { key }) => ({ "data-pinned": state.value.includes(key) ? "" : undefined })
    }),
    toggle: slot<{ value: string }>({
      props: { value: { kind: "string", from: "item", required: true } },
      attrs: (state, { key }) => ({ type: "button", "aria-pressed": String(state.value.includes(key)) }),
      press: ({ api, key }, event) => api.toggle(key, event)
    })
  }),
  agent: { actions: ["toggle", "setValue"], items: (api) => api.items() }
})

const keyOf = (item: Element) => item.getAttribute("value") ?? ""

createParts(pinList, {
  root: {
    tag: "ui-pin-list",
    display: "block",
    state: { value: { get: (api) => api.getValue(), set: (api, value: Array<string>) => api.setValue(value) } },
    api: ["getValue", "setValue", "toggle"],
    render(el, { api, subscribe }) {
      const group = (selector: string) => el.querySelector(`ui-pin-list-group${selector}`)
      const rows = () => [...el.querySelectorAll("ui-pin-list-item")]
      // In the page's first order, which a row goes back to when it's unpinned.
      let items = rows()
      const pinned = group("[pinned]")
      const rest = group(":not([pinned])")

      if (!pinned || !rest) {
        return
      }

      const pinnedKeys = (among: Array<Element>) =>
        among.flatMap((item) => (pinned.contains(item) ? [keyOf(item)] : []))

      api.read(pinnedKeys(items))

      // Rows the page adds or removes. The moves below do neither.
      const observer = new MutationObserver(() => {
        const now = rows()
        const added = now.filter((item) => !items.includes(item))
        const gone = new Set(items.filter((item) => !now.includes(item)).map((item) => keyOf(item)))
        items = items.filter((item) => now.includes(item))

        for (const item of added) {
          const above = item.previousElementSibling
          items.splice(above ? items.indexOf(above) + 1 : 0, 0, item)
        }

        if (added.length || gone.size) {
          api.read([...api.getValue().filter((key) => !gone.has(key)), ...pinnedKeys(added)])
        }
      })

      observer.observe(el, { childList: true, subtree: true })

      const unsubscribe = subscribe(() => {
        const value = api.getValue()
        const before = items.map((item) => item.getBoundingClientRect())
        const focused = el.ownerDocument.activeElement
        pinned.append(...value.flatMap((key) => items.filter((item) => keyOf(item) === key)))
        rest.append(...items.filter((item) => !value.includes(keyOf(item))))

        if (focused instanceof HTMLElement && el.contains(focused)) {
          focused.focus()
        }

        if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
          return
        }

        items.forEach((item, index) => {
          const from = before[index]
          const to = item.getBoundingClientRect()

          if (from.top !== to.top) {
            item.animate([{ translate: `0 ${from.top - to.top}px` }, { translate: "0 0" }], {
              duration: 250,
              easing: "ease-out"
            })
          }
        })
      })

      return () => {
        observer.disconnect()
        unsubscribe()
      }
    }
  },
  group: { tag: "ui-pin-list-group", display: "block" },
  item: { tag: "ui-pin-list-item", display: "block" },
  toggle: { tag: "ui-pin-list-toggle", target: wrappedButton, display: "contents" }
})

export { type PinListOptions }
