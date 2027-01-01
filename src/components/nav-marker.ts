import { createChange, definePrimitive, elements, isRTL } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { moveFocus } from "./move-focus.ts"

// A nav whose marker slides to the chosen item, shared by ui-menu-dock and ui-limelight-nav. Every item stays in the
// Tab order, as links in a nav do, and the arrow keys move between them too.

type Reason = "item-press" | "imperative"

type NavMarkerOptions = {
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null, details: ChangeDetails<Reason>) => void
  orientation?: "horizontal" | "vertical"
}

type NavMarkerState = { value: string | null; orientation: "horizontal" | "vertical" }

/** Defines `ui-<name>` and `ui-<name>-item`. The theme draws the marker from `--at` and `--count` on the root. */
function defineNavMarker(name: string): void {
  const primitive = definePrimitive({
    name,
    options: { value: "string", defaultValue: "string", onValueChange: "callback", orientation: "string" },
    state: (options: NavMarkerOptions): NavMarkerState => ({
      value: options.defaultValue ?? null,
      orientation: options.orientation ?? "horizontal"
    }),
    sync: ({ orientation = "horizontal" }) => ({ orientation }),
    api: (context) => {
      const change = createChange(context)

      return {
        getValue: () => context.store.get().value,
        setValue: (value: string | null) => change("value", value, { reason: "imperative" }),
        choose: (value: string, event?: Event) => change("value", value, { reason: "item-press", event }),
        items: () => elements(context, "item").map(({ el, key }) => ({ value: key, label: el.textContent.trim() })),
        moveFocus(event: KeyboardEvent) {
          const items = elements(context, "item").flatMap(({ el }) => (el.matches(":disabled") ? [] : [el]))

          const across = isRTL(items[0])
            ? (["ArrowRight", "ArrowLeft"] as const)
            : (["ArrowLeft", "ArrowRight"] as const)

          moveFocus(event, items, context.store.get().orientation === "vertical" ? ["ArrowUp", "ArrowDown"] : across)
        }
      }
    },
    slots: (slot) => ({
      root: slot({ role: "navigation", attrs: (state) => ({ "data-orientation": state.orientation }) }),
      item: slot<{ value: string }>({
        props: { value: "string" },
        attrs: (state, { key }) => ({ "aria-current": state.value === key ? "page" : undefined }),
        press: ({ api, key }, event) => {
          // A click with a modifier is the browser's, for a new tab.
          if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey || event.shiftKey)) {
            return
          }

          api.choose(key, event)
        },
        on: { keydown: (event, { api }) => api.moveFocus(event) }
      })
    }),
    agent: { actions: ["setValue"], items: (api) => api.items() }
  })

  createParts(primitive, {
    root: {
      tag: `ui-${name}`,
      display: "block",
      state: { value: { get: (api) => api.getValue(), set: (api, value: string | null) => api.setValue(value) } },
      api: ["getValue", "setValue"],
      render(el, { api, subscribe }) {
        const mark = () => {
          const items = [...el.querySelectorAll(`ui-${name}-item`)]
          const at = items.findIndex((item) => item.getAttribute("value") === api.getValue())
          el.style.setProperty("--at", String(at))
          el.style.setProperty("--count", String(items.length))
          el.toggleAttribute("data-unmarked", at < 0)
        }

        mark()
        const observer = new MutationObserver(mark)
        observer.observe(el, { childList: true, subtree: true })
        const unsubscribe = subscribe(mark)

        return () => {
          observer.disconnect()
          unsubscribe()
        }
      }
    },
    item: { tag: `ui-${name}-item`, target: wrappedButton, display: "block" }
  })
}

export { defineNavMarker, type NavMarkerOptions }
