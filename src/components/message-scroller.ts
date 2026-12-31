import { createStickToBottom, definePrimitive } from "@ui-sdk/core"
import type { StickToBottomState } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

// A conversation that follows its newest message while the reader is at the end, stays put once they scroll up,
// and offers a button back.

type MessageScrollerOptions = {
  /** How many messages the reader has sent. A new one takes the view to the end. */
  sent?: number
}

const isAway = (state: StickToBottomState) => !state.following && !state.atBottom

const messageScroller = definePrimitive({
  name: "message-scroller",
  options: { sent: "number" },
  state: (_options: MessageScrollerOptions): StickToBottomState => ({ following: true, atBottom: true, unseen: false }),
  api: (context) => {
    const stick = createStickToBottom({ threshold: 8, onChange: (state) => context.store.set(state) })
    let { sent } = context.options()
    context.onOptions((options) => {
      if (options.sent === sent) {
        return
      }

      sent = options.sent
      stick.scrollToBottom()
    })

    return {
      stick,
      scrollToEnd: () => stick.scrollToBottom(),
      /** The button leaves the tab order at the end, so focus goes to the text. */
      jump() {
        stick.scrollToBottom()
        context.element("viewport")?.focus({ preventScroll: true })
      }
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-away": isAway(state) ? "" : undefined }) }),
    viewport: slot({
      role: "region",
      attrs: () => ({ tabindex: "0" }),
      bind: (el, { api }) => api.stick.connect(el)
    }),
    jump: slot({
      attrs: (state) => ({
        type: "button",
        inert: isAway(state) ? undefined : "",
        "data-unseen": state.unseen ? "" : undefined
      }),
      press: ({ api }) => api.jump()
    })
  }),
  agent: { actions: ["scrollToEnd"] }
})

createParts(messageScroller, {
  root: { tag: "ui-message-scroller", display: "block", api: ["scrollToEnd"] },
  viewport: { tag: "ui-message-scroller-viewport", display: "block" },
  jump: { tag: "ui-message-scroller-jump", display: "contents", target: wrappedButton }
})

export { type MessageScrollerOptions }
