import { createChange, createTransfer, definePrimitive, elements } from "@ui-sdk/core"
import type { ChangeDetails, TransferDraft, TransferLists, TransferReason } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { holdSelection } from "./hold-selection"

// Items people move between groups, shared by ui-kanban and ui-list. The page's markup holds the items: a move puts
// the same elements somewhere else, and what the page adds or removes is picked up.

type SortableGroupsOptions = {
  /** Fires once per drop, before it takes. `preventDefault()` on the event puts the item back. */
  onValueChange?: (
    value: TransferLists,
    details: ChangeDetails<TransferReason> & { key: string; from: string; to: string; index: number }
  ) => void
}

type SortableGroupsState = {
  /** Every group's items, in order, by their `value`s. */
  value: TransferLists
  moving: TransferDraft | null
}

const sameLists = (a: TransferLists, b: TransferLists) => JSON.stringify(a) === JSON.stringify(b)

/** The lists the page shows, but with a moving item back where `value` has it. */
const atRest = (shown: TransferLists, value: TransferLists, key: string) => {
  const lists = Object.fromEntries(
    Object.entries(shown).map(([group, keys]) => [group, keys.filter((other) => other !== key)])
  )

  const from = Object.keys(value).find((group) => value[group].includes(key))

  if (from !== undefined && from in lists && !sameLists(lists, shown)) {
    lists[from].splice(value[from].indexOf(key), 0, key)
  }

  return lists
}

const keyOf = (part: Element) => part.getAttribute("value") ?? ""

/** Defines `ui-<name>` with its `-group`, `-item` and `-handle` parts. */
function defineSortableGroups(name: string): void {
  const tags = { group: `ui-${name}-group`, item: `ui-${name}-item`, handle: `ui-${name}-handle` }

  const itemsIn = (group: Element) => [...group.querySelectorAll(tags.item)]

  const primitive = definePrimitive({
    name,
    options: { onValueChange: "callback" },
    state: (_options: SortableGroupsOptions): SortableGroupsState => ({ value: {}, moving: null }),
    api: (context) => {
      const change = createChange(context)

      const transfer = createTransfer<SortableGroupsState>(context, {
        key: "value",
        draft: "moving",
        set: (value, details) => change("value", value, details),
        listLabel: (key) => context.element("group", key)?.getAttribute("aria-label") ?? undefined
      })

      return {
        transfer,
        getValue: () => context.store.get().value,
        /** Takes the items the page has now. */
        read(now: TransferLists) {
          const { value, moving } = context.store.get()
          const next = moving ? atRest(now, value, moving.key) : now

          if (!sameLists(value, next)) {
            context.store.set({ value: next })
          }
        },
        /** Moves an item to a place in a group, counted from 0. */
        move: (item: string, group: string, index = 0) => transfer.move(item, group, index),
        items: () => elements(context, "item").map(({ el, key }) => ({ value: key, label: el.textContent.trim() }))
      }
    },
    slots: (slot) => ({
      root: slot({}),
      group: slot<{ value: string }>({
        props: { value: "string" },
        role: "list",
        attrs: (state, { api, key }) => ({
          "data-drop-target":
            state.moving && api.transfer.lists(state)[key]?.includes(state.moving.key) ? "" : undefined
        }),
        bind: (el, { api, key }) => api.transfer.bindList(el, key)
      }),
      item: slot<{ value: string }>({
        props: { value: "string" },
        role: "listitem",
        attrs: (state, { api, key }) => ({
          "data-moving": api.transfer.moving(state, key) ? "" : undefined,
          "data-dragging": api.transfer.dragging(state, key) ? "" : undefined
        }),
        on: {
          pointerdown: (event, { api, key }) => {
            const control =
              event.target instanceof Element ? event.target.closest("a, button, input, select, textarea") : null

            const handle = control?.matches(`[data-slot="${name}-handle"]`) === true

            // A finger on the rest of the item scrolls the page; the item's own controls keep their presses.
            if (handle || (!control && event.pointerType !== "touch")) {
              holdSelection(event)
              api.transfer.pointerdown(event, key)
            }
          }
        },
        bind: (el, { api, key }) => api.transfer.bindItem(el, key)
      }),
      handle: slot<{ value: string }>({
        props: { value: { kind: "string", from: "item", required: true } },
        attrs: (state, { api, key }) => ({
          type: "button",
          "aria-pressed": String(api.transfer.moving(state, key))
        }),
        on: { keydown: (event, { api, key }) => void api.transfer.keydown(event, key) }
      })
    }),
    agent: { actions: ["move"], items: (api) => api.items() }
  })

  createParts(primitive, {
    root: {
      tag: `ui-${name}`,
      display: "block",
      api: ["getValue", "move"],
      render(el, instance) {
        const { api } = instance
        const groups = () => [...el.querySelectorAll(tags.group)]

        const read = () => {
          api.read(
            Object.fromEntries(groups().map((group) => [keyOf(group), itemsIn(group).map((item) => keyOf(item))]))
          )
        }

        const arrange = () => {
          const lists = api.transfer.lists(instance.get())
          const items = new Map([...el.querySelectorAll(tags.item)].map((item) => [keyOf(item), item]))

          for (const group of groups()) {
            lists[keyOf(group)]?.forEach((key, index) => {
              const item = items.get(key)
              const there = itemsIn(group).at(index)

              if (item && item !== there) {
                group.insertBefore(item, there ?? null)
              }
            })
          }
        }

        read()
        const observer = new MutationObserver(read)
        observer.observe(el, { childList: true, subtree: true })
        const unsubscribe = instance.subscribe(arrange)

        return () => {
          observer.disconnect()
          // While `arrange` still hears it, so an item held when the board leaves the page isn't left where it hovered.
          api.transfer.cancel()
          unsubscribe()
        }
      }
    },
    group: { tag: tags.group, display: "block" },
    item: { tag: tags.item, display: "block" },
    handle: { tag: tags.handle, target: wrappedButton, display: "contents" }
  })
}

export { defineSortableGroups, type SortableGroupsOptions }
