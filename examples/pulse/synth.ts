import { INSTRUMENTS, type InstrumentId } from "./instruments.ts"
import { LOUDNESS } from "./loudness.ts"
import type { Definition, Recipe } from "./recipes.ts"
import { tempoOf, type Note, type Song } from "./score.ts"
import { timeOf } from "./clock.ts"

const VELOCITY = { ghost: 0.38, normal: 0.75, accent: 1.1 }
/** Notes one track may have ringing at once; past this, the oldest gives way. */
const VOICES = 8
/** Plucked strings kept ready to replay, up to a megabyte each; past this, the oldest goes. */
const STRINGS = 64

type Tone = Extract<Recipe, { kind: "tone" }>
type Plucked = Extract<Recipe, { kind: "string" }>
type Drum = Extract<Recipe, { kind: "drum" }>

type Channel = {
  level: GainNode
  pan: StereoPannerNode
  echo: GainNode
  reverb: GainNode
  last: number
  voices: Voice[]
}
type Voice = { gate: GainNode; end: number }
/** One note as a recipe plays it. `from` is the pitch it slides from, or 0. */
type Press = {
  instrument: InstrumentId
  keys: number[]
  out: AudioNode
  time: number
  hold: number
  decay: number
  from: number
}

const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** Turns notes into sound on any audio context: live for playing, offline for export and measuring. */
export class Synth {
  readonly analyser: AnalyserNode
  #master: GainNode
  #tone: BiquadFilterNode
  #echo: DelayNode
  #feedback: GainNode
  #reverb: ConvolverNode
  #hall = 0
  #delay = 0
  #noise: AudioBuffer
  #strings = new Map<string, AudioBuffer>()
  #waves = new Map<number[], PeriodicWave>()
  /** By track name, so a note keeps ringing while other tracks come, go or move. */
  #channels = new Map<string, Channel>()
  #song?: Song

