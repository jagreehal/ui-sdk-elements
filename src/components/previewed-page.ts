import type { Source } from "./live-text.ts"

// A page that runs in a sandboxed frame, and its console. ui-sandbox and ui-web-preview share it.

const levels = ["log", "warn", "error"] as const

type ConsoleLine = { level: (typeof levels)[number]; text: string }

type PageState = {
  /** Counts loads, so each gets a frame of its own. */
  run: number
  lines: Array<ConsoleLine>
}

type PageStore = Source<PageState> & { set(next: Partial<PageState>): void }

/** The most console lines kept: a page can log without end. */
const LINES = 200

/** The longest line or link kept: a page can post any string. */
const LENGTH = 2000

// Runs in the page, before its own scripts. A link would load this site's pages into the frame, so the page scrolls to
// an `#id` itself and reports any other.
const bridge = `<script>(() => {
  const send = (report) => parent.postMessage(report, "*")
  send({ type: "start" })
  const show = (value) => {
    if (typeof value === "string") return value
    if (value instanceof Error) return String(value)
    try { return JSON.stringify(value) ?? String(value) } catch { return String(value) }
  }
  const tell = (level, values) => send({ type: "console", level, text: values.map(show).join(" ").slice(0, ${LENGTH}) })
  for (const [name, level] of [["log", "log"], ["info", "log"], ["debug", "log"], ["warn", "warn"], ["error", "error"]])
    console[name] = (...values) => tell(level, values)
  addEventListener("error", (event) => tell("error", [event.message]))
  addEventListener("unhandledrejection", (event) => tell("error", ["Uncaught (in promise)", event.reason]))
  addEventListener("click", (event) => {
    const href = event.target.closest?.("a[href]")?.getAttribute("href")
    if (event.defaultPrevented || href == null || /^\\s*javascript:/i.test(href)) return
    event.preventDefault()
    if (!href.startsWith("#")) send({ type: "link", path: href })
    else if (href === "#" || href === "#top") scrollTo(0, 0)
    else document.getElementById(href.slice(1))?.scrollIntoView()
  })
})()</script>`

/** Text as an address. A lone surrogate, like half an emoji, can't be encoded. */
const dataUrl = (type: string, text: string): string =>
  `data:${type};charset=utf-8,${encodeURIComponent(text.replaceAll(/\p{Surrogate}/gu, "\uFFFD"))}`

const logLine = (store: PageStore, level: ConsoleLine["level"], text: string): void =>
  store.set({ lines: [...store.get().lines.slice(1 - LINES), { level, text: text.slice(0, LENGTH) }] })

/** What the bridge sends. The page can post anything, so each part is checked before use. */
type Report = { type?: string; level?: string; text?: string; path?: string } | null

const isText = (value: string | undefined): value is string =>
  Object.prototype.toString.call(value) === "[object String]"

type Page = {
  html: () => string
  title: () => string
  /** A link was pressed that leads off the page. */
  follow: (href: string) => void
}

/** Runs the page in a new frame for each `run`, and logs what it says. Returns a cleanup. */
function bindPage(el: HTMLElement, store: PageStore, page: Page): () => void {
  let run: number | undefined
  let frame: HTMLIFrameElement | undefined

  const load = () => {
    if (store.get().run === run) {
      return
    }

    run = store.get().run
    // A new frame, since loading twice in one would add to the tab's history.
    frame = document.createElement("iframe")
    // Scripts, but never `allow-same-origin`: no access to this site's cookies, storage or document.
    frame.setAttribute("sandbox", "allow-scripts")
    frame.title = page.title()
    // Not `srcdoc`, whose page can read this one's whole address, with any token in it, as its base URL.
    frame.referrerPolicy = "no-referrer"
    // The doctype goes first, or the page renders in quirks mode.
    frame.src = dataUrl("text/html", `<!doctype html>${bridge}${page.html().replace(/^\s*<!doctype[^>]*>/i, "")}`)
    el.replaceChildren(frame)
  }

  const hear = (report: Report) => {
    const { type, level: name, text, path } = report ?? {}

    // The browser reloads a frame that moves, and a page can reload itself. Its lines start over with it.
    if (type === "start") {
      store.set({ lines: [] })
    }

    const level = levels.find((known) => known === name)

    if (type === "console" && level && isText(text)) {
      logLine(store, level, text)
    } else if (type === "link" && isText(path)) {
      page.follow(path.slice(0, LENGTH))
    }
  }

  const listen = (event: MessageEvent<Report>) => {
    // Only this frame's own page may speak for it, and a sandboxed page's origin is always "null".
    if (event.origin === "null" && event.source !== null && event.source === frame?.contentWindow) {
      hear(event.data)
    }
  }

  window.addEventListener("message", listen)
  load()
  const unsubscribe = store.subscribe(load)

  return () => {
    unsubscribe()
    window.removeEventListener("message", listen)
    el.replaceChildren()
  }
}

const words = { log: "", warn: "Warning: ", error: "Error: " }

function lineElement({ level, text }: ConsoleLine) {
  const line = document.createElement("p")
  line.dataset.level = level

  if (words[level]) {
    const word = document.createElement("span")
    word.textContent = words[level]
    line.append(word)
  }

  line.append(text)

  return line
}

/** Draws the lines logged, or what the page wrote inside while there are none. Returns a cleanup. */
function bindConsole(el: HTMLElement, store: Source<PageState>): () => void {
  const empty = [...el.childNodes]
  const shown = new Map<ConsoleLine, HTMLElement>()

  const draw = () => {
    const { lines } = store.get()

    if (!lines.length) {
      shown.clear()
      el.replaceChildren(...empty)

      return
    }

    if (!shown.size) {
      el.replaceChildren()
    }

    const kept = new Set(lines)

    for (const [line, node] of shown) {
      if (!kept.has(line)) {
        node.remove()
        shown.delete(line)
      }
    }

    // Only new lines are added, so a screen reader hears each once.
    for (const line of lines.filter((line) => !shown.has(line))) {
      const node = lineElement(line)
      shown.set(line, node)
      el.append(node)
    }
  }

  draw()
  const unsubscribe = store.subscribe(draw)

  return () => {
    unsubscribe()
    el.replaceChildren(...empty)
  }
}

export { bindConsole, bindPage, dataUrl, logLine, type PageState }
