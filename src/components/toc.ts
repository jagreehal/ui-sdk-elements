import { definePrimitive, elements } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { moveFocus } from "./move-focus.ts"

type TocState = {
  /** The headings on screen, by id. While none is, the last one above. */
  active: Array<string>
}

// The window takes the body's overflow, unless the page has its own.
const isPageBody = (box: Element) =>
  box === box.ownerDocument.body && getComputedStyle(box.ownerDocument.documentElement).overflowY === "visible"

/** The nearest box around a heading that scrolls by itself. `null` when that's the window. */
const scrollerOf = (heading: Element) => {
  for (let box = heading.parentElement; box; box = box.parentElement) {
    const scrolls =
      box !== box.ownerDocument.scrollingElement &&
      !isPageBody(box) &&
      box.scrollHeight > box.clientHeight &&
      /auto|scroll/.test(getComputedStyle(box).overflowY)

    if (scrolls) {
      return box
    }
  }

  return null
}

const idOf = (link: HTMLElement) => {
  const id = link instanceof HTMLAnchorElement ? link.hash.slice(1) : ""

  try {
    return decodeURIComponent(id)
  } catch {
    // `#100%` isn't an encoding, but it is an id.
    return id
  }
}

const toc = definePrimitive({
  name: "toc",
  state: (): TocState => ({ active: [] }),
  api: (context) => {
    const links = () => elements(context, "link").map(({ el }) => el)
    const headings = () => links().flatMap((link) => document.getElementById(idOf(link)) ?? [])

    return {
      report() {
        const shown: Array<string> = []
        let above: string | undefined

        for (const heading of headings()) {
          const box = scrollerOf(heading)?.getBoundingClientRect()
          const [top, bottom] = box ? [box.top, box.bottom] : [0, window.innerHeight]
          const at = heading.getBoundingClientRect()

          if (at.top >= top && at.bottom <= bottom) {
            shown.push(heading.id)
          } else if (at.top < top) {
            above = heading.id
          }
        }

        const active = shown.length || above === undefined ? shown : [above]

        // A scroll reports often, the list rarely changes.
        if (active.join() !== context.store.get().active.join()) {
          context.store.set({ active })
        }
      },
      /** Scrolls to a heading by its id, in its own box only, and moves the focus to it. */
      jump(id: string) {
        const heading = document.getElementById(id)

        if (!heading) {
          return false
        }

        const box = scrollerOf(heading)

        const margin = Number.parseFloat(getComputedStyle(heading).scrollMarginTop)

        ;(box ?? window).scrollBy({
          top: heading.getBoundingClientRect().top - (box?.getBoundingClientRect().top ?? 0) - margin,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
        })

        if (!heading.hasAttribute("tabindex")) {
          heading.tabIndex = -1
        }

        heading.focus({ preventScroll: true })

        return true
      },
      moveFocus: (event: KeyboardEvent) => moveFocus(event, links(), ["ArrowUp", "ArrowDown"])
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "navigation",
      bind: (el, { api, store }) => {
        const off = new AbortController()
        const { signal } = off

        const report = () => {
          api.report()
        }

        el.ownerDocument.addEventListener("scroll", report, { capture: true, passive: true, signal })
        window.addEventListener("resize", report, { signal })

        const mark = () => {
          const { active } = store.get()

          for (const link of el.querySelectorAll<HTMLElement>('[data-slot="toc-link"]')) {
            link.toggleAttribute("data-active", active.includes(idOf(link)))

            // Several headings can be on screen, but the reader is in one.
            if (idOf(link) === active[0]) {
              link.setAttribute("aria-current", "location")
            } else {
              link.removeAttribute("aria-current")
            }
          }
        }

        const unsubscribe = store.subscribe(mark)

        return () => {
          off.abort()
          unsubscribe()
        }
      }
    }),
    link: slot<{ id?: string }>({
      props: { id: "id" },
      bind: (el, { api }) => {
        // It hears what no scroll says: the first look, and headings that move as the page fills in.
        const observer = new IntersectionObserver(
          () => {
            api.report()
          },
          { threshold: 1 }
        )

        const heading = document.getElementById(idOf(el))

        if (heading) {
          observer.observe(heading)
        }

        return () => observer.disconnect()
      },
      press: ({ api, el }, event) => {
        // With a modifier the click is the browser's, for a new tab.
        const modified =
          event instanceof MouseEvent && (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)

        if (el && !modified && api.jump(idOf(el))) {
          event?.preventDefault()
        }
      },
      on: { keydown: (event, { api }) => api.moveFocus(event) }
    })
  }),
  agent: { actions: ["jump"] }
})

createParts(toc, {
  root: { tag: "ui-toc", display: "block", api: ["jump"] },
  link: { tag: "ui-toc-link", target: wrappedButton, display: "contents" }
})
