import { definePrimitive, dispatch } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { liveLabel, liveText } from "./live-text.ts"

// A microphone button that types what people say into the field it names, with the browser's speech recognition.
// Firefox has no recognition, so the button is disabled there and the status says why.

type Details = ChangeDetails<"speech">

type SpeechInputOptions = {
  /** The id of the text field that gets each phrase. Without one, listen for `heard`. */
  field?: string
  /** The button's name while it listens: "Stop voice input" by default. */
  stopLabel?: string
  /** Each phrase once it's final. Cancel it to keep it out of the field. */
  onHeard?: (text: string, details: Details) => void
  /** Why it couldn't listen, in words. The status part shows it too. */
  onFail?: (reason: string, details: Details) => void
}

type SpeechInputState = { phase: "idle" | "listening" | "stopping" | "unsupported"; stopLabel: string; status: string }

// The part of the browser's speech recognition used here, which TypeScript's DOM types leave out.
type Results = Event & {
  resultIndex: number
  results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>
}

type Recognition = {
  lang: string
  continuous: boolean
  start: () => void
  stop: () => void
  abort: () => void
  addEventListener(type: "result", listener: (event: Results) => void): void
  addEventListener(type: "error", listener: (event: Event & { error: string }) => void): void
  addEventListener(type: "end", listener: () => void): void
}

type Recognizer = new () => Recognition

declare global {
  interface Window {
    SpeechRecognition?: Recognizer
    /** Chrome's and Safari's. */
    webkitSpeechRecognition?: Recognizer
  }
}

const findRecognizer = () => window.SpeechRecognition ?? window.webkitSpeechRecognition

const notAllowed = "This page isn't allowed to use the microphone. Allow it in your browser's site settings."

const reasons = new Map([
  ["not-allowed", notAllowed],
  ["service-not-allowed", notAllowed],
  ["audio-capture", "No microphone was found."],
  ["no-speech", "Nothing was heard. Press the microphone and try again."],
  ["network", "Speech recognition needs a connection, and there isn't one."],
  ["language-not-supported", "This browser can't recognize that language."]
])

const speechInput = definePrimitive({
  name: "speech-input",
  options: { field: "string", stopLabel: "string", onHeard: "callback", onFail: "callback" },
  state: (options: SpeechInputOptions): SpeechInputState => ({
    phase: "idle",
    stopLabel: options.stopLabel ?? "Stop voice input",
    status: ""
  }),
  sync: (options) => ({ stopLabel: options.stopLabel ?? "Stop voice input" }),
  api: (context) => {
    let active: Recognition | undefined

    const fail = (reason: string, event?: Event) => {
      context.store.set({ status: reason })
      dispatch(context, "onFail", reason, { reason: "speech", event })
    }

    /** Adds the phrase to the field, whole or not at all: half of one would read as a mistake. */
    const type = (text: string) => {
      const { field: id } = context.options()
      const field = id === undefined ? null : document.getElementById(id)

      if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) {
        return
      }

      const value = `${field.value} ${text}`.trim()

      if (field.maxLength >= 0 && value.length > field.maxLength) {
        context.store.set({ status: `"${text}" wasn't added. It takes ${field.maxLength} characters.` })

        return
      }

      field.value = value
      field.dispatchEvent(new Event("input", { bubbles: true }))
      context.store.set({ status: `Heard "${text}".` })
    }

    const stop = () => {
      if (context.store.get().phase !== "listening") {
        return
      }

      context.store.set({ phase: "stopping" })
      active?.stop()
    }

    const start = () => {
      const Recognizer = findRecognizer()

      if (!Recognizer || context.store.get().phase !== "idle") {
        return
      }

      const recognition = new Recognizer()
      recognition.lang = context.element("root")?.closest<HTMLElement>("[lang]")?.lang ?? ""
      recognition.continuous = true
      // The last phrase can arrive after the press that stops it.
      recognition.addEventListener("result", (event) => {
        for (const result of Array.from(event.results).slice(event.resultIndex)) {
          const text = result[0].transcript.trim()

          if (result.isFinal && text && !dispatch(context, "onHeard", text, { reason: "speech", event })) {
            type(text)
          }
        }
      })
      recognition.addEventListener("error", (event) => {
        if (event.error !== "aborted") {
          fail(reasons.get(event.error) ?? "Speech recognition stopped working. Try again.", event)
        }
      })
      recognition.addEventListener("end", () => {
        if (active !== recognition) {
          return
        }

        active = undefined
        context.store.set({ phase: "idle" })
      })
      active = recognition
      context.store.set({ phase: "listening", status: "" })
      recognition.start()
    }

    return {
      start,
      stop,
      toggle: () => (context.store.get().phase === "listening" ? stop() : start()),
      /** Says so when the browser has no recognition, and lets go of the microphone when the button leaves. */
      connect() {
        if (!findRecognizer() && context.store.get().phase !== "unsupported") {
          context.store.set({ phase: "unsupported" })
          fail("This browser can't turn speech into text. Chrome, Edge and Safari can.")
        }

        return () => {
          const recognition = active
          active = undefined
          recognition?.abort()

          if (recognition) {
            context.store.set({ phase: "idle" })
          }
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ "data-state": state.phase }),
      bind: (_el, { api }) => api.connect()
    }),
    button: slot({
      attrs: ({ phase }) => ({
        type: "button",
        disabled: phase === "unsupported" ? "" : undefined,
        "data-state": phase
      }),
      bind: (el, { store }) =>
        liveLabel(el, store, ({ phase, stopLabel }) =>
          phase === "listening" || phase === "stopping" ? stopLabel : null
        ),
      press: ({ api }) => api.toggle()
    }),
    status: slot({
      role: "status",
      bind: (el, { store }) => {
        const hint = el.textContent

        // The page's own words come back when it listens again, so an old problem doesn't stay.
        const unsubscribe = liveText(el, store, ({ status }) => status || hint)

        return () => {
          unsubscribe()
          el.textContent = hint
        }
      }
    })
  }),
  agent: { actions: ["stop"] }
})

createParts(speechInput, {
  root: { tag: "ui-speech-input", display: "block", api: ["start", "stop", "toggle"] },
  button: { tag: "ui-speech-input-button", target: wrappedButton, display: "contents" },
  status: { tag: "ui-speech-input-status", display: "block" }
})

export type { SpeechInputOptions }
