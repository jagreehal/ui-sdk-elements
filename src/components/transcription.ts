import { createChange, createRovingFocus, definePrimitive, elements } from "@ui-sdk/core"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts, wrappedButton } from "@ui-sdk/web"

// A transcript that follows an `<audio>` or `<video>`, or the `time` you set. Pressing a phrase moves the player to it.

type TranscriptionOptions = {
  /** The id of the audio or video it follows. Without one, set `time` and listen for `timechange`. */
  media?: string
  /** Where the player is, in seconds. */
  time?: number
  defaultTime?: number
  /** A phrase was pressed: the second it starts at. */
  onTimeChange?: (time: number, details: ChangeDetails<"item-press" | "imperative">) => void
}

type TranscriptionState = { time: number; /** The phrase with the tab stop. */ focused: string | null }

type SegmentProps = { id: string; start: number; end: number }

const transcription = definePrimitive({
  name: "transcription",
  options: { media: "string", time: "number", defaultTime: "number", onTimeChange: "callback" },
  state: (options: TranscriptionOptions): TranscriptionState => ({
    time: options.defaultTime ?? 0,
    focused: null
  }),
  api: (context) => {
    const change = createChange(context)

    /** The last phrase that has started, so a pause between two keeps the one before it. */
    const current = () => {
      const segments = elements<SegmentProps>(context, "segment")
      const { time } = context.store.get()
      let last = segments.at(0)

      for (const segment of segments) {
        if (segment.props.start <= time) {
          last = segment
        }
      }

      return last
    }

    const roving = createRovingFocus(context, {
      slot: "segment",
      key: "focused",
      orientation: () => "both",
      remember: false,
      preferred: (item) => item.key === current()?.key
    })

    const player = () => {
      const el = document.getElementById(context.options().media ?? "")

      return el instanceof HTMLMediaElement ? el : null
    }

    return {
      current,
      roving,
      player,
      getTime: () => context.store.get().time,
      setTime: (time: number) => context.store.set({ time }),
      seek(time: number, event?: Event) {
        const moved = change("time", time, { reason: event ? "item-press" : "imperative", event })
        const media = player()

        if (media && moved) {
          media.currentTime = time
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      bind: (el, { api, store }) => {
        // Media events don't bubble, but the document can capture them, so a player that comes or changes later counts.
        const follow = ({ target }: Event) => {
          const media = api.player()

          if (media && target === media) {
            api.setTime(media.currentTime)
          }
        }

        document.addEventListener("timeupdate", follow, true)
        document.addEventListener("seeking", follow, true)
        let shown = api.current()?.el

        // Scrolls the transcript's own box, never the page.
        const reveal = () => {
          const segment = api.current()?.el

          if (!segment || segment === shown) {
            return
          }

          shown = segment
          const outer = el.getBoundingClientRect()
          const inner = segment.getBoundingClientRect()

          if (inner.top >= outer.top && inner.bottom <= outer.bottom) {
            return
          }

          el.scrollBy({
            top: inner.top - outer.top - outer.height / 3,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
          })
        }

        const unsubscribe = store.subscribe(reveal)

        return () => {
          document.removeEventListener("timeupdate", follow, true)
          document.removeEventListener("seeking", follow, true)
          unsubscribe()
        }
      }
    }),
    segment: slot<SegmentProps>({
      props: { id: "id", start: "number", end: "number" },
      attrs: (state, part) => {
        const { time } = state
        const { start, end } = part.props
        const active = time >= start && time < end
        const idle = time >= end ? "past" : "future"

        return {
          type: "button",
          tabindex: part.api.roving.tabIndex(state, part),
          "data-state": active ? "active" : idle,
          "aria-current": active ? "time" : undefined
        }
      },
      press: ({ api, props }, event) => api.seek(props.start, event),
      on: {
        keydown: (event, { api, el }) => {
          if (el) {
            api.roving.keydown(event, el)
          }
        }
      },
      bind: (el, part) => part.api.roving.bind(el, part)
    })
  }),
  agent: { actions: ["seek"] }
})

createParts(transcription, {
  root: {
    tag: "ui-transcription",
    display: "block",
    api: ["seek"],
    state: { time: { get: (api) => api.getTime(), set: (api, time: number) => api.setTime(time) } }
  },
  segment: { tag: "ui-transcription-segment", target: wrappedButton, display: "contents" }
})

export type { TranscriptionOptions }