  constructor(readonly ctx: BaseAudioContext) {
    this.#master = ctx.createGain()
    this.#master.gain.value = 0.5
    this.#tone = ctx.createBiquadFilter()
    this.#tone.type = "lowpass"
    const glue = ctx.createDynamicsCompressor()
    glue.threshold.value = -16
    glue.ratio.value = 3
    glue.attack.value = 0.008
    glue.release.value = 0.18
    // LIMIT covers inputs up to 4, so a loud mix rounds off smoothly.
    const headroom = ctx.createGain()
    headroom.gain.value = 1 / 4
    const limit = this.#bend(LIMIT)
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 2048
    this.analyser.smoothingTimeConstant = 0.78
    this.#master.connect(this.#tone).connect(glue).connect(headroom).connect(limit)
    limit.connect(this.analyser).connect(ctx.destination)

    this.#echo = ctx.createDelay(4)
    this.#feedback = ctx.createGain()
    const wet = ctx.createBiquadFilter()
    wet.type = "bandpass"
    wet.frequency.value = 1800
    wet.Q.value = 0.6
    this.#echo.connect(wet).connect(this.#feedback).connect(this.#echo)
    wet.connect(this.#master)
    this.#reverb = ctx.createConvolver()
    this.#reverb.connect(this.#master)

    this.#noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = this.#noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }

  /** Takes the song's mix and space. Call it after any change to them; notes are passed to play. */
  apply(song: Song) {
    const now = this.ctx.currentTime
    this.#song = song
    this.#tone.frequency.setTargetAtTime(this.#audible(song.kit === "dust" ? 5200 : 19000), now, 0.05)
    this.#feedback.gain.setTargetAtTime(song.feedback / 100, now, 0.05)
    if (this.#hall !== song.hall) {
      this.#hall = song.hall
      this.#reverb.buffer = this.#impulse(song.hall)
    }
    const names = new Set(song.tracks.map((track) => track.name))
    for (const [name, channel] of this.#channels) {
      if (names.has(name)) continue
      this.#fade(channel)
      this.#channels.delete(name)
    }
    for (const track of song.tracks) {
      const channel = this.#channels.get(track.name) ?? this.#channel()
      this.#channels.set(track.name, channel)
      channel.level.gain.setTargetAtTime(track.muted ? 0 : (track.level / 100) ** 1.5, now, 0.015)
      channel.pan.pan.setTargetAtTime(track.pan / 100, now, 0.015)
      channel.echo.gain.setTargetAtTime(track.echo / 100, now, 0.015)
      channel.reverb.gain.setTargetAtTime(track.reverb / 100, now, 0.015)
    }
  }

  /** Times the echo to the section's own tempo. */
  setEcho(song: Song, section: number, time: number) {
    const delay = Math.min(3.9, (60 / tempoOf(song, section)) * song.echo)
    if (delay === this.#delay) return
    if (this.#delay) this.#echo.delayTime.setTargetAtTime(delay, time, 0.08)
    else this.#echo.delayTime.value = delay
    this.#delay = delay
  }

  /** Silences everything, including notes already scheduled. */
  silence() {
    for (const channel of this.#channels.values()) this.#fade(channel)
    this.#channels.clear()
    if (this.#song) this.apply(this.#song)
  }

  /** `hold` is how long the note is held, in seconds. */
  play(row: number, note: Note, time: number, hold: number) {
    const track = this.#song?.tracks[row]
    const channel = track && this.#channels.get(track.name)
    if (!track || !channel || track.muted) return
    const { recipe, home }: Definition = INSTRUMENTS[track.instrument]
    const gate = this.ctx.createGain()
    gate.gain.value = VELOCITY[note.dynamic] * LOUDNESS[track.instrument]
    gate.connect(channel.level)
    const keys = note.keys.map((key) => key + track.pitch)
    const decay = track.decay / 100
    // Percussion sits at its own pitch on its home note, and other notes tune it from there.
    const ratio = 2 ** ((keys[0]! - home) / 12)
    const slides = note.slide || (recipe.kind === "tone" && recipe.glide)
    const { instrument } = track
    const press = { instrument, keys, out: gate, time, hold, decay, from: slides ? channel.last : 0 }
    let end: number
    if (recipe.kind === "tone") end = this.#playTone(recipe, press)
    else if (recipe.kind === "string") end = this.#playString(recipe, press)
    else if (recipe.kind === "drum") end = this.#playDrum(recipe, gate, time, ratio, decay)
    else end = this.#playKit(instrument, gate, time, ratio, decay)
    channel.last = hertz(keys.at(-1)!)
    this.#steal(channel, { gate, end }, time)
  }

  #steal(channel: Channel, voice: Voice, time: number) {
    const ringing = channel.voices.filter((other) => other.end > time)
    if (ringing.length >= VOICES) ringing.shift()!.gate.gain.setTargetAtTime(0, time, 0.01)
    channel.voices = [...ringing, voice]
  }

  #channel(): Channel {
    const { ctx } = this
    const channel: Channel = {
      level: ctx.createGain(),
      pan: ctx.createStereoPanner(),
      echo: ctx.createGain(),
      reverb: ctx.createGain(),
      last: 0,
      voices: []
    }
    for (const node of [channel.level, channel.echo, channel.reverb]) node.gain.value = 0
    channel.level.connect(channel.pan).connect(this.#master)
    channel.pan.connect(channel.echo).connect(this.#echo)
    channel.pan.connect(channel.reverb).connect(this.#reverb)
    return channel
  }

  #fade({ level, pan }: Channel) {
    level.gain.cancelScheduledValues(this.ctx.currentTime)
    level.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015)
    // An offline context has no wall clock to wait on, and is thrown away whole.
    if (this.ctx instanceof AudioContext) setTimeout(() => pan.disconnect(), 200)
  }

  #impulse(seconds: number) {
    const { sampleRate } = this.ctx
    const length = Math.ceil(sampleRate * seconds)
    const buffer = this.ctx.createBuffer(2, length, sampleRate)
    for (const side of [0, 1]) {
      const data = buffer.getChannelData(side)
      let smooth = 0
      for (let i = 0; i < length; i++) {
        const age = i / length
        // Walls and air take the treble first, so the tail gets darker as it fades.
        smooth += (Math.random() * 2 - 1 - smooth) * (0.75 - age * 0.6)
        data[i] = smooth * 10 ** (-3 * age)
      }
    }
    return buffer
  }

  #bend(table: Float32Array<ArrayBuffer>) {
    // The Web Audio factory's name is fixed by the platform, so it's looked up by string.
    const node = this.ctx["createWaveShaper"]()
    node.curve = table
    node.oversample = "2x"
    return node
  }

  /** A filter can't be set above half the sample rate. */
  #audible(frequency: number) {
    return Math.min(frequency, this.ctx.sampleRate * 0.45)
  }

  #filter(type: BiquadFilterType, frequency: number, q = 0.7) {
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = this.#audible(frequency)
    filter.Q.value = q
    return filter
  }

  #noiseSource(time: number, end: number) {
    const source = this.ctx.createBufferSource()
    source.buffer = this.#noise
    source.loop = true
    source.start(time, Math.random())
    source.stop(end)
    return source
  }

