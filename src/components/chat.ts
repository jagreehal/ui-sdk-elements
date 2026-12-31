import { definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/web"

// A conversation with an agent, drawn from data: set `turns` again for each word that arrives. Put a
// `ui-message-scroller` around the log, and a `ui-prompt-input` under it to send and stop.

type ChatTurn = {
  id: string
  /** Plain text from the user, Markdown from the agent. */
  text: string
} & (
  | { from: "user"; reasoning?: never; note?: never }
  | {
      from: "agent"
      /** What the agent thought first. It folds once `text` starts. */
      reasoning?: string
      /** A line under a reply that didn't finish, such as "You stopped this reply." */
      note?: string
    }
)

type ChatOptions = {
  turns?: Array<ChatTurn>
  /** Whether the last turn is still arriving. */
  streaming?: boolean
}

type ChatState = { turns: Array<ChatTurn>; streaming: boolean }

const node = (tag: string, slot?: string, ...children: Array<Node | string>) => {
  const el = document.createElement(tag)

  if (slot !== undefined) {
    el.dataset.slot = slot
  }

  el.append(...children)

  return el
}

/** Writes only what changed, so a selection in it survives the next word. */
const setText = (el: HTMLElement, text: string) => {
  if (el.textContent !== text) {
    el.textContent = text
  }
}

/** Only web, mail and relative links: anything else, like `javascript:`, stays text. */
const isSafe = (url: string) => {
  try {
    return ["http:", "https:", "mailto:"].includes(new URL(url, "https://relative.invalid").protocol)
  } catch {
    return false
  }
}

const link = (url: string, children: Array<Node | string>) => {
  if (!isSafe(url)) {
    return node("span", undefined, ...children)
  }

  const el = node("a", undefined, ...children)
  el.setAttribute("href", url)
  el.setAttribute("target", "_blank")
  el.setAttribute("rel", "noopener noreferrer")

  return el
}

// An address may hold brackets of its own, as `Map_(mathematics)` does, and a title may follow it.
const address = String.raw`(?:[^()\s]|\([^()\s]*\))+`
const ending = String.raw`(?:\s+"[^"]*"|\s+'[^']*')?\s*\)`
const imageMark = String.raw`!\[([^\]]*)\]\((${address})${ending}`
const image = new RegExp(imageMark, "g")

const inlineMarks = new RegExp(
  [
    "`([^`]+)`",
    imageMark,
    // A link's words, which may be a picture.
    String.raw`\[((?:!\[[^\]]*\]\(${address}${ending}|[^\]])+)\]\((${address})${ending}`,
    String.raw`\*\*(.+?)\*\*(?!\*)`,
    "~~(.+?)~~",
    String.raw`\*([^*\s][^*]*)\*`,
    String.raw`(?<!\w)_([^_]+)_(?!\w)`
  ].join("|"),
  "g"
)

const altOr = (alt: string, url: string) => (alt === "" ? url : alt)

/** A linked picture reads as its words: a link can't hold a link. */
function drawLink(label: string, href: string) {
  const words = label.replaceAll(image, (_, alt: string, url: string) => altOr(alt, url))

  return link(href, words === label ? inline(label) : [words])
}

function drawMark(match: Array<string | undefined>): Node {
  const [, code, alt = "", src, label, href, strong, struck, star, underscore] = match

  if (code !== undefined) {
    return node("code", undefined, code)
  }

  // An image is a link, so a reply can't send data anywhere until the reader presses it.
  if (src !== undefined) {
    return link(src, [altOr(alt, src)])
  }

  if (label !== undefined && href !== undefined) {
    return drawLink(label, href)
  }

  if (strong !== undefined) {
    return node("strong", undefined, ...inline(strong))
  }

  if (struck !== undefined) {
    return node("del", undefined, ...inline(struck))
  }

  return node("em", undefined, ...inline(star ?? underscore ?? ""))
}

function inline(text: string): Array<Node | string> {
  const out: Array<Node | string> = []
  let at = 0

  for (const match of text.matchAll(inlineMarks)) {
    out.push(text.slice(at, match.index), drawMark(match))
    at = match.index + match[0].length
  }

  out.push(text.slice(at))

  return out
}

const fence = /^\s*(`{3,}|~{3,})/
const heading = /^(#{1,6})\s+(.*)/
const bullet = /^\s*(?:[-*+]|(\d+)[.)])\s+(.*)/
const quote = /^\s*>\s?/

const startsBlock = (line: string) => [fence, heading, bullet, quote].some((block) => block.test(line))

/** The deepest quote in a quote that's drawn: a reply can nest them without end. */
const QUOTES = 20

function codeBlock(code: string) {
  const pre = node("pre", undefined, node("code", undefined, code))
  pre.tabIndex = 0
  pre.setAttribute("role", "region")
  pre.setAttribute("aria-label", "Code")

  return node("figure", "code-block", pre)
}

function listBlock(lines: Array<string>) {
  const start = bullet.exec(lines[0])?.[1]
  const items: Array<string> = []

  for (const line of lines) {
    const item = bullet.exec(line)
    items.push(item ? item[2] : `${items.pop() ?? ""} ${line.trim()}`)
  }

  const list = node(
    start === undefined ? "ul" : "ol",
    undefined,
    ...items.map((item) => node("li", undefined, ...inline(item)))
  )

  if (start !== undefined && start !== "1") {
    list.setAttribute("start", start)
  }

  return list
}

/**
 * Markdown as elements. Every value goes in as text, so raw HTML shows as text, and it copes with text that is still
 * arriving. Tables show as text, and nested lists as one flat list.
 */
function markdown(text: string, depth = 0): Array<Node> {
  const lines = text.split("\n")
  const blocks: Array<Node> = []
  let at = 0

  /** The lines from here for as long as they pass. */
  const take = (keep: (line: string) => boolean) => {
    const from = at

    while (at < lines.length && keep(lines[at])) {
      at++
    }

    return lines.slice(from, at)
  }

  while (at < lines.length) {
    const line = lines[at]
    const mark = fence.exec(line)?.[1]
    const title = heading.exec(line)

    if (line.trim() === "") {
      at++
    } else if (mark !== undefined) {
      at++
      blocks.push(codeBlock(take((next) => !next.trim().startsWith(mark)).join("\n")))
      at++
    } else if (title) {
      at++
      blocks.push(node(`h${Math.min(title[1].length + 2, 6)}`, undefined, ...inline(title[2])))
    } else if (bullet.test(line)) {
      blocks.push(listBlock(take((next) => bullet.test(next) || (/^\s+\S/.test(next) && !fence.test(next)))))
    } else if (quote.test(line) && depth < QUOTES) {
      const quoted = take((next) => quote.test(next)).map((next) => next.replace(quote, ""))
      blocks.push(node("blockquote", undefined, ...markdown(quoted.join("\n"), depth + 1)))
    } else {
      at++
      const rest = take((next) => next.trim() !== "" && !startsBlock(next))
      blocks.push(node("p", undefined, ...inline([line, ...rest].join("\n"))))
    }
  }

  return blocks
}

/** Swaps only the blocks that changed, so a selection or a scrolled code block above survives the next word. */
function patch(el: Element, blocks: Array<Node>) {
  const before = [...el.childNodes]

  blocks.forEach((block, index) => {
    const old = before.at(index)

    if (old === undefined) {
      el.append(block)
    } else if (!old.isEqualNode(block)) {
      old.replaceWith(block)
    }
  })

  for (const extra of before.slice(blocks.length)) {
    extra.remove()
  }
}

/** One turn's element, and how to write its next state into it. */
function drawTurn(from: ChatTurn["from"]) {
  const el = node("div", "message")
  const content = node("div", "message-content")
  const said = node("span", undefined, from === "user" ? "You said" : "The agent said")
  said.dataset.srOnly = ""
  content.append(said)
  el.append(content)

  if (from === "user") {
    el.dataset.align = "end"
    const words = node("div", "bubble-content")
    const bubble = node("div", "bubble", words)
    bubble.dataset.variant = "muted"
    content.append(bubble)

    return { el, write: (turn: ChatTurn) => setText(words, turn.text) }
  }

  const summary = node("summary")
  const thoughts = node("p")
  const reasoning = document.createElement("details")
  reasoning.dataset.slot = "chat-reasoning"
  reasoning.append(summary, thoughts)
  // Opened or closed by the reader, it stays that way.
  let touched = false
  summary.addEventListener("click", () => (touched = true))
  const reply = node("div", "chat-reply")
  const note = node("p", "chat-note")
  content.append(reasoning, reply, note)

  return {
    el,
    write(turn: ChatTurn, arriving: boolean) {
      const thinking = arriving && turn.text === ""
      reasoning.hidden = (turn.reasoning ?? "") === ""
      reasoning.toggleAttribute("data-thinking", thinking)

      if (!touched) {
        reasoning.open = thinking
      }

      setText(summary, thinking ? "Thinking" : "Thought")
      setText(thoughts, turn.reasoning ?? "")
      patch(reply, markdown(turn.text))
      note.hidden = (turn.note ?? "") === ""
      setText(note, turn.note ?? "")
    }
  }
}

const chat = definePrimitive({
  name: "chat",
  options: { turns: "value", streaming: "boolean" },
  state: (options: ChatOptions): ChatState => ({ turns: options.turns ?? [], streaming: options.streaming ?? false }),
  sync: (options) => ({ turns: options.turns ?? [], streaming: options.streaming ?? false }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        "data-empty": state.turns.length === 0 ? "" : undefined,
        "data-streaming": state.streaming ? "" : undefined
      })
    }),
    empty: slot({ attrs: (state) => ({ hidden: state.turns.length === 0 ? undefined : "" }) }),
    log: slot({
      role: "log",
      attrs: (state) => ({ "aria-busy": String(state.streaming) }),
      bind: (el, { store }) => {
        const drawn = new Map<string, ReturnType<typeof drawTurn>>()
        let last: ChatState | undefined

        const write = () => {
          const state = store.get()

          if (last?.turns === state.turns && last.streaming === state.streaming) {
            return
          }

          last = state
          const { streaming, turns } = state

          for (const [id, turn] of drawn) {
            if (turns.some((next) => next.id === id)) {
              continue
            }

            turn.el.remove()
            drawn.delete(id)
          }

          turns.forEach((turn, index) => {
            const view = drawn.get(turn.id) ?? drawTurn(turn.from)
            drawn.set(turn.id, view)
            view.write(turn, streaming && index === turns.length - 1)

            if (el.children[index] !== view.el) {
              el.insertBefore(view.el, el.children[index] ?? null)
            }
          })
          el.closest("ui-message-scroller")?.setAttribute(
            "sent",
            String(turns.filter(({ from }) => from === "user").length)
          )
        }

        el.replaceChildren()
        write()

        return store.subscribe(write)
      }
    })
  }),
  agent: { actions: [] }
})

createParts(chat, {
  root: { tag: "ui-chat", display: "block" },
  empty: { tag: "ui-chat-empty", display: "block" },
  log: { tag: "ui-chat-log", display: "block" }
})

export { type ChatOptions, type ChatTurn }
