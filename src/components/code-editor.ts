import { createChange, definePrimitive, isComposing } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/web"
import { drawTokens } from "./code-tokens.ts"

// A native textarea lying on a colored copy of its text. The textarea keeps the caret, selection, undo and form value.

type Reason = "input-change" | "imperative"

type CodeEditorOptions = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: ChangeDetails<Reason>) => void
  lineNumbers?: boolean
}

type CodeEditorState = { value: string; lineNumbers: boolean }

type Selection = { start: number; end: number }

/** `text` replaces `from` to `to`, then `start` to `end` is selected. */
type Edit = Selection & { from: number; to: number; text: string }

const INDENT = "  "

const lineStart = (value: string, at: number) => value.lastIndexOf("\n", at - 1) + 1

type Key = "indent" | "outdent" | "enter"

const insert = ({ start, end }: Selection, text: string): Edit => ({
  from: start,
  to: end,
  text,
  start: start + text.length,
  end: start + text.length
})

/** Changes the start of every selected line and keeps them selected. */
function shiftLines(value: string, { start, end }: Selection, change: (line: string) => string): Edit | undefined {
  const from = lineStart(value, start)
  // A line the selection only touches the start of stays out.
  const last = end > start && value[end - 1] === "\n" ? end - 1 : end
  const next = value.indexOf("\n", last)
  const to = next === -1 ? value.length : next
  const before = value.slice(from, to)
  const lines = before.split("\n")
  const [first] = lines
  const text = lines.map((line) => change(line)).join("\n")

  if (text === before) {
    return undefined
  }

  return {
    from,
    to,
    text,
    start: Math.max(from, start + change(first).length - first.length),
    // At least the start of the last line.
    end: Math.max(from + text.lastIndexOf("\n") + 1, end + text.length - before.length)
  }
}