  #lfo(rate: number, depth: number, target: AudioParam[], time: number, end: number, onset: number) {
    const lfo = this.ctx.createOscillator()
    const amount = this.ctx.createGain()
    lfo.frequency.value = rate
    amount.gain.setValueAtTime(0, time)
    amount.gain.linearRampToValueAtTime(depth, time + onset)
    lfo.connect(amount)
    for (const param of target) amount.connect(param)
    lfo.start(time)
    lfo.stop(end)
  }

  /** A distortion amp: gain into a soft clipper, then the speaker's narrow range. */
  #amp(drive: number, out: AudioNode) {
    const amp = this.#bend(driveTable(drive))
    if (drive > 5) amp.connect(this.#filter("highpass", 85)).connect(this.#filter("lowpass", 5200)).connect(out)
    else amp.connect(out)
    return amp
  }

  #playTone(recipe: Tone, { instrument, keys, out, time, hold, decay, from }: Press) {
    const { ctx } = this
    const [attack, fall, sustain, release] = recipe.env
    const off = time + Math.max(hold, attack + 0.01)
    const end = off + release * decay * 1.4 + 0.02
    const top = hertz(keys.at(-1)!)
    const envelope = ctx.createGain()
    const peak = 1 / Math.sqrt(keys.length)
    envelope.gain.setValueAtTime(0, time)
    envelope.gain.linearRampToValueAtTime(peak, time + attack)
    envelope.gain.setTargetAtTime(peak * sustain, time + attack, (fall * decay) / 3)
    envelope.gain.setTargetAtTime(0, off, (release * decay) / 5)

    const [open, settled, sweep] = recipe.cutoff
    // Never below the note itself, or high notes vanish.
    const filter = this.#filter("lowpass", Math.max(open, top * 1.5), recipe.q)
    filter.frequency.setValueAtTime(filter.frequency.value, time)
    filter.frequency.setTargetAtTime(this.#audible(Math.max(settled, top * 1.5)), time, sweep / 2)
    filter.connect(envelope)

    let tail: AudioNode = envelope
    if (recipe.tremolo) {
      const wobble = ctx.createGain()
      const [rate, depth] = recipe.tremolo
      wobble.gain.value = 1 - depth / 2
      this.#lfo(rate, depth / 2, [wobble.gain], time, end, 0.01)
      envelope.connect(wobble)
      tail = wobble
    }
    tail.connect(out)
    // Before the envelope, so a held note keeps its grit as it fades.
    const body = recipe.drive ? this.#amp(recipe.drive, filter) : filter

    let input: AudioNode = body
    if (recipe.formants) {
      input = ctx.createGain()
      for (const [frequency, level] of recipe.formants) {
        // Singers raise a resonance to meet a note above it.
        const vowel = this.#filter("bandpass", Math.max(frequency, top), 7)
        const strength = ctx.createGain()
        strength.gain.value = level * 3
        input.connect(vowel).connect(strength).connect(body)
      }
    }

    const [copies, cents] = recipe.unison ?? [1, 0]
    const wave = instrument === "pluck" && this.#song?.kit === "dust" ? "triangle" : recipe.wave
    const crisp = instrument === "pluck" && this.#song?.kit === "crisp"
    const detunes: AudioParam[] = []
    for (const key of keys) {
      const pitch = hertz(key)
      for (let copy = 0; copy < copies; copy++) {
        const osc = ctx.createOscillator()
        if (Array.isArray(wave)) osc.setPeriodicWave(this.#wave(wave))
        else osc.type = wave
        osc.frequency.setValueAtTime(pitch, time)
        if (from) {
          osc.frequency.setValueAtTime(from, time)
          osc.frequency.exponentialRampToValueAtTime(pitch, time + Math.min(0.09, hold / 2))
        }
        if (copies > 1) osc.detune.value = cents * (copy / (copies - 1) - 0.5)
        detunes.push(osc.detune)
        const level = ctx.createGain()
        level.gain.value = 1 / Math.sqrt(copies)
        osc.connect(level).connect(input)
        osc.start(time)
        osc.stop(end)
        if (recipe.fm) {
          const [ratio, depth] = crisp ? [3.5, 3] : recipe.fm
          const modulator = ctx.createOscillator()
          const amount = ctx.createGain()
          modulator.frequency.value = pitch * ratio
          amount.gain.setValueAtTime(pitch * depth, time)
          amount.gain.setTargetAtTime(sustain * pitch * depth * 0.5, time, fall / 3)
          modulator.connect(amount).connect(osc.frequency)
          modulator.start(time)
          modulator.stop(end)
        }
      }
    }
    if (recipe.vibrato) this.#lfo(recipe.vibrato[0], recipe.vibrato[1], detunes, time, end, Math.min(0.35, hold))
    if (recipe.breath) {
      const air = ctx.createGain()
      air.gain.value = recipe.breath
      const colour = recipe.breath > 1 ? this.#filter("highpass", 200) : this.#filter("bandpass", top * 2, 0.8)
      this.#noiseSource(time, end).connect(colour).connect(air).connect(body)
    }
    return end
  }

  #wave(partials: number[]) {
    let wave = this.#waves.get(partials)
    if (!wave) {
      const imag = new Float32Array([0, ...partials])
      this.#waves.set(partials, (wave = this.ctx.createPeriodicWave(new Float32Array(imag.length), imag)))
    }
    return wave
  }

  #playString(recipe: Plucked, { instrument, keys, out, time, hold, decay, from }: Press) {
    const { ctx } = this
    const off = time + Math.max(hold, 0.02)
    const release = recipe.release * decay
    const end = off + release * 1.4
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(1 / Math.sqrt(keys.length), time)
    envelope.gain.setTargetAtTime(0, off, release / 5)
    envelope.connect(out)
    const speaker = this.#filter("lowpass", recipe.cutoff ?? 9000)
    speaker.connect(envelope)
    // The whole chord goes through one amp: the notes distorting each other is the sound.
    const input = recipe.drive ? this.#amp(recipe.drive, speaker) : speaker
    for (const [i, key] of keys.entries()) {
      const source = ctx.createBufferSource()
      const buffer = this.#string(recipe, instrument, key, decay)
      source.buffer = buffer
      // The loop is a whole number of samples long, so playback speed carries the exact pitch.
      const { sampleRate } = ctx
      const rate = (hertz(key) * (Math.round(sampleRate / hertz(key)) + 0.5)) / sampleRate
      source.playbackRate.value = rate
      const start = time + i * (recipe.strum ?? 0)
      if (from) {
        source.playbackRate.setValueAtTime((rate * from) / hertz(key), start)
        source.playbackRate.exponentialRampToValueAtTime(rate, start + 0.09)
      }
      source.connect(input)
      source.start(start)
      source.stop(Math.max(end, start + 0.05))
    }
    return end
  }

  #string(recipe: Plucked, id: InstrumentId, key: number, decay: number) {
    const cacheKey = `${id}:${key}:${decay}`
    const cached = this.#strings.get(cacheKey)
    if (cached) return cached
    const { sampleRate } = this.ctx
    const frequency = hertz(key)
    // Low strings ring longer than high ones.
    const ring = recipe.ring * decay * Math.min(1.6, Math.max(0.4, (220 / frequency) ** 0.4))
    const length = Math.ceil(sampleRate * Math.min(6, ring * 1.1))
    const buffer = this.ctx.createBuffer(1, length, sampleRate)
    const data = buffer.getChannelData(0)
    const period = Math.round(sampleRate / frequency)
    let smooth = 0
    let mean = 0
    for (let i = 0; i < period; i++) {
      smooth += (Math.random() * 2 - 1 - smooth) * (0.08 + recipe.bright * 0.9)
      data[i] = smooth
      mean += smooth / period
    }
    let peak = 0
    for (let i = 0; i < period; i++) peak = Math.max(peak, Math.abs((data[i]! -= mean)))
    for (let i = 0; i < period; i++) data[i]! /= peak
    const loss = 10 ** (-3 / (frequency * ring))
    for (let i = period; i < length; i++)
      data[i] = loss * 0.5 * (data[i - period]! + data[Math.max(0, i - period - 1)]!)
    if (this.#strings.size >= STRINGS) this.#strings.delete(this.#strings.keys().next().value!)
    this.#strings.set(cacheKey, buffer)
    return buffer
  }

  #strike(param: AudioParam, time: number, peak: number, end: number, attack = 0.001) {
    param.setValueAtTime(0.0001, time)
    param.exponentialRampToValueAtTime(peak, time + attack)
    param.exponentialRampToValueAtTime(0.0001, Math.max(end, time + attack + 0.004))
  }

  #playDrum(recipe: Drum, out: AudioNode, start: number, ratio: number, decay: number) {
    const { ctx } = this
    let last = start
    const strokes = recipe.strokes ?? [0]
    for (const stroke of strokes) {
      const time = start + stroke
      for (const [frequency, level, seconds] of recipe.tones ?? []) {
        const end = time + seconds * decay
        const osc = ctx.createOscillator()
        const amp = ctx.createGain()
        osc.type = recipe.wave ?? "sine"
        osc.frequency.setValueAtTime(frequency * ratio * (recipe.bend ?? 1), time)
        osc.frequency.exponentialRampToValueAtTime(frequency * ratio, time + Math.min(0.09, seconds))
        this.#strike(amp.gain, time, level, end)
        osc.connect(amp).connect(out)
        osc.start(time)
        osc.stop(end + 0.02)
        last = Math.max(last, end)
      }
      for (const [type, frequency, q, level, seconds] of recipe.noise ?? []) {
        const end = time + seconds * decay
        const amp = ctx.createGain()
        this.#strike(amp.gain, time, level, end)
        this.#noiseSource(time, end + 0.02)
          .connect(this.#filter(type, frequency * ratio, q))
          .connect(amp)
          .connect(out)
        last = Math.max(last, end)
      }
    }
    return last
  }

  /** The five drums the Kit menu recolors. */
  #playKit(id: InstrumentId, out: AudioNode, time: number, ratio: number, decay: number) {
    const dust = this.#song?.kit === "dust"
    const crisp = this.#song?.kit === "crisp"
    if (id === "kick") {
      const recipe: Drum = {
        kind: "drum",
        tones: [[44, 1, crisp ? 0.32 : 0.48]],
        bend: 3.75,
        noise: [["bandpass", 2400, 0.7, crisp ? 0.4 : 0.2, 0.012]]
      }
      return this.#playDrum(recipe, out, time, ratio, decay)
    }
    if (id === "snare") {
      const recipe: Drum = {
        kind: "drum",
        wave: "triangle",
        tones: [[160, 0.6, 0.12]],
        bend: 1.375,
        noise: [["highpass", dust ? 900 : 1600, 0.7, 0.75, 0.22]]
      }
      return this.#playDrum(recipe, out, time, ratio, decay)
    }
    if (id === "clap") {
      const end = time + 0.3 * decay
      const amp = this.ctx.createGain()
      amp.gain.setValueAtTime(0.0001, time)
      for (const offset of [0, 0.011, 0.023]) {
        amp.gain.setValueAtTime(0.9, time + offset)
        amp.gain.exponentialRampToValueAtTime(0.15, time + offset + 0.009)
      }
      amp.gain.exponentialRampToValueAtTime(0.0001, end)
      this.#noiseSource(time, end + 0.02)
        .connect(this.#filter("bandpass", 1400 * ratio, 1.2))
        .connect(amp)
        .connect(out)
      return end
    }
    const seconds = id === "open-hat" ? 0.42 : crisp ? 0.04 : 0.07
    const recipe: Drum = { kind: "drum", noise: [["highpass", dust ? 5200 : 7600, 0.7, 0.5, seconds]] }
    return this.#playDrum(recipe, out, time, ratio, decay)
  }
}

function tableOf(bend: (x: number) => number) {
  const table = new Float32Array(2048)
  for (let i = 0; i < table.length; i++) table[i] = bend((i / (table.length - 1)) * 2 - 1)
  return table
}

const LIMIT = tableOf((x) => Math.tanh(x * 4) * 0.88)
const drives = new Map<number, Float32Array<ArrayBuffer>>()
function driveTable(drive: number) {
  let table = drives.get(drive)
  if (!table) drives.set(drive, (table = tableOf((x) => Math.tanh(x * drive))))
  return table
}

/** Plays what starts within a step: a note on it, and any triplet or 32nd before the next. */
export function playStep(synth: Synth, song: Song, section: number, step: number, from: number) {
  synth.setEcho(song, section, from + timeOf(song, section, step))
  for (const [row, notes] of song.sections[section]!.notes.entries())
    for (const note of notes) {
      if (Math.floor(note.at) !== step) continue
      const start = timeOf(song, section, note.at)
      synth.play(row, note, from + start, timeOf(song, section, note.at + note.len) - start)
    }
}
