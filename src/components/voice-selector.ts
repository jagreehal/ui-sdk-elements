import { createChange, definePrimitive } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import "@ui-sdk/web/command"
import "@ui-sdk/web/dialog"

// Picks a voice from a `<ui-command>` in a `<ui-dialog>`. It plays no sound itself: on `samplechange`, play the sample
// of the voice in `detail.value`, or stop when it's null.

type Reason = "item-press" | "close-press" | "imperative"

type VoiceSelectorOptions = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: ChangeDetails<Reason>) => void
  /** The voice whose sample is playing. Closing the dialog stops it. */
  sample?: string | null
  defaultSample?: string | null
  onSampleChange?: (sample: string | null, details: ChangeDetails<Reason>) => void
}

type VoiceSelectorState = { value: string | null; sample: string | null }

/** Runs `run` when voices come or go, such as once a list has loaded. */
const watchVoices = (root: Element | null, run: () => void) => {
  const observer = new MutationObserver(run)

  if (root) {
    observer.observe(root, { childList: true, subtree: true })
  }

  return () => observer.disconnect()
}

const voiceSelector = definePrimitive({
  name: "voice-selector",
  options: {
    value: "string",
    defaultValue: "string",
    onValueChange: "callback",
    sample: "string",
    defaultSample: "string",
    onSampleChange: "callback"
  },
  state: (options: VoiceSelectorOptions): VoiceSelectorState => ({
    value: options.defaultValue ?? null,
    sample: options.defaultSample ?? null
  }),
  api: (context) => {
    const change = createChange(context)

    return {
      getValue: () => context.store.get().value,
      setValue: (value: string, reason: Reason = "imperative", event?: Event) =>
        void change("value", value, { reason, event }),
      getSample: () => context.store.get().sample,
      setSample(sample: string | null, reason: Reason = "imperative", event?: Event) {
        if (sample !== context.store.get().sample) {
          change("sample", sample, { reason, event })
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      bind: (el, { api, store }) => {
        const dialog = el.querySelector("ui-dialog")
        const command = el.querySelector("ui-command")

        const pick = (event: CustomEvent<{ value: string }>) => {
          api.setValue(event.detail.value, "item-press", event)
          // `api.close` reports `openchange`, which stops the sample.
          dialog?.api.close()
        }

        const close = (event: CustomEvent<{ value: boolean }>) => {
          if (event.detail.value) {
            return
          }

          api.setSample(null, "close-press", event)

          // It opens on the whole list next time.
          if (command) {
            command.query = ""
          }
        }

        const mark = () => {
          for (const item of el.querySelectorAll("ui-command-item")) {
            item.toggleAttribute("data-current", item.getAttribute("value") === store.get().value)
          }
        }

        mark()
        const unsubscribe = store.subscribe(mark)
        const unwatch = watchVoices(el, mark)
        command?.addEventListener("action", pick)
        dialog?.addEventListener("openchange", close)

        return () => {
          unsubscribe()
          unwatch()
          command?.removeEventListener("action", pick)
          dialog?.removeEventListener("openchange", close)
          api.setSample(null)
        }
      }
    }),
    /** The chosen voice's name, from its command's `label`. What's written inside shows until one is chosen. */
    value: slot({
      bind: (el, { store }) => {
        const placeholder = el.textContent
        const root = el.closest("ui-voice-selector")

        const show = () => {
          const { value } = store.get()
          const items = root?.querySelectorAll("ui-command-item") ?? []
          const item = [...items].find((each) => each.getAttribute("value") === value)
          const name = item?.getAttribute("label") ?? placeholder

          // Writing it is a change in the selector too, so only a new name is written.
          if (el.textContent !== name) {
            el.textContent = name
          }
        }

        show()
        const unsubscribe = store.subscribe(show)
        const unwatch = watchVoices(root, show)

        return () => {
          unsubscribe()
          unwatch()
          el.textContent = placeholder
        }
      }
    }),
    sample: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { props }) => ({ type: "button", "aria-pressed": String(state.sample === props.value) }),
      press: ({ api, props }, event) => {
        // The button sits in a command, which a press here must not run.
        event?.preventDefault()
        event?.stopPropagation()
        api.setSample(api.getSample() === props.value ? null : props.value, "item-press", event)
      },
      on: {
        // Enter on the button would run the highlighted command too.
        keydown: (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.stopPropagation()
          }
        }
      }
    })
  }),
  agent: { actions: ["setValue"] }
})

createParts(voiceSelector, {
  root: {
    tag: "ui-voice-selector",
    display: "block",
    api: ["setValue", "setSample"],
    state: {
      value: { get: (api) => api.getValue(), set: (api, value: string) => api.setValue(value) },
      sample: { get: (api) => api.getSample(), set: (api, sample: string | null) => api.setSample(sample) }
    }
  },
  value: { tag: "ui-voice-selector-value" },
  sample: { tag: "ui-voice-selector-sample", target: wrappedButton, display: "contents" }
})

export type { VoiceSelectorOptions }
