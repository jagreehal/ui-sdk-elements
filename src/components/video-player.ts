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

// Controls for the page's own <video>. The state only mirrors what the video reports, so anything else that plays,
// seeks or mutes it stays in step.

type VideoState = MediaState & { captions: "none" | "off" | "on" }

const captionsOf = (video: HTMLVideoElement) =>
  Array.from(video.textTracks).find(({ kind }) => kind === "captions" || kind === "subtitles")

const captionStateOf = (video: HTMLVideoElement | null) => {
  const track = video && captionsOf(video)

  if (!track) {
    return "none"
  }

  return track.mode === "showing" ? "on" : "off"
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("textarea, select, input:not([type=range], [type=checkbox])"))

const videoPlayer = definePrimitive({
  name: "video-player",
  state: (): VideoState => ({ ...unread, captions: "none" }),
  api: (context) => {
    const video = () => context.element("root")?.querySelector("video") ?? null
    const controls = createControls(video)

    const toggleCaptions = () => {
      const media = video()
      const track = media && captionsOf(media)

      if (track) {
        track.mode = track.mode === "showing" ? "hidden" : "showing"
      }
    }

    const ownAction = (key: string, target: EventTarget | null) => {
      if (key === " " && target instanceof HTMLVideoElement) {
        return controls.toggle
      }

      return key.toLowerCase() === "c" && context.store.get().captions !== "none" ? toggleCaptions : undefined
    }

    return {
      ...controls,
      video,
      toggleCaptions,
      keydown(event: KeyboardEvent) {
        if (event.ctrlKey || event.altKey || event.metaKey || isComposing(event) || isEditable(event.target)) {
          return
        }

        const action = keyAction(event, barOf(event.target), controls) ?? ownAction(event.key, event.target)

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
      // Time runs left to right in every language's players.
      attrs: (state) => ({
        dir: "ltr",
        "data-state": state.playback,
        "data-muted": heard(state) === 0 ? "" : undefined
      }),
      on: { keydown: (event, { api }) => api.keydown(event) },
      bind: (el, { api, store }) => {
        const tracks = api.video()?.textTracks
        const listening = new AbortController()
        const captions = () => captionStateOf(api.video())

        for (const name of ["change", "addtrack", "removetrack"]) {
          tracks?.addEventListener(name, () => store.set({ captions: captions() }), { signal: listening.signal })
        }

        const unwatch = watchMedia(el, api.video, (video) => store.set({ ...readMedia(video), captions: captions() }))

        return () => {
          listening.abort()
          unwatch()
        }
      }
    }),
    screen: slot({
      attrs: () => ({ tabindex: "0" }),
      on: { click: (_event, { api }) => api.toggle() }
    }),
    play: slot({ press: ({ api }) => api.toggle() }),
    mute: slot({ press: ({ api }) => api.toggleMute() }),
    captions: slot({
      attrs: (state) => ({
        "aria-pressed": String(state.captions === "on"),
        "data-pressed": state.captions === "on" ? "" : undefined,
        disabled: state.captions === "none" ? "" : undefined
      }),
      press: ({ api }) => api.toggleCaptions()
    }),
    /** Skips `seconds`, back when it's negative. */
    skip: slot<{ seconds?: number }>({
      props: { seconds: "number" },
      attrs: (state) => ({ disabled: state.duration === null ? "" : undefined }),
      press: ({ api, props }) => api.skip(props.seconds ?? 10)
    }),
    seek: slot({
      attrs: ({ time, duration }) => ({
        "data-player-bar": "seek",
        "aria-valuetext": `${formatTime(time)} of ${formatTime(duration)}`,
        disabled: duration === null ? "" : undefined
      }),
      on: {
        input: (event, { api }) => event.target instanceof HTMLInputElement && api.seek(event.target.valueAsNumber)
      },
      bind: (el, { store }) => fillRange(el, store, ({ time, duration }) => [time, duration ?? 0])
    }),
    volume: slot({
      attrs: (state) => ({
        "data-player-bar": "volume",
        "aria-valuetext": `${Math.round(heard(state) * 100)}%`
      }),
      on: {
        input: (event, { api }) => event.target instanceof HTMLInputElement && api.setVolume(event.target.valueAsNumber)
      },
      bind: (el, { store }) => fillRange(el, store, (state) => [heard(state), 1])
    }),
    time: slot({ bind: (el, { store }) => liveText(el, store, ({ time }) => formatTime(time)) }),
    duration: slot({ bind: (el, { store }) => liveText(el, store, ({ duration }) => formatTime(duration)) }),
    /** Says the file couldn't be played. Hidden unless it couldn't. */
    error: slot({ role: "alert", attrs: (state) => ({ hidden: state.playback === "failed" ? undefined : "" }) })
  }),
  agent: { actions: ["play", "pause", "seek", "setVolume", "toggleCaptions"] }
})

createParts(videoPlayer, {
  root: { tag: "ui-video-player", display: "block", api: ["play", "pause", "seek", "setVolume", "toggleCaptions"] },
  screen: { tag: "ui-video-player-screen", display: "contents", target: wrappedChild("video") },
  play: { tag: "ui-video-player-play", display: "contents", target: wrappedButton },
  mute: { tag: "ui-video-player-mute", display: "contents", target: wrappedButton },
  captions: { tag: "ui-video-player-captions", display: "contents", target: wrappedButton },
  skip: { tag: "ui-video-player-skip", display: "contents", target: wrappedButton },
  seek: { tag: "ui-video-player-seek", display: "contents", target: wrappedChild("input") },
  volume: { tag: "ui-video-player-volume", display: "contents", target: wrappedChild("input") },
  time: "ui-video-player-time",
  duration: "ui-video-player-duration",
  error: { tag: "ui-video-player-error", display: "block" }
})

export type { VideoState as VideoPlayerState }
