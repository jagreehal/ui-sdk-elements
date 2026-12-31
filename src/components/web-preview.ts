import { definePrimitive, isComposing } from "@ui-sdk/core"
import { createParts, wrappedButton, wrappedChild } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"
import { bindConsole, bindPage, logLine } from "./previewed-page.ts"
import type { PageState } from "./previewed-page.ts"

// A small browser for pages an agent built. Each `<template data-path="/berths">` inside, or entry of the `pages`
// property, runs in a sandboxed frame: scripts work, but it can't reach this site's cookies, storage or document.

type WebPreviewOptions = {
  /** The site the pages pretend to be on, like `http://localhost:3000`. */
  origin?: string
  /** Each path's HTML. The templates inside, when left out. */
  pages?: Record<string, string>
}

type WebPreviewState = PageState & {
  origin: string
  history: Array<string>
  /** Which of `history` is open. */
  at: number
  refused: boolean
}

/** The most addresses kept: a page can add them without end. */
const ADDRESSES = 200

const NOT_FOUND =
  "<style>body{font:15px/1.5 system-ui;padding:24px}</style><h1>Not found</h1><p>The agent built no page at this address.</p>"

/** The path an address names, or undefined when it's on another site. */
function pathOf(address: string, origin: string) {
  const text = address.trim()

  if (text.startsWith("/")) {
    return text
  }

  if (text === origin) {
    return "/"
  }

  return text.startsWith(`${origin}/`) ? text.slice(origin.length) : undefined
}

/** The path a link on the page at `from` leads to, unless it leaves `origin`. */
function linkPath(href: string, origin: string, from: string) {
  if (!URL.canParse(href, `${origin}${from}`)) {
    return undefined
  }

  const url = new URL(href, `${origin}${from}`)

  // `blob:` and `//` addresses have an origin but no path of ours.
  return url.origin === new URL(origin).origin && /^\/(?!\/)/.test(url.pathname)
    ? `${url.pathname}${url.search}${url.hash}`
    : undefined
}

const locate = (address: string) => new URL(`http://page/${address.replace(/^\//, "")}`)

/**
 * The page at a path. `/café` and `/caf%C3%A9` are one page, and a query or fragment opens the page without it, unless
 * `pages` has one for that query.
 */
function pageAt(pages: Record<string, string>, path: string): string | undefined {
  const { pathname, search } = locate(path)

  const find = (address: string) =>
    Object.entries(pages).find(([key]) => {
      const page = locate(key)

      return page.pathname + page.search === address
    })?.[1]

  return find(pathname + search) ?? find(pathname)
}

