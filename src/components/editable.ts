import { createChange, definePrimitive, isComposing } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton, wrappedChild } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"

// Text that turns into a field when pressed. The native input holds the draft, so it submits with a form by its own name.

type Reason = "submit" | "blur" | "imperative"

type EditableOptions = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: ChangeDetails<Reason>) => void
  /** Names the text, the field and the buttons: "Name" gives "Edit Name" and "Save Name". */
  label?: string
  placeholder?: string
}

type EditableState = { value: string; editing: boolean; label: string; placeholder: string }

const editable = definePrimitive({
  name: "editable",
  options: {
    value: "string",
    defaultValue: "string",
    onValueChange: "callback",
    label: "string",
    placeholder: "string"
  },
  state: (options: EditableOptions): EditableState => ({
    value: options.defaultValue ?? "",
    editing: false,
    label: options.label ?? "Text",
    placeholder: options.placeholder ?? "Empty"
  }),
  sync: (options) => ({ label: options.label ?? "Text", placeholder: options.placeholder ?? "Empty" }),
  api: (context) => {
    const change = createChange(context)
    let restoring = false

    const close = (refocus: boolean) => {
      restoring = refocus
      context.store.set({ editing: false })
    }

    return {
      getValue: () => context.store.get().value,
      setValue: (value: string, reason: Reason = "imperative", event?: Event) =>
        change("value", value, { reason, event }),
      edit: () => context.store.set({ editing: true }),
      cancel: () => close(true),
      internal: {
        /** Closes first, so the blur that hiding the field causes saves nothing. */
        save(reason: Reason, event?: Event) {
          const field = context.element("input")

          if (!context.store.get().editing || !(field instanceof HTMLInputElement)) {
            return
          }

          const { value } = field
          close(reason === "submit")
          change("value", value, { reason, event })
        },
        takeFocusBack: () => {
          const was = restoring
          restoring = false

          return was
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-editing": state.editing ? "" : undefined }) }),
    preview: slot({
      present: (state) => !state.editing,
      attrs: (state) => ({
        type: "button",
        "aria-label": `${state.label}: ${state.value || state.placeholder}`,
        "data-empty": state.value === "" ? "" : undefined
      }),
      press: ({ api }) => api.edit(),
      bind: (el, { api, store }) => {
        const release = liveText(el, store, ({ value, placeholder }) => value || placeholder)

        if (api.internal.takeFocusBack()) {
          el.focus()
        }

        return release
      }
    }),
    trigger: slot({
      present: (state) => !state.editing,
      attrs: (state) => ({ type: "button", "aria-label": `Edit ${state.label}` }),
      press: ({ api }) => api.edit()
    }),
    // Hidden rather than absent while closed, so a form still gets the saved text.
    input: slot({
      attrs: (state) => ({ "aria-label": state.label, hidden: state.editing ? undefined : "" }),
      on: {
        keydown: (event, { api }) => {
          if (isComposing(event) || (event.key !== "Enter" && event.key !== "Escape")) {
            return
          }

          event.preventDefault()

          if (event.key === "Escape") {
            api.cancel()
          } else {
            api.internal.save("submit", event)
          }
        },
        blur: (event, { api }) => api.internal.save("blur", event)
      },
      bind: (el, { api, store }) => {
        if (!(el instanceof HTMLInputElement)) {
          return
        }

        let open = store.get().editing
        const { ownerDocument } = el
        // What a form's reset goes back to.
        el.defaultValue ||= store.get().value

        const show = () => {
          const { editing, value } = store.get()

          if (!editing) {
            el.value = value
          } else if (!open) {
            el.hidden = false
            el.focus()
            el.select()
          }

          open = editing
        }

        // The form resets the field after this event, unless a listener cancels it.
        const reset = (event: Event) =>
          setTimeout(() => {
            if (event.target === el.form && !event.defaultPrevented) {
              store.set({ editing: false })
              api.setValue(el.defaultValue)
              show()
            }
          })

        show()
        const unsubscribe = store.subscribe(show)
        ownerDocument.addEventListener("reset", reset)

        return () => {
          unsubscribe()
          ownerDocument.removeEventListener("reset", reset)
        }
      }
    }),
    // Both are for the pointer: Escape and Enter do the same, and Tab out of the field saves.
    cancel: slot({
      present: (state) => state.editing,
      attrs: (state) => ({ type: "button", tabindex: "-1", "aria-label": `Cancel ${state.label}` }),
      press: ({ api }) => api.cancel(),
      // Focus stays in the field, whose blur would save.
      on: { mousedown: (event) => event.preventDefault() }
    }),
    submit: slot({
      present: (state) => state.editing,
      attrs: (state) => ({ type: "button", tabindex: "-1", "aria-label": `Save ${state.label}` }),
      press: ({ api }, event) => api.internal.save("submit", event),
      on: { mousedown: (event) => event.preventDefault() }
    })
  }),
  agent: { actions: ["setValue"] }
})

const button = { display: "contents", target: wrappedButton } as const

createParts(editable, {
  root: {
    tag: "ui-editable",
    display: "block",
    state: { value: { get: (api) => api.getValue(), set: (api, value: string) => api.setValue(value) } },
    api: ["getValue", "setValue", "edit", "cancel"]
  },
  preview: { tag: "ui-editable-preview", ...button },
  trigger: { tag: "ui-editable-trigger", ...button },
  input: { tag: "ui-editable-input", display: "contents", target: wrappedChild("input") },
  cancel: { tag: "ui-editable-cancel", ...button },
  submit: { tag: "ui-editable-submit", ...button }
})

export { type EditableOptions }
