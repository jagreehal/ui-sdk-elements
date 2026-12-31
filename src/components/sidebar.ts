import { bindLayer, createChange, definePrimitive, idPart } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

type Reason = "trigger-press" | "shortcut" | "imperative"

type SidebarOptions = {
  /** Unfolded, on a wide screen. On by default. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, details: ChangeDetails<Reason>) => void
  /** The sections showing their pages. */
  value?: Array<string>
  defaultValue?: Array<string>
  onValueChange?: (value: Array<string>, details: ChangeDetails<Reason>) => void
}

type SidebarState = {
  open: boolean
  value: Array<string>
  /** Below 768 pixels the panel is a sheet over the page: `phone` while it's away, `sheet` while it shows. */
  view: "wide" | "phone" | "sheet"
}

const folded = (state: SidebarState) => state.view === "wide" && !state.open

const isOpen = (state: SidebarState) => (state.view === "wide" ? state.open : state.view === "sheet")

const sidebar = definePrimitive({
  name: "sidebar",
  options: {
    open: "boolean",
    defaultOpen: "boolean",
    onOpenChange: "callback",
    value: "list",
    defaultValue: "list",
    onValueChange: "callback"
  },
  state: (options: SidebarOptions): SidebarState => ({
    open: options.defaultOpen ?? true,
    value: options.defaultValue ?? [],
    view: "wide"
  }),
  api: (context) => {
    const change = createChange(context)
    const { store } = context

    const setOpen = (open: boolean, reason: Reason = "imperative", event?: Event) =>
      store.get().view === "wide"
        ? change("open", open, { reason, event })
        : store.set({ view: open ? "sheet" : "phone" })

    return {
      isOpen: () => isOpen(store.get()),
      setOpen: (open: boolean) => setOpen(open),
      toggle: (reason: Reason = "imperative", event?: Event) => setOpen(!isOpen(store.get()), reason, event),
      setPhone: (phone: boolean) => store.set({ view: phone ? "phone" : "wide" }),
      closeSheet: () => {
        if (store.get().view === "sheet") {
          store.set({ view: "phone" })
        }
      },
      getValue: () => store.get().value,
      setValue: (value: Array<string>) => change("value", value, { reason: "imperative" }),
      toggleSection(section: string, event?: Event) {
        const state = store.get()
        const others = state.value.filter((other) => other !== section)
        const details = { reason: "trigger-press", event } as const
        // Folded, a section has no room for its pages, so its icon opens the sidebar at it.
        const show = folded(state) || others.length === state.value.length

        if (folded(state)) {
          change("open", true, details)
        }

        change("value", show ? [...others, section] : others, details)
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        "data-folded": folded(state) ? "" : undefined,
        "data-sheet": state.view === "sheet" ? "" : undefined
      }),
      bind: (el, { api, store }) => {
        const off = new AbortController()
        const phones = matchMedia("(max-width: 767px)")
        phones.addEventListener("change", () => api.setPhone(phones.matches), { signal: off.signal })
        api.setPhone(phones.matches)
        el.ownerDocument.addEventListener(
          "keydown",
          (event) => {
            const b =
              event.key.toLowerCase() === "b" && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey

            // In an editor it's the browser's, for bold.
            const editor = event.target instanceof HTMLElement && event.target.isContentEditable

            if (!b || editor || event.repeat || event.defaultPrevented) {
              return
            }

            event.preventDefault()
            api.toggle("shortcut", event)
          },
          { signal: off.signal }
        )

        // A row's tooltip names its icon, so it has nothing to add beside the row's own text.
        const quiet = () => {
          for (const tooltip of el.querySelectorAll('[data-slot="sidebar-panel"] ui-tooltip')) {
            tooltip.toggleAttribute("disabled", !folded(store.get()))
          }
        }

        quiet()
        const unsubscribe = store.subscribe(quiet)

        return () => {
          off.abort()
          unsubscribe()
        }
      }
    }),
    panel: slot({
      role: (state) => (state.view === "sheet" ? "dialog" : "complementary"),
      roles: ["dialog", "complementary"],
      attrs: (state, { id }) => ({
        id: `${id}-panel`,
        "aria-modal": state.view === "sheet" ? "true" : undefined,
        inert: state.view === "phone" ? "" : undefined
      }),
      bind: (el, { api, store }) => {
        let leave: (() => void) | undefined

        const follow = () => {
          const sheet = store.get().view === "sheet"

          if (sheet === (leave !== undefined)) {
            return
          }

          if (!sheet) {
            leave?.()
            leave = undefined

            return
          }

          const before = el.ownerDocument.activeElement
          // A layer, so a menu or a combobox opened from inside takes Escape first.
          const drop = bindLayer(el, { modal: true, onDismiss: api.closeSheet })
          // Once the attributes of this change are written: until then the panel is inert.
          queueMicrotask(() =>
            el.querySelector<HTMLElement>('[data-slot="sidebar-close"]')?.focus({ preventScroll: true })
          )
          leave = () => {
            drop()
            queueMicrotask(() => before instanceof HTMLElement && before.focus({ preventScroll: true }))
          }
        }

        const unsubscribe = store.subscribe(follow)

        // The page is behind the sheet, so choosing one puts the sheet away. A router prevents the click's default,
        // which `on` would take as handled.
        const choose = (event: Event) => {
          if (event.target instanceof Element && event.target.closest("a[href]")) {
            api.closeSheet()
          }
        }

        el.addEventListener("click", choose)

        return () => {
          el.removeEventListener("click", choose)
          unsubscribe()
          leave?.()
        }
      }
    }),
    trigger: slot({
      attrs: (state, { id }) => ({
        type: "button",
        "aria-controls": `${id}-panel`,
        "aria-expanded": String(isOpen(state))
      }),
      press: ({ api }, event) => api.toggle("trigger-press", event)
    }),
    close: slot({
      attrs: (state) => ({ type: "button", hidden: state.view === "sheet" ? undefined : "" }),
      press: ({ api }) => api.closeSheet()
    }),
    main: slot({ attrs: (state) => ({ inert: state.view === "sheet" ? "" : undefined }) }),
    "section-trigger": slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        type: "button",
        "aria-controls": `${id}-section-${idPart(key)}`,
        "aria-expanded": String(!folded(state) && state.value.includes(key))
      }),
      press: ({ api, key }, event) => api.toggleSection(key, event)
    }),
    section: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        id: `${id}-section-${idPart(key)}`,
        hidden: !folded(state) && state.value.includes(key) ? undefined : ""
      })
    })
  }),
  agent: { actions: ["setOpen", "setValue"] }
})

createParts(sidebar, {
  root: {
    tag: "ui-sidebar",
    display: "block",
    defaults: { defaultOpen: true },
    state: {
      open: { get: (api) => api.isOpen(), set: (api, open: boolean) => api.setOpen(open) },
      value: { get: (api) => api.getValue(), set: (api, value: Array<string>) => api.setValue(value) }
    },
    api: ["isOpen", "setOpen", "toggle", "getValue", "setValue"]
  },
  panel: { tag: "ui-sidebar-panel", display: "block" },
  trigger: { tag: "ui-sidebar-trigger", target: wrappedButton, display: "contents" },
  close: { tag: "ui-sidebar-close", target: wrappedButton, display: "contents" },
  main: { tag: "ui-sidebar-main", display: "block" },
  "section-trigger": { tag: "ui-sidebar-section-trigger", target: wrappedButton, display: "contents" },
  section: { tag: "ui-sidebar-section", display: "block" }
})

export { type SidebarOptions }
