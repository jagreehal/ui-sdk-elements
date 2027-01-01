import { createChange, definePrimitive, isComposing } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton, wrappedChild } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"

// A list of tags around a native input. The input holds the draft; the list draws one chip per tag.

type Reason = "input-change" | "paste" | "remove-press" | "clear-press" | "keyboard" | "imperative"

type TagsInputOptions = {
  value?: Array<string>
  defaultValue?: Array<string>
  onValueChange?: (value: Array<string>, details: ChangeDetails<Reason>) => void
  /** Names the group and the field. */
  label?: string
  max?: number
  disabled?: boolean
}

type TagsInputState = {
  value: Array<string>
  label: string
  max: number
  disabled: boolean
  /** The tag the arrow keys marked, or null while typing. */
  marked: string | null
  /** Why text was left in the field. */
  note: string
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Adds comma or line separated text to a list. What doesn't fit is `rest`, with the reason. */
function addTags(value: ReadonlyArray<string>, text: string, max: number) {
  const next = [...value]
  const rest: Array<string> = []
  let note = ""

  for (const tag of text.split(/[,\n]/).map((part) => part.trim())) {
    if (tag === "") {
      continue
    }

    if (next.some((other) => same(other, tag))) {
      note = `${tag} is already in the list.`
    } else if (next.length >= max) {
      note = `The list is full at ${max}.`
    } else {
      next.push(tag)
      continue
    }

    rest.push(tag)
  }

  return { value: next, rest: rest.join(", "), note }
}

/** The tag a key of the empty field marks, null for none, or undefined when it isn't such a key. */
function markFor(key: string, rtl: boolean, { value, marked }: Pick<TagsInputState, "value" | "marked">) {
  const index = marked === null ? value.length : value.indexOf(marked)

  switch (key) {
    case "Escape":
      return marked === null ? undefined : null
    case "Backspace":
    case rtl ? "ArrowRight" : "ArrowLeft":
      return value.at(Math.max(0, index - 1)) ?? null
    case rtl ? "ArrowLeft" : "ArrowRight":
      return value.at(index + 1) ?? null
    default:
      return undefined
  }
}

/** What an input event just typed or dropped. */
function textAdded(event: Event, field: HTMLInputElement) {
  if (!(event instanceof InputEvent)) {
    return ""
  }

  return event.inputType === "insertFromDrop" ? field.value : (event.data ?? "")
}

const cross =
  '<svg data-icon viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>'

const tagsInput = definePrimitive({
  name: "tags-input",
  options: {
    value: "list",
    defaultValue: "list",
    onValueChange: "callback",
    label: "string",
    max: "number",
    disabled: "boolean"
  },
  state: (options: TagsInputOptions): TagsInputState => ({
    value: options.defaultValue ?? [],
    label: options.label ?? "Tags",
    max: options.max ?? Infinity,
    disabled: options.disabled ?? false,
    marked: null,
    note: ""
  }),
  sync: (options) => ({
    label: options.label ?? "Tags",
    max: options.max ?? Infinity,
    disabled: options.disabled ?? false
  }),
  api: (context) => {
    const change = createChange(context)
    const { store } = context

    const field = () => {
      const el = context.element("input")

      return el instanceof HTMLInputElement ? el : null
    }

    /** Whether the list changed: a listener may cancel and set a list of its own instead. */
    const set = (value: Array<string>, reason: Reason, event?: Event) => {
      const before = store.get().value
      change("value", value, { reason, event })
      const { value: after, marked } = store.get()

      if (marked !== null && !after.includes(marked)) {
        store.set({ marked: null })
      }

      return after !== before
    }

    const add = (text: string, reason: Reason = "imperative", event?: Event) => {
      const { value, max } = store.get()
      const added = addTags(value, text, max)
      const taken = added.value.length === value.length || set(added.value, reason, event)
      store.set({ marked: null, note: added.note })

      return taken ? added.rest : text
    }

    const removeMarked = (marked: string, event: KeyboardEvent) => {
      const { value } = store.get()
      const index = value.indexOf(marked)
      // Backspace goes on to the tag before, Delete to the one after.
      const successor = value.at(event.key === "Backspace" && index > 0 ? index - 1 : index + 1)

      const removed = set(
        value.filter((tag) => tag !== marked),
        "keyboard",
        event
      )

      // The page may have put in a list of its own.
      if (removed && successor !== undefined && store.get().value.includes(successor)) {
        store.set({ marked: successor })
      }
    }

    return {
      getValue: () => store.get().value,
      setValue: (value: Array<string>) => set(value, "imperative"),
      add: (text: string) => add(text),
      remove(tag: string, reason: Reason = "imperative", event?: Event) {
        store.set({ marked: null, note: "" })

        return set(
          store.get().value.filter((other) => other !== tag),
          reason,
          event
        )
      },
      clear(reason: Reason = "imperative", event?: Event) {
        store.set({ marked: null, note: "" })

        return set([], reason, event)
      },
      internal: {
        field,
        /** Adds the field's text and leaves in it only what was refused. */
        take(text: string, reason: Reason, event: Event) {
          const el = field()

          if (el) {
            el.value = add(text, reason, event)
          }
        },
        /** The keys of an empty field: they mark a tag, then remove it. Whether the key was used. */
        press(event: KeyboardEvent, rtl: boolean) {
          const { value, marked } = store.get()
          const { key, repeat } = event

          if (marked !== null && (key === "Backspace" || key === "Delete")) {
            removeMarked(marked, event)

            return true
          }

          // Held to clear the text, it stops there.
          if (key === "Backspace" && repeat) {
            return true
          }

          const next = markFor(key, rtl, { value, marked })

          if (next === undefined) {
            return false
          }

          store.set({ marked: next })

          return true
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: (state) => ({ "aria-label": state.label, "data-disabled": state.disabled ? "" : undefined })
    }),
    control: slot({
      on: {
        // A press on the box around the tags goes to the field, like a click on a native input's padding.
        mousedown: (event, { api, el }) => {
          if (event.target !== el) {
            return
          }

          event.preventDefault()
          api.internal.field()?.focus()
        }
      }
    }),
    list: slot({
      bind: (el, { api, store }) => {
        const show = () => {
          const { value, disabled } = store.get()
          el.replaceChildren(
            ...value.map((tag) => {
              const chip = document.createElement("span")
              chip.dataset.slot = "tags-input-tag"
              const text = document.createElement("span")
              text.textContent = tag
              const remove = document.createElement("button")
              remove.type = "button"
              remove.disabled = disabled
              remove.setAttribute("aria-label", `Remove ${tag}`)
              remove.innerHTML = cross
              remove.addEventListener("click", (event) => {
                api.remove(tag, "remove-press", event)
                api.internal.field()?.focus()
              })
              chip.append(text, remove)

              return chip
            })
          )
        }

        const mark = () => {
          const { value, marked } = store.get()

          for (const [index, chip] of [...el.children].entries()) {
            chip.toggleAttribute("data-marked", marked !== null && value[index] === marked)
          }
        }

        show()
        let last = store.get()

        return store.subscribe(() => {
          const next = store.get()

          // A press on a chip's button blurs the field first, so marking must keep the button it's on.
          if (next.value !== last.value || next.disabled !== last.disabled) {
            show()
          }

          last = next
          mark()
        })
      }
    }),
    input: slot({
      attrs: (state, part) => ({
        "aria-label": state.label,
        "aria-describedby": `${part.id}-status`,
        autocomplete: "off",
        disabled: state.disabled ? "" : undefined
      }),
      on: {
        input: (event, { api, el, store }) => {
          if (!(el instanceof HTMLInputElement) || isComposing(event)) {
            return
          }

          // Only a comma that was just typed or dropped adds, so refused tags can be edited in place.
          if (textAdded(event, el).includes(",")) {
            return api.internal.take(el.value, "input-change", event)
          }

          store.set({ marked: null, note: "" })
        },
        compositionend: (event, { api, el }) => {
          if (el instanceof HTMLInputElement && event.data.includes(",")) {
            api.internal.take(el.value, "input-change", event)
          }
        },
        // Read here because the field itself would join a pasted column into one line.
        paste: (event, { api, el }) => {
          const text = event.clipboardData?.getData("text/plain").replaceAll(/\r\n?/g, "\n").trim() ?? ""

          if (!(el instanceof HTMLInputElement) || !/[,\n]/.test(text)) {
            return
          }

          event.preventDefault()
          const { value, selectionStart, selectionEnd } = el
          const start = selectionStart ?? value.length
          api.internal.take(value.slice(0, start) + text + value.slice(selectionEnd ?? start), "paste", event)
        },
        keydown: (event, { api, el }) => {
          const modified = event.ctrlKey || event.altKey || event.metaKey

          if (!(el instanceof HTMLInputElement) || isComposing(event) || modified) {
            return
          }

          if (event.key === "Enter") {
            event.preventDefault()
            api.internal.take(el.value, "keyboard", event)

            return
          }

          // The other keys edit the text while there is some.
          if (el.value === "" && api.internal.press(event, el.matches(":dir(rtl)"))) {
            event.preventDefault()
          }
        },
        blur: (_event, { store }) => store.set({ marked: null })
      }
    }),
    clear: slot({
      present: (state) => state.value.length > 0 && !state.disabled,
      attrs: (state) => ({ type: "button", "aria-label": `Clear ${state.label}` }),
      press: ({ api }, event) => {
        const field = api.internal.field()

        if (field) {
          field.value = ""
        }

        api.clear("clear-press", event)
        field?.focus()
      }
    }),
    status: slot({
      role: "status",
      attrs: (_state, part) => ({ id: `${part.id}-status` }),
      bind: (el, { store }) =>
        liveText(el, store, ({ marked, note }) => (marked === null ? note : `${marked} is marked. Delete removes it.`))
    })
  }),
  agent: { actions: ["add", "remove", "clear"] }
})

createParts(tagsInput, {
  root: {
    tag: "ui-tags-input",
    display: "block",
    state: { value: { get: (api) => api.getValue(), set: (api, value: Array<string>) => api.setValue(value) } },
    api: ["getValue", "setValue", "add", "remove", "clear"]
  },
  control: { tag: "ui-tags-input-control", display: "block" },
  list: { tag: "ui-tags-input-list", display: "contents" },
  input: { tag: "ui-tags-input-field", display: "contents", target: wrappedChild("input") },
  clear: { tag: "ui-tags-input-clear", display: "contents", target: wrappedButton },
  status: { tag: "ui-tags-input-status", display: "block" }
})

export { type TagsInputOptions }