const webPreview = definePrimitive({
  name: "web-preview",
  options: { origin: "string", pages: "value" },
  state: (options: WebPreviewOptions): WebPreviewState => ({
    origin: options.origin ?? "http://localhost:3000",
    history: ["/"],
    at: 0,
    run: 0,
    refused: false,
    lines: []
  }),
  sync: (options) => ({ origin: options.origin ?? "http://localhost:3000" }),
  api: (context) => {
    const { store } = context
    const path = () => store.get().history[store.get().at] ?? "/"

    // Every load starts a new frame and an empty console.
    const load = (history: Array<string>, at: number) =>
      store.set({ history, at, run: store.get().run + 1, refused: false, lines: [] })

    const visit = (to: string) => {
      const { history, at } = store.get()

      if (to === history[at]) {
        return load(history, at)
      }

      const paths = [...history.slice(0, at + 1), to].slice(-ADDRESSES)
      load(paths, paths.length - 1)
    }

    let { pages } = context.options()
    context.onOptions((options) => {
      if (options.pages === pages) {
        return
      }

      pages = options.pages
      load(store.get().history, store.get().at)
    })

    return {
      path,
      html: () => {
        const templates = context.element("root")?.querySelectorAll<HTMLTemplateElement>(":scope > template[data-path]")

        const all =
          pages ?? Object.fromEntries([...(templates ?? [])].map((page) => [page.dataset.path ?? "/", page.innerHTML]))

        return pageAt(all, path()) ?? NOT_FOUND
      },
      /** Opens an address, or refuses one on another site. */
      open(address: string) {
        const to = pathOf(address, store.get().origin)

        if (to === undefined) {
          store.set({ refused: true })
        } else {
          visit(to)
        }
      },
      follow: (href: string) => {
        const { origin } = store.get()
        const to = linkPath(href, origin, path())

        if (to === undefined) {
          logLine(store, "warn", `Only pages of ${origin} open here, so ${href} didn't open.`)
        } else {
          visit(to)
        }
      },
      forgive: () => store.set({ refused: false }),
      back() {
        const { history, at } = store.get()

        if (at > 0) {
          load(history, at - 1)
        }
      },
      forward() {
        const { history, at } = store.get()

        if (at < history.length - 1) {
          load(history, at + 1)
        }
      },
      reload: () => load(store.get().history, store.get().at)
    }
  },
  slots: (slot) => ({
    root: slot({ role: "region" }),
    // aria-disabled, not disabled: the button someone just pressed keeps focus at the end of the history.
    back: slot({
      attrs: (state) => ({ type: "button", "aria-disabled": state.at === 0 ? "true" : undefined }),
      press: ({ api }) => api.back()
    }),
    forward: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.at === state.history.length - 1 ? "true" : undefined
      }),
      press: ({ api }) => api.forward()
    }),
    reload: slot({ attrs: () => ({ type: "button" }), press: ({ api }) => api.reload() }),
    address: slot({
      attrs: (state) => ({
        dir: "ltr",
        spellcheck: "false",
        autocapitalize: "none",
        "aria-invalid": state.refused ? "true" : undefined
      }),
      on: {
        input: (_event, { api }) => api.forgive(),
        keydown: (event, { api, el, store }) => {
          if (!(el instanceof HTMLInputElement) || isComposing(event)) {
            return
          }

          if (event.key === "Enter") {
            event.preventDefault()
            api.open(el.value)
          }

          const address = store.get().origin + api.path()

          // Escape puts the open page's address back; with nothing to put back, it's left to a dialog around this.
          if (event.key === "Escape" && el.value !== address) {
            event.preventDefault()
            event.stopPropagation()
            el.value = address
            api.forgive()
          }
        }
      },
      bind: (el, { api, store }) => {
        if (!(el instanceof HTMLInputElement)) {
          return
        }

        let shown = ""

        // On each load, and when the origin changes: what someone is typing stays through anything else.
        const show = () => {
          const { origin, run } = store.get()
          const next = `${run} ${origin}`

          if (next === shown) {
            return
          }

          shown = next
          el.value = origin + api.path()
        }

        show()

        return store.subscribe(show)
      }
    }),
    status: slot({
      role: "status",
      bind: (el, { store }) =>
        liveText(el, store, ({ origin, refused }) => (refused ? `Only pages of ${origin} open here.` : ""))
    }),
    frame: slot({
      bind: (el, { api, store }) =>
        bindPage(el, store, { html: api.html, title: () => `Preview of ${api.path()}`, follow: api.follow })
    }),
    console: slot({
      role: "log",
      attrs: () => ({ tabindex: "0", dir: "ltr" }),
      bind: (el, { store }) => bindConsole(el, store)
    }),
    count: slot({
      bind: (el, { store }) => liveText(el, store, ({ lines }) => String(lines.length))
    })
  }),
  agent: { actions: ["open", "back", "forward", "reload"] }
})

createParts(webPreview, {
  root: { tag: "ui-web-preview", display: "block", api: ["open", "back", "forward", "reload"] },
  back: { tag: "ui-web-preview-back", target: wrappedButton, display: "contents" },
  forward: { tag: "ui-web-preview-forward", target: wrappedButton, display: "contents" },
  reload: { tag: "ui-web-preview-reload", target: wrappedButton, display: "contents" },
  address: { tag: "ui-web-preview-address", target: wrappedChild("input"), display: "contents" },
  status: { tag: "ui-web-preview-status", display: "block" },
  frame: { tag: "ui-web-preview-frame", display: "block" },
  console: { tag: "ui-web-preview-console", display: "block" },
  count: "ui-web-preview-count"
})

export { pageAt, type WebPreviewOptions }
