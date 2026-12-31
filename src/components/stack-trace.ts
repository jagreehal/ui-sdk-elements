import { definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/web"
import "@ui-sdk/web/collapsible"

// A crash, from the `<pre>` inside or the `stack` property: its message, your frames, and everyone else's folded.

type StackTraceOptions = { stack?: string }

type StackFrame = {
  /** `seedUsers in db/seed.ts:27`, or the file alone for an anonymous function. */
  text: string
  /** From your code, not a package, the runtime or a built-in. */
  own: boolean
}

type ParsedStack = { message: string; frames: Array<StackFrame> }

/** Splits a V8 stack, as Node and Chromium write it. Firefox's and Safari's `name@file` lines stay in the message. */
function parseStack(stack: string): ParsedStack {
  const message: Array<string> = []
  const frames: Array<StackFrame> = []

  for (const line of stack.trim().split("\n")) {
    const at = /^\s*at (.+)$/.exec(line)?.[1]

    if (at === undefined) {
      message.push(line)
      continue
    }

    const named = /^(.*) \((.*)\)$/.exec(at)
    const place = (named?.[2] ?? at).replace(/:\d+$/, "")
    frames.push({
      text: named ? `${named[1]} in ${place}` : place,
      own: /:\d+$/.test(place) && !/node_modules|^node:/.test(place)
    })
  }

  return { message: message.join("\n"), frames }
}

function make(tag: string, attrs: Record<string, string>, ...children: Array<Node | string>) {
  const el = document.createElement(tag)

  for (const [name, value] of Object.entries(attrs)) {
    el.setAttribute(name, value)
  }

  el.append(...children)

  return el
}

type Fold = { title: string; status: "done" | "error"; open: boolean }

function fold({ open, status, title }: Fold, ...content: Array<Node>) {
  const line = make(
    "span",
    { "data-slot": "trace-line", "data-status": status },
    make("span", { "data-slot": "trace-title" }, title)
  )

  return make(
    "ui-collapsible",
    open ? { "default-open": "" } : {},
    make("ui-collapsible-trigger", {}, make("button", { type: "button" }, line)),
    make("ui-collapsible-panel", open ? {} : { hidden: "" }, ...content)
  )
}

function render(stack: string) {
  const { message, frames } = parseStack(stack)
  const own = frames.filter((frame) => frame.own)
  const others = frames.filter((frame) => !frame.own)
  const content: Array<Node> = [make("p", { "data-slot": "stack-trace-message", dir: "ltr" }, message)]

  if (own.length) {
    content.push(
      make("ul", { "data-slot": "stack-trace-frames", dir: "ltr" }, ...own.map(({ text }) => make("li", {}, text)))
    )
  }

  if (others.length) {
    content.push(
      fold(
        {
          title: `${others.length} framework ${others.length === 1 ? "frame" : "frames"}`,
          status: "done",
          open: false
        },
        make(
          "pre",
          { tabindex: "0", role: "region", "aria-label": "Framework frames", dir: "ltr" },
          others.map(({ text }) => text).join("\n")
        )
      )
    )
  }

  return make(
    "div",
    { "data-slot": "trace" },
    fold({ title: `Failed: ${message.split("\n")[0]}`, status: "error", open: true }, ...content)
  )
}

const stackTrace = definePrimitive({
  name: "stack-trace",
  options: { stack: "string" },
  state: (options: StackTraceOptions) => ({ stack: options.stack }),
  sync: (options) => ({ stack: options.stack }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      bind: (el, { store }) => {
        const source = el.querySelector<HTMLElement>(":scope > pre")
        const trace = document.createElement("div")
        let shown: string | undefined

        const show = () => {
          const stack = store.get().stack ?? source?.textContent ?? ""

          if (stack === shown) {
            return
          }

          shown = stack
          trace.replaceChildren(...(stack.trim() ? [render(stack)] : []))
        }

        show()

        if (source) {
          source.hidden = true
        }

        el.append(trace)
        const unsubscribe = store.subscribe(show)

        return () => {
          unsubscribe()
          trace.remove()

          if (source) {
            source.hidden = false
          }
        }
      }
    })
  }),
  agent: { actions: [] }
})

createParts(stackTrace, { root: { tag: "ui-stack-trace", display: "block" } })

export { parseStack, type StackFrame, type StackTraceOptions }
