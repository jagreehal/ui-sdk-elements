// What a sound is made of. synth.ts plays these recipes; instruments.ts and percussion.ts fill them in.

type Wave = "sine" | "triangle" | "sawtooth" | "square"

/** Oscillators through a filter and an envelope: keys, winds, bowed strings, brass, voices and synths. */
type ToneRecipe = {
  kind: "tone"
  /** A waveform, or the strength of each harmonic from the first. */
  wave: Wave | number[]
  /** Attack, decay and release in seconds, sustain from 0 to 1. */
  env: [attack: number, decay: number, sustain: number, release: number]
  /** Lowpass: where it starts and settles, in Hz, and how fast. */
  cutoff: [from: number, to: number, seconds: number]
  q?: number
  /** A modulator at `ratio` times the note, and its depth: bells, electric pianos, growl. */
  fm?: [ratio: number, depth: number]
  /** Copies of the oscillator spread over this many cents: sections and thick synths. */
  unison?: [copies: number, cents: number]
  vibrato?: [hertz: number, cents: number]
  tremolo?: [hertz: number, depth: number]
  /** Breath or bow noise mixed in. */
  breath?: number
  /** Vowel resonances: frequency in Hz and strength. */
  formants?: [hertz: number, level: number][]
  drive?: number
  /** Slides into every note from the last one. */
  glide?: boolean
}

/** A plucked string, modelled as a noise burst circulating in a loop (Karplus-Strong). */
type StringRecipe = {
  kind: "string"
  /** Seconds a middle-register note rings. */
  ring: number
  /** How bright the pluck is, 0 to 1. */
  bright: number
  release: number
  cutoff?: number
  drive?: number
  /** Seconds between the notes of a strummed chord. */
  strum?: number
}

type NoiseLayer = [
  filter: "lowpass" | "highpass" | "bandpass",
  hertz: number,
  q: number,
  level: number,
  seconds: number
]

/** Struck percussion: pitched partials that can drop, and filtered noise. */
type DrumRecipe = {
  kind: "drum"
  tones?: [hertz: number, level: number, seconds: number][]
  wave?: Wave
  /** Each tone starts this many times higher (or lower) and falls to its pitch. */
  bend?: number
  noise?: NoiseLayer[]
  /** Plays exact pitches, so the note editor offers them. */
  tuned?: boolean
  /** Repeats inside one hit, in seconds: a scraped guiro, a roll, a shaken bell. */
  strokes?: number[]
}

/** The five drums the Kit menu recolors; synth.ts builds them. */
type KitRecipe = { kind: "kit" }

export type Recipe = ToneRecipe | StringRecipe | DrumRecipe | KitRecipe
export type Definition = { name: string; group: string; home: number; recipe: Recipe }

const group =
  (label: string) =>
  (name: string, home: number, recipe: Recipe): Definition => ({ name, group: label, home, recipe })
type Rest<T> = Omit<T, "kind">
export const tone = (recipe: Rest<ToneRecipe>): Recipe => ({ kind: "tone", ...recipe })
export const string = (recipe: Rest<StringRecipe>): Recipe => ({ kind: "string", ...recipe })
export const drum = (recipe: Rest<DrumRecipe>): Recipe => ({ kind: "drum", ...recipe })

export const kit = group("Drum kit")
export const hand = group("Percussion")
export const keys = group("Keys")
export const mallet = group("Mallets and bells")
export const pluck = group("Guitars and plucked")
export const bass = group("Bass")
export const bow = group("Strings")
export const brass = group("Brass")
export const wind = group("Woodwind and reeds")
export const voice = group("Voices")
export const synth = group("Synths")
export const effect = group("Effects")

// Percussion plays at its natural pitch on C4; other notes tune it up or down from there.
export const C4 = 60
