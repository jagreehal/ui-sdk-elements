import { definePrimitive, isComposing } from "@ui-sdk/core"
import { createParts, wrappedButton, wrappedChild } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"
import {
  barOf,
  createControls,
  fillRange,
  formatTime,
  heard,
  keyAction,
  readMedia,
  unread,
  watchMedia
} from "./media.ts"
import type { MediaState } from "./media.ts"

// Controls for the `<audio>` or `<video>` inside it. The media element keeps the truth: the player only mirrors what
// it reports, so it follows changes made anywhere.

const hasModifier = (event: KeyboardEvent) => event.ctrlKey || event.altKey || event.metaKey

const isField = (target: EventTarget | null) =>
  target instanceof Element && target.closest("input, select, textarea, [contenteditable]") !== null

const audioPlayer = definePrimitive({
  name: "audio-player",
  state: (): MediaState => ({ ...unread }),
  api: (context) => {
    const media = () => context.element("root")?.querySelector<HTMLMediaElement>("audio, video") ?? null

    const controls = createControls(media)

    return {
      ...controls,
      media,
      keydown(event: KeyboardEvent) {
        if (event.defaultPrevented || isComposing(event) || hasModifier(event)) {
          return
        }

        const bar = barOf(event.target)

        // A field of the page's own keeps its keys.
        if (bar === null && isField(event.target)) {
          return
        }

        const action = keyAction(event, bar, controls)

        if (action) {
          event.preventDefault()
          action()
        }
      }
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: (state) => ({
        "data-state": state.playback,
        "data-silent": heard(state) === 0 ? "" : undefined,
        // Time runs left to right in every language's players.
        dir: "ltr"
      }),
      on: { keydown: (event, { api }) => api.keydown(event) },
      bind: (el, { api, store }) => watchMedia(el, api.media, (media) => store.set(readMedia(media)))
    }),
    play: slot({
      attrs: (state) => {
        const name = state.playback === "playing" ? "Pause" : "Play"

        return { type: "button", "aria-label": name, title: `${name} (K)`, "aria-keyshortcuts": "K" }
      },
      press: ({ api }) => api.toggle()
    }),
    skip: slot<{ seconds: number }>({
      props: { seconds: "number" },
      attrs: (state, { props }) => {
        const name = `${props.seconds < 0 ? "Back" : "Forward"} ${Math.abs(props.seconds)} seconds`
        const key = props.seconds < 0 ? "J" : "L"
        // The keys skip 10, so only those buttons name one.
        const keyed = Math.abs(props.seconds) === 10

        return {
          type: "button",
          "aria-label": name,
          title: keyed ? `${name} (${key})` : name,
          "aria-keyshortcuts": keyed ? key : undefined,
          disabled: state.duration === null ? "" : undefined
        }
      },
      press: ({ api, props }) => api.skip(props.seconds)
    }),
    mute: slot({
      attrs: (state) => {
        const name = heard(state) === 0 ? "Unmute" : "Mute"

        return { type: "button", "aria-label": name, title: `${name} (M)`, "aria-keyshortcuts": "M" }
      },
      press: ({ api }) => api.toggleMute()
    }),
    seek: slot({
      attrs: (state) => ({
        "data-player-bar": "seek",
        "aria-label": "Seek",
        "aria-valuetext": `${formatTime(state.time)} of ${formatTime(state.duration)}`,
        disabled: state.duration === null ? "" : undefined
      }),
      on: {
        input: (event, { api }) => event.target instanceof HTMLInputElement && api.seek(event.target.valueAsNumber)
      },
      bind: (el, { store }) => fillRange(el, store, (state) => [state.time, state.duration ?? 0])
    }),
    volume: slot({
      attrs: (state) => ({
        "data-player-bar": "volume",
        "aria-label": "Volume",
        "aria-valuetext": `${Math.round(heard(state) * 100)}%`
      }),
      on: {
        input: (event, { api }) => event.target instanceof HTMLInputElement && api.setVolume(event.target.valueAsNumber)
      },
      bind: (el, { store }) => fillRange(el, store, (state) => [heard(state), 1])
    }),
    time: slot({ bind: (el, { store }) => liveText(el, store, ({ time }) => formatTime(time)) }),
    duration: slot({ bind: (el, { store }) => liveText(el, store, ({ duration }) => formatTime(duration)) }),
    error: slot({ role: "alert", attrs: (state) => ({ hidden: state.playback === "failed" ? undefined : "" }) })
  }),
  agent: { actions: ["play", "pause", "seek", "skip", "setVolume"] }
})

createParts(audioPlayer, {
  root: {
    tag: "ui-audio-player",
    display: "block",
    api: ["play", "pause", "toggle", "seek", "skip", "setVolume", "toggleMute"]
  },
  play: { tag: "ui-audio-player-play", display: "contents", target: wrappedButton },
  skip: { tag: "ui-audio-player-skip", display: "contents", target: wrappedButton },
  mute: { tag: "ui-audio-player-mute", display: "contents", target: wrappedButton },
  seek: { tag: "ui-audio-player-seek", display: "contents", target: wrappedChild("input") },
  volume: { tag: "ui-audio-player-volume", display: "contents", target: wrappedChild("input") },
  time: "ui-audio-player-time",
  duration: "ui-audio-player-duration",
  error: { tag: "ui-audio-player-error", display: "block" }
})
