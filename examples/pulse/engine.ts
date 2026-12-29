import { Clock, timeOf, type Tick } from "./clock.ts"
import { tempoOf, type Note, type Song } from "./score.ts"
import { playStep, Synth } from "./synth.ts"

const LOOKAHEAD = 0.12

export class Engine {
  playing = false
  /** The open pattern, which repeats when `loop` is on or the song has no order. */
  pattern = 0
  loop = false

  #synth?: Synth
  #ctx?: AudioContext
  #wanted = false
  #clock = new Clock()
  /** Steps scheduled but not heard yet, with the time each sounds. */
  #ahead: (Tick & { time: number })[] = []
  #timer?: ReturnType<typeof setInterval>

  constructor(public song: Song) {}

  get analyser() {
    return this.#synth?.analyser
  }

  #setup() {
    this.#ctx ??= new AudioContext({ latencyHint: "interactive" })
    if (!this.#synth) {
      this.#synth = new Synth(this.#ctx)
      this.#synth.apply(this.song)
    }
    return { ctx: this.#ctx, synth: this.#synth }
  }

  /** Hears a change to the mix, the space or the tracks. Notes ring on, except on a removed or renamed track. */
  refresh() {
    this.#synth?.apply(this.song)
  }

  #now() {
    return this.#ctx?.currentTime ?? 0
  }

  /** The latest step to have sounded since the last call. */
  reached(): Tick | undefined {
    const now = this.#now()
    let last: Tick | undefined
    while (this.#ahead.length && this.#ahead[0]!.time <= now) last = this.#ahead.shift()
    return last
  }

  async start() {
    const { ctx } = this.#setup()
    this.#wanted = true
    // Before the person has used the page, resume() waits for their first gesture; Stop in between cancels.
    await ctx.resume()
    if (this.playing || !this.#wanted) return
    this.playing = true
    this.#clock.rewind(ctx.currentTime + 0.06)
    this.#timer = setInterval(() => this.#schedule(), 25)
    this.#schedule()
  }

  /** Cuts off what is ringing and, if playing, goes back to the first bar. */
  restart() {
    this.#synth?.silence()
    this.#ahead = []
    if (this.playing) this.#clock.rewind(this.#now() + 0.06)
  }

  stop() {
    this.#wanted = false
    this.playing = false
    this.#ahead = []
    clearInterval(this.#timer)
    this.#synth?.silence()
  }

  /** Plays one note now, for hearing it as it's written. */
  audition(row: number, note: Note) {
    const { ctx, synth } = this.#setup()
    void ctx.resume()
    synth.setEcho(this.song, this.pattern, ctx.currentTime)
    synth.play(row, note, ctx.currentTime + 0.02, (note.len * 15) / tempoOf(this.song, this.pattern))
  }

  // Schedules a little ahead on the audio clock, so timing never depends on the main thread.
  #schedule() {
    const { ctx, synth } = this.#setup()
    const now = ctx.currentTime
    for (const tick of this.#clock.due(this.song, this.pattern, this.loop, now, now + LOOKAHEAD)) {
      playStep(synth, this.song, tick.pattern, tick.step, tick.start)
      this.#ahead.push({ ...tick, time: tick.start + timeOf(this.song, tick.pattern, tick.step) })
    }
  }
}
