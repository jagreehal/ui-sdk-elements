import { definePrimitive, dispatch, elements, idPart, isComposing } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"

// The page's own fieldsets, shown one at a time. Native radios, checkboxes and text fields hold the answers.

/** Each question's value, with the values picked and the text typed. A skipped one has none. */
type Answers = Record<string, Array<string>>

type QuestionnaireOptions = {
  onComplete?: (answers: Answers, details: ChangeDetails<"submit" | "imperative">) => void
}

type QuestionnaireState = { questions: Array<string>; step: number; error: string }

type QuestionProps = { value: string; required?: boolean }

const inputsOf = (question: Element) => [...question.querySelectorAll("input")]

const isChoice = (input: HTMLInputElement) => input.type === "radio" || input.type === "checkbox"

const valuesOf = (question: Element) =>
  inputsOf(question).flatMap((input) => {
    const value = isChoice(input) ? input.value : input.value.trim()

    return value === "" || (isChoice(input) && !input.checked) ? [] : [value]
  })

function fill(question: Element, values: ReadonlyArray<string>) {
  const inputs = inputsOf(question)
  const choices = inputs.filter((input) => isChoice(input))
  const text = values.filter((value) => !choices.some((choice) => choice.value === value))

  for (const input of inputs) {
    if (isChoice(input)) {
      input.checked = values.includes(input.value)
    } else {
      input.value = text.join(", ")
    }
  }
}

// These have their own use for Enter and letters.
const usesKeys = (target: EventTarget | null) =>
  target instanceof Element && target.closest("a, button, select, summary, textarea, [contenteditable]") !== null

const isShortcut = (event: KeyboardEvent) => event.ctrlKey || event.altKey || event.metaKey

const isTyped = (target: EventTarget | null) => target instanceof HTMLInputElement && !isChoice(target)

/** One answer: a choice and typed text replace each other. */
function keepOne(question: Element, changed: EventTarget | null) {
  const inputs = inputsOf(question)
  const input = inputs.find((other) => other === changed)

  if (!input || !inputs.some(({ type }) => type === "radio")) {
    return
  }

  for (const other of inputs) {
    if (isChoice(input) && !isChoice(other)) {
      other.value = ""
    }

    if (!isChoice(input) && input.value && isChoice(other)) {
      other.checked = false
    }
  }
}

