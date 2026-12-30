import { lengthOf, tempoOf, type Song } from "./score.ts"

/** When a step of a section falls, in seconds from where it starts. Swing stretches the first half of each eighth and squeezes the second. */
export function timeOf(song: Song, section: number, at: number) {
  const swing = song.swing / 100
  const half = at % 2
  const swung = half < 1 ? half * swing : (2 - half) * swing
  return ((at + swung) * 15) / tempoOf(song, section)
}

/** A step about to play. `turn` is its place in the song order; `start` is when its section began, in seconds. */
export type Tick = { step: number; turn: number; section: number; start: number }

/** Walks a song step by step. Each step follows the last by the current tempo, so changes mid-bar stay in time. */
export class Clock {
  #step = 0
  #turn = 0
  #next = 0

  rewind(time: number) {
    this.#step = 0
    this.#turn = 0
    this.#next = time
  }

  /** The steps that fall before `until`. `open` is the section to repeat when `loop` is on or the song has no order. */
  *due(song: Song, open: number, loop: boolean, now: number, until: number): Generator<Tick> {
    // After a sleep or a hidden tab, playing resumes from now.
    if (this.#next < now - 0.05) this.#next = now + 0.02
    const place = () => {
      const turn = song.order.length ? this.#turn % song.order.length : 0
      return { turn, section: loop ? open : (song.order[turn] ?? open) }
    }
    while (this.#next < until) {
      let at = place()
      if (this.#step >= lengthOf(song, at.section)) {
        this.#step = 0
        this.#turn++
        at = place()
      }
      const sixteenth = 15 / tempoOf(song, at.section)
      yield { step: this.#step, ...at, start: this.#next - this.#step * sixteenth }
      this.#next += sixteenth
      this.#step++
    }
  }
}
