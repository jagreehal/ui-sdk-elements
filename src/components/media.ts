import { clamp } from "@ui-sdk/core/number"
import type { Source } from "./live-text.ts"

// What ui-audio-player and ui-video-player share. The media element keeps the truth: a player mirrors what it reports.

type MediaState = {
  playback: "paused" | "playing" | "failed"
  time: number
  /** `null` until the length is known, and for a live stream. */
  duration: number | null
  volume: number
  muted: boolean
}

const unread: MediaState = { playback: "paused", time: 0, duration: null, volume: 1, muted: false }

const mediaEvents = [
  "loadedmetadata",
  "durationchange",
  "play",
  "pause",
  "ended",
  "timeupdate",
  "seeked",
  "volumechange",
  "emptied",
  "error"
]

const playbackOf = (media: HTMLMediaElement) => {
  if (media.error !== null || media.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
    return "failed"
  }

  return media.paused ? "paused" : "playing"
}

const readMedia = (media: HTMLMediaElement): MediaState => ({
  playback: playbackOf(media),
  time: media.currentTime,
  duration: Number.isFinite(media.duration) ? media.duration : null,
  volume: media.volume,
  muted: media.muted
})

const heard = ({ muted, volume }: Pick<MediaState, "muted" | "volume">): number => (muted ? 0 : volume)

/** `4` as `0:04`, `3671` as `1:01:11`, and `null` as `--:--`. */
function formatTime(seconds: number | null): string {
  if (seconds === null) {
    return "--:--"
  }

  const whole = Math.floor(seconds)
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor(whole / 60) % 60
  const rest = String(whole % 60).padStart(2, "0")

  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`
}

type Controls = {
  play: () => void
  pause: () => void
  toggle: () => void
  /** Goes to a second, kept inside the length. */
  seek: (time: number) => void
  skip: (seconds: number) => void
  setVolume: (volume: number) => void
  louder: (by: number) => void
  toggleMute: () => void
}

/** What the buttons, bars and keys do to the element `find` gives. */
function createControls(find: () => HTMLMediaElement | null): Controls {
  const seek = (time: number) => {
    const media = find()

    if (media && Number.isFinite(media.duration)) {
      media.currentTime = clamp(time, 0, media.duration)
    }
  }

  const setVolume = (volume: number) => {
    const media = find()

    if (media) {
      media.volume = clamp(volume, 0, 1)
      media.muted = false
    }
  }

  // A refusal needs no message: the element stays paused, and says so.
  const play = () =>
    void find()
      ?.play()
      .catch(() => undefined)

  const pause = () => find()?.pause()

  return {
    play,
    pause,
    seek,
    setVolume,
    toggle: () => (find()?.paused === false ? pause() : play()),
    skip: (seconds) => seek((find()?.currentTime ?? 0) + seconds),
    louder: (by) => {
      const media = find()

      if (media) {
        setVolume(heard(media) + by)
      }
    },
    toggleMute: () => {
      const media = find()

      if (!media) {
        return
      }

      if (heard(media) === 0) {
        setVolume(media.volume || 0.5)
      } else {
        media.muted = true
      }
    }
  }
}

type Bar = "seek" | "volume" | null

/** The `data-player-bar` a key was pressed on. */
const barOf = (target: EventTarget | null): Bar => {
  const bar = target instanceof Element ? target.closest("[data-player-bar]")?.getAttribute("data-player-bar") : null

  return bar === "seek" || bar === "volume" ? bar : null
}

const steps = new Map([
  ["ArrowLeft", { seconds: -5, volume: -0.05 }],
  ["ArrowRight", { seconds: 5, volume: 0.05 }],
  ["ArrowDown", { seconds: -5, volume: -0.05 }],
  ["ArrowUp", { seconds: 5, volume: 0.05 }],
  ["PageDown", { seconds: -10, volume: -0.5 }],
  ["PageUp", { seconds: 10, volume: 0.5 }]
])

/** What a key does on a bar, or anywhere else in the player. Undefined when it's not the player's. */
function keyAction({ key, shiftKey }: KeyboardEvent, bar: Bar, controls: Controls): (() => void) | undefined {
  if (key === "Home" || key === "End") {
    const end = key === "End"

    return () => (bar === "volume" ? controls.setVolume(end ? 1 : 0) : controls.seek(end ? Infinity : 0))
  }

  const step = steps.get(key)

  if (!step) {
    return new Map([
      ["k", controls.toggle],
      ["j", () => controls.skip(-10)],
      ["l", () => controls.skip(10)],
      ["m", controls.toggleMute]
    ]).get(key.toLowerCase())
  }

  // Off the bars, Page Up and Page Down scroll the page.
  if (bar === null && key.startsWith("Page")) {
    return undefined
  }

  if (bar === "volume" || (bar === null && /Up|Down/.test(key))) {
    return () => controls.louder(step.volume)
  }

  return () => controls.skip(bar === "seek" && shiftKey ? 2 * step.seconds : step.seconds)
}

/** Calls `report` with the element now and each time it changes. Returns a cleanup. */
function watchMedia(
  root: HTMLElement,
  find: () => HTMLMediaElement | null,
  report: (media: HTMLMediaElement) => void
): () => void {
  const listening = new AbortController()
  let measuring = false

  const read = () => {
    const media = find()

    if (!media) {
      return
    }

    // A MediaRecorder file carries no length. Jumping past its end makes the browser work it out. It has to say it's a
    // recording: a live stream looks the same and has no end to find.
    if (media.duration === Infinity && media.hasAttribute("data-recorded") && !measuring) {
      measuring = true
      media.currentTime = Number.MAX_SAFE_INTEGER
    }

    if (measuring && (media.duration !== Infinity || media.error !== null)) {
      measuring = false
      media.currentTime = 0
    }

    if (!measuring) {
      report(media)
    }
  }

  // Media events don't bubble, but they can be captured on the way in.
  for (const name of mediaEvents) {
    root.addEventListener(name, read, { capture: true, signal: listening.signal })
  }

  read()

  return () => listening.abort()
}

/** Keeps a range input on the state's value, with `--fill` for the painted part of its track. */
function fillRange<State>(
  el: HTMLElement,
  store: Source<State>,
  range: (state: State) => [value: number, max: number]
): (() => void) | undefined {
  if (!(el instanceof HTMLInputElement)) {
    return
  }

  el.min = "0"
  el.step = "any"

  const write = () => {
    const [value, max] = range(store.get())
    el.max = String(max)
    el.value = String(value)
    el.style.setProperty("--fill", `${max > 0 ? (value / max) * 100 : 0}%`)
  }

  write()

  return store.subscribe(write)
}

export { barOf, createControls, fillRange, formatTime, heard, keyAction, readMedia, unread, watchMedia }

export type { MediaState }