const questionnaire = definePrimitive({
  name: "questionnaire",
  options: { onComplete: "callback" },
  state: (_options: QuestionnaireOptions): QuestionnaireState => ({
    questions: [],
    step: 0,
    error: ""
  }),
  api: (context) => {
    const { store } = context
    const questions = () => elements<QuestionProps>(context, "question")
    const current = () => questions().at(store.get().step)

    const getAnswers = (): Answers =>
      Object.fromEntries(questions().map(({ el, props }) => [props.value, valuesOf(el)]))

    const show = (step: number) => {
      const next = step < 0 ? undefined : questions().at(step)

      if (!next) {
        return
      }

      store.set({ step, error: "" })
      // Focus goes to the new question, so it's read out and its letters work.
      next.el.hidden = false
      next.el.querySelector("fieldset")?.focus()
    }

    const advance = (event?: Event) => {
      const { step } = store.get()

      if (step < questions().length - 1) {
        return show(step + 1)
      }

      store.set({ error: "" })
      dispatch(context, "onComplete", getAnswers(), { reason: event ? "submit" : "imperative", event })
    }

    return {
      getAnswers,
      /** Answers the question on show: choices by value, anything else as typed text. */
      answer(...values: Array<string>) {
        const question = current()

        if (question) {
          fill(question.el, values)
        }

        store.set({ error: "" })
      },
      next(event?: Event) {
        const question = current()

        if (!question) {
          return
        }

        if (question.props.required !== true || valuesOf(question.el).length > 0) {
          return advance(event)
        }

        const choices = inputsOf(question.el).some((input) => isChoice(input))
        store.set({ error: choices ? "Choose an answer to go on." : "Type an answer to go on." })
      },
      previous: () => show(store.get().step - 1),
      skip(event?: Event) {
        const question = current()

        if (!question || question.props.required === true) {
          return
        }

        fill(question.el, [])
        advance(event)
      },
      /** Empties every answer and goes back to the first question. */
      reset() {
        for (const { el } of questions()) {
          fill(el, [])
        }

        show(0)
      },
      internal: {
        canSkip: () => current()?.props.required !== true,
        /** Questions can come and go, so the order is the page's. The one on show stays while it's there. */
        refresh() {
          const before = store.get()
          const values = questions().map(({ props }) => props.value)
          const kept = values.indexOf(before.questions.at(before.step) ?? "")
          store.set({
            questions: values,
            step: kept === -1 ? Math.max(0, Math.min(before.step, values.length - 1)) : kept,
            error: kept === -1 ? "" : before.error
          })
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({}),
    progress: slot({
      bind: (el, { store }) =>
        liveText(el, store, ({ questions, step }) => `Question ${step + 1} of ${questions.length}`)
    }),
    question: slot<QuestionProps>({
      props: { value: "string", required: "boolean" },
      attrs: (state, { props }) => ({ hidden: state.questions[state.step] === props.value ? undefined : "" }),
      on: {
        input: (event, { el, store }) => {
          if (el) {
            keepOne(el, event.target)
          }

          if (store.get().error) {
            store.set({ error: "" })
          }
        },
        keydown: (event, { api, el }) => {
          if (isComposing(event) || isShortcut(event) || usesKeys(event.target)) {
            return
          }

          if (event.key === "Enter") {
            event.preventDefault()

            // Held down, it would run through the questions.
            if (!event.repeat) {
              api.next(event)
            }

            return
          }

          const choice = el?.querySelector<HTMLInputElement>(
            `[data-key="${CSS.escape(event.key.toUpperCase())}"] input`
          )

          if (!choice || isTyped(event.target)) {
            return
          }

          event.preventDefault()

          if (!event.repeat) {
            choice.click()
          }
        }
      },
      bind: (el, { api, id, props, store }) => {
        const fieldset = el.querySelector("fieldset")
        const description = el.querySelector("[data-slot=questionnaire-description]")

        if (description) {
          description.id ||= `${id}-${idPart(props.value)}-description`
        }

        if (fieldset) {
          fieldset.tabIndex = -1
        }

        inputsOf(el)
          .filter((input) => isChoice(input))
          // Past Z there's no letter to press.
          .slice(0, 26)
          .forEach((input, index) => input.closest("label")?.setAttribute("data-key", String.fromCharCode(65 + index)))

        const describe = () => {
          const { error, questions, step } = store.get()
          const wrong = error !== "" && questions[step] === props.value
          const ids = [description?.id, wrong ? `${id}-error` : ""].filter(Boolean).join(" ")

          if (ids) {
            fieldset?.setAttribute("aria-describedby", ids)
          } else {
            fieldset?.removeAttribute("aria-describedby")
          }
        }

        describe()
        api.internal.refresh()
        const unsubscribe = store.subscribe(describe)

        return () => {
          unsubscribe()
          queueMicrotask(() => api.internal.refresh())
        }
      }
    }),
    error: slot({
      role: "alert",
      attrs: (state, part) => ({ id: `${part.id}-error`, hidden: state.error ? undefined : "" }),
      bind: (el, { store }) => liveText(el, store, ({ error }) => error)
    }),
    previous: slot({
      present: (state) => state.step > 0,
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.previous()
    }),
    skip: slot({
      present: (_state, { api }) => api.internal.canSkip(),
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.skip(event)
    }),
    next: slot({
      present: (state) => state.step < state.questions.length - 1,
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.next(event)
    }),
    submit: slot({
      present: (state) => state.step === state.questions.length - 1,
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.next(event)
    })
  }),
  agent: { actions: ["answer", "next", "previous", "skip", "reset"] }
})

const button = { display: "contents", target: wrappedButton } as const

createParts(questionnaire, {
  root: {
    tag: "ui-questionnaire",
    display: "block",
    api: ["getAnswers", "answer", "next", "previous", "skip", "reset"]
  },
  progress: { tag: "ui-questionnaire-progress", display: "block" },
  question: { tag: "ui-questionnaire-question", display: "block" },
  error: { tag: "ui-questionnaire-error", display: "block" },
  previous: { tag: "ui-questionnaire-previous", ...button },
  skip: { tag: "ui-questionnaire-skip", ...button },
  next: { tag: "ui-questionnaire-next", ...button },
  submit: { tag: "ui-questionnaire-submit", ...button }
})

export { type Answers, type QuestionnaireOptions }