/** What Tab, Shift+Tab and Enter do to a text with this selection, or undefined when they change nothing. */
function editFor(value: string, selection: Selection, key: Key): Edit | undefined {
  const { start, end } = selection

  if (key === "outdent") {
    return shiftLines(value, selection, (line) => line.replace(/^(?: {1,2}|\t)/, ""))
  }

  const before = value.slice(lineStart(value, start), start)

  if (key === "enter") {
    const deeper = /[([{]\s*$/.test(before) ? INDENT : ""

    return insert(selection, `\n${/^[ \t]*/.exec(before)?.[0] ?? ""}${deeper}`)
  }

  if (end > start) {
    return shiftLines(value, selection, (line) => INDENT + line)
  }

  // To the next tab stop, counted from the line's start.
  return insert(selection, " ".repeat(INDENT.length - (before.length % INDENT.length)))
}

function keyOf(event: KeyboardEvent): Key | undefined {
  if (event.key === "Tab") {
    return event.shiftKey ? "outdent" : "indent"
  }

  return event.key === "Enter" ? "enter" : undefined
}

const isIgnored = (event: KeyboardEvent) =>
  event.defaultPrevented || isComposing(event) || event.ctrlKey || event.altKey || event.metaKey

/** Edits as typing does, so the browser's undo takes it back and `input` reports it. */
function typeEdit(field: HTMLTextAreaElement, { from, to, text, start, end }: Edit) {
  field.setSelectionRange(from, to)
  document.execCommand(text === "" ? "delete" : "insertText", false, text)

  // A listener may have refused the edit and put the old text back.
  if (field.value.slice(from, from + text.length) === text) {
    field.setSelectionRange(start, end)
  }
}

function lineOf(text: string) {
  const row = document.createElement("span")
  row.dataset.slot = "code-editor-line"
  row.append(...drawTokens(text))

  return row
}

const codeEditor = definePrimitive({
  name: "code-editor",
  options: { value: "string", defaultValue: "string", onValueChange: "callback", lineNumbers: "boolean" },
  state: (options: CodeEditorOptions): CodeEditorState => ({
    value: options.defaultValue ?? "",
    lineNumbers: options.lineNumbers ?? false
  }),
  sync: (options) => ({ lineNumbers: options.lineNumbers ?? false }),
  api: (context) => {
    const change = createChange(context)

    return {
      getValue: () => context.store.get().value,
      setValue: (value: string, reason: Reason = "imperative", event?: Event) =>
        change("value", value, { reason, event })
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-line-numbers": state.lineNumbers ? "" : undefined }) }),
    control: slot({
      attrs: () => ({
        "aria-description": "Tab indents. To leave, press Escape, then Tab.",
        spellcheck: "false",
        autocapitalize: "none",
        autocomplete: "off",
        wrap: "off"
      }),
      bind: (el, { api, store }) => {
        if (!(el instanceof HTMLTextAreaElement)) {
          return
        }

        // After Escape, the next Tab moves focus instead of indenting.
        let leaving = false
        const copy = document.createElement("pre")
        copy.dataset.slot = "code-editor-copy"
        copy.setAttribute("aria-hidden", "true")

        const show = () => {
          const { value } = store.get()

          if (el.value !== value) {
            el.value = value
          }

          const lines = value.split("\n")
          // Only the lines that changed, so typing in a long file stays quick.
          lines.forEach((line, index) => {
            const row = copy.children.item(index)

            if (!row) {
              copy.append(lineOf(line))
            } else if (row.textContent !== line) {
              row.replaceWith(lineOf(line))
            }
          })

          while (copy.children.length > lines.length) {
            copy.lastElementChild?.remove()
          }
        }

        const input = (event: Event) => {
          leaving = false
          const { value: typed, selectionStart } = el
          const { value: before } = store.get()

          if (typed === before || api.setValue(typed, "input-change", event)) {
            return
          }

          const { value } = store.get()

          if (value === typed) {
            return
          }

          el.value = value
          const caret = Math.max(0, selectionStart - Math.max(0, typed.length - before.length))
          el.setSelectionRange(caret, caret)
        }

        const keydown = (event: KeyboardEvent) => {
          if (isIgnored(event)) {
            return
          }

          if (event.key === "Escape") {
            // The first one is the editor's; the next goes to the dialog around it.
            if (leaving) {
              return
            }

            leaving = true
            event.preventDefault()

            return
          }

          const key = keyOf(event)

          if (!key || el.readOnly || (event.key === "Tab" && leaving)) {
            return
          }

          event.preventDefault()
          const edit = editFor(el.value, { start: el.selectionStart, end: el.selectionEnd }, key)

          if (edit) {
            typeEdit(el, edit)
          }
        }

        const blur = () => (leaving = false)

        // The form empties the field after this event, unless a listener cancels it.
        const reset = (event: Event) =>
          setTimeout(() => {
            if (event.target === el.form && !event.defaultPrevented) {
              api.setValue(el.defaultValue)
              show()
            }
          })

        const { ownerDocument } = el

        if (store.get().value === "") {
          store.set({ value: el.value })
        }

        el.before(copy)
        show()
        const unsubscribe = store.subscribe(show)
        el.addEventListener("input", input)
        el.addEventListener("keydown", keydown)
        el.addEventListener("blur", blur)
        ownerDocument.addEventListener("reset", reset)

        return () => {
          unsubscribe()
          copy.remove()
          el.removeEventListener("input", input)
          el.removeEventListener("keydown", keydown)
          el.removeEventListener("blur", blur)
          ownerDocument.removeEventListener("reset", reset)
        }
      }
    })
  }),
  agent: { actions: ["setValue"] }
})

createParts(codeEditor, {
  root: {
    tag: "ui-code-editor",
    display: "block",
    children: { control: (el) => el.querySelector("textarea") },
    state: { value: { get: (api) => api.getValue(), set: (api, value: string) => api.setValue(value) } },
    api: ["getValue", "setValue"]
  }
})

export { type CodeEditorOptions }
