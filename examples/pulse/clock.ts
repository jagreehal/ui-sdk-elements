import { barOf, tempoOf, type Song } from "./score.ts"

/** When a step of a pattern falls, in seconds from its bar line. Swing stretches the first half of each eighth and squeezes the second. */
export function timeOf(song: Song, pattern: number, at: number) {
  const swing = song.swing / 100
  const half = at % 2
  const swung = half < 1 ? half * swing : (2 - half) * swing
  return ((at + swung) * 15) / tempoOf(song, pattern)
}

/** A step about to play. `start` is its pattern's bar line, in seconds on the audio clock. */
export type Tick = { step: number; bar: number; pattern: number; start: number }

/** Walks a song step by step. Each step follows the last by the current tempo, so changes mid-bar stay in time. */
export class Clock {
  #step = 0
  #bar = 0
  #next = 0

  rewind(time: number) {
    this.#step = 0
    this.#bar = 0
    this.#next = time
  }

  /** The steps that fall before `until`. `open` is the pattern to repeat when `loop` is on or the song has no order. */
  *due(song: Song, open: number, loop: boolean, now: number, until: number): Generator<Tick> {
    // After a sleep or a hidden tab, playing resumes from now.
    if (this.#next < now - 0.05) this.#next = now + 0.02
    const place = () => {
      const bar = song.order.length ? this.#bar % song.order.length : 0
      return { bar, pattern: loop ? open : (song.order[bar] ?? open) }
    }
    while (this.#next < until) {
      let at = place()
      if (this.#step >= barOf(song, at.pattern).steps) {
        this.#step = 0
        this.#bar++
        at = place()
      }
      const sixteenth = 15 / tempoOf(song, at.pattern)
      yield { step: this.#step, ...at, start: this.#next - this.#step * sixteenth }
      this.#next += sixteenth
      this.#step++
    }
  }
}
