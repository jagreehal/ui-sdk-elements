import { INSTRUMENTS, isInstrument, type InstrumentId } from "./instruments.ts"

// The whole song as plain text. The grid, the note editor, share links, genres and agents all read and write this.

export const METERS = {
  "4/4": { steps: 16, beat: 4 },
  "3/4": { steps: 12, beat: 4 },
  "2/4": { steps: 8, beat: 4 },
  "2/2": { steps: 16, beat: 8 },
  "5/4": { steps: 20, beat: 4 },
  "7/4": { steps: 28, beat: 4 },
  "3/8": { steps: 6, beat: 6 },
  "5/8": { steps: 10, beat: 2 },
  "6/8": { steps: 12, beat: 6 },
  "7/8": { steps: 14, beat: 4 },
  "9/8": { steps: 18, beat: 6 },
  "11/8": { steps: 22, beat: 2 },
  "12/8": { steps: 24, beat: 6 }
} as const
export type Meter = keyof typeof METERS
export const isMeter = (text: string): text is Meter => Object.hasOwn(METERS, text)

export const KITS = ["analog", "crisp", "dust"] as const
export type Kit = (typeof KITS)[number]
export const isKit = (text: string | null): text is Kit => KITS.some((kit) => kit === text)

export const PATTERNS = "ABCDEFGHIJKLMNOP"
export const MAX_TRACKS = 16
const MAX_BARS = 128
const MAX_LENGTH = 96
/** A0, the lowest key on a piano. */
export const LOWEST_KEY = 21

export type Dynamic = "ghost" | "normal" | "accent"
/** `at` and `len` count sixteenth-note steps, in whole ticks; `keys` are MIDI notes, .5 for a quarter tone. */
export type Note = { at: number; len: number; keys: number[]; dynamic: Dynamic; slide: boolean }

/** Each mixer setting's lowest, highest and usual value. */
export const SETTINGS = {
  level: [0, 100, 70],
  pan: [-100, 100, 0],
  pitch: [-24, 24, 0],
  decay: [30, 200, 100],
  echo: [0, 100, 0],
  reverb: [0, 100, 12]
} as const
export type Setting = keyof typeof SETTINGS
export type Track = Record<Setting, number> & { name: string; instrument: InstrumentId; muted: boolean }

export type Song = {
  tempo: number
  swing: number
  meter: Meter
  kit: Kit
  /** Echo time in quarter notes, and how much of it repeats (percent). */
  echo: number
  feedback: number
  /** Reverb length in seconds. */
  hall: number
  /** Pattern indexes, played in turn. Empty: the open pattern loops. */
  order: number[]
  tracks: Track[]
  /** patterns[pattern][track] */
  patterns: Note[][][]
  /** Where a pattern leaves the song's tempo or meter: a recitative, a 7/8 riff, a last slow bar. */
  changes: Change[]
}
export type Change = { tempo?: number; meter?: Meter }

/** Whether a pattern keeps its own tempo and meter, so changing them there leaves the rest of the song alone. */
export const isOwn = (song: Song, pattern: number) =>
  Boolean(song.changes[pattern]?.meter ?? song.changes[pattern]?.tempo)
export const meterOf = (song: Song, pattern: number) => song.changes[pattern]?.meter ?? song.meter
export const tempoOf = (song: Song, pattern: number) => song.changes[pattern]?.tempo ?? song.tempo
export const barOf = (song: Song, pattern: number) => METERS[meterOf(song, pattern)]
/** How long one pattern lasts, in seconds. */
export const barSeconds = (song: Song, pattern: number) => (barOf(song, pattern).steps * 15) / tempoOf(song, pattern)

export class ScoreError extends Error {}

/* —— Notes and chords —— */

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
/** Semitones above C, by position. */
const LETTERS = "C.D.EF.G.A.B"
const CHORDS = new Map(
  Object.entries({
    "": [0, 4, 7],
    m: [0, 3, 7],
    5: [0, 7, 12],
    6: [0, 4, 7, 9],
    m6: [0, 3, 7, 9],
    7: [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    m7: [0, 3, 7, 10],
    mmaj7: [0, 3, 7, 11],
    9: [0, 2, 4, 7, 10],
    maj9: [0, 2, 4, 7, 11],
    m9: [0, 2, 3, 7, 10],
    add9: [0, 2, 4, 7],
    "7b9": [0, 1, 4, 7, 10],
    "7#9": [0, 3, 4, 7, 10],
    11: [0, 2, 5, 7, 10],
    m11: [0, 3, 5, 7, 10],
    13: [0, 4, 9, 10],
    sus2: [0, 2, 7],
    sus4: [0, 5, 7],
    "7sus4": [0, 5, 7, 10],
    dim: [0, 3, 6],
    dim7: [0, 3, 6, 9],
    m7b5: [0, 3, 6, 10],
    aug: [0, 4, 8]
  })
)
export const CHORD_NAMES = [...CHORDS.keys()].filter(Boolean)

/** `^` after the octave is a quarter tone up, for the notes between the piano's keys. */
export const noteName = (midi: number) => {
  const key = Math.floor(midi)
  return `${NAMES[key % 12]}${Math.floor(key / 12) - 1}${midi > key ? "^" : ""}`
}

/** Steps divide into 24 ticks, so triplets (4/3 of a step) and 32nds (1/2) both land exactly. */
const TICKS = 24
const toTicks = (steps: number) => Math.round(steps * TICKS) / TICKS

function lengthText(steps: number) {
  let [top, bottom] = [Math.round(steps * TICKS), TICKS]
  for (const factor of [2, 2, 2, 3])
    if (top % factor === 0 && bottom % factor === 0) [top, bottom] = [top / factor, bottom / factor]
  return bottom === 1 ? String(top) : `${top}/${bottom}`
}

const pitchClass = (letter: string, accidental: string) =>
  (LETTERS.indexOf(letter) + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0) + 12) % 12

function parseKey(text: string): number {
  const match = /^([A-G])([#b]?)(\d)([v^]?)$/.exec(text)
  if (!match) throw new ScoreError(`"${text}" is not a note. Write C4, F#3 or Bb5; a chord name needs @, like @Cm7`)
  const letter = match[1]!
  const accidental = match[2]!
  // Not pitchClass: Cb4 is the B below, in the octave under it.
  const key =
    12 * (Number(match[3]) + 1) + LETTERS.indexOf(letter) + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0)
  const midi = key + (match[4] === "^" ? 0.5 : match[4] === "v" ? -0.5 : 0)
  if (midi < LOWEST_KEY || midi > 108) throw new ScoreError(`${text} is outside A0 to C8`)
  return midi
}

/** Chord tones share one octave from E3, so changes move by small steps. Power chords stay low and open. */
function parseChord(text: string): number[] {
  const match = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(text)
  const intervals = match && CHORDS.get(match[3]!)
  if (!match || !intervals) throw new ScoreError(`"@${text}" is not a chord. Endings: ${CHORD_NAMES.join(", ")}`)
  const root = pitchClass(match[1]!, match[2]!)
  const fold = (note: number, low: number) => low + ((((note - low) % 12) + 12) % 12)
  const keys = match[3] === "5" ? intervals.map((n) => fold(root, 40) + n) : intervals.map((n) => fold(root + n, 52))
  if (match[4]) keys.push(fold(pitchClass(match[4], match[5]!), 40))
  return [...new Set(keys)].sort((a, b) => a - b)
}

const dynamicOf = (mark: string): Dynamic => (mark === "!" ? "accent" : mark === "?" ? "ghost" : "normal")

/** One track of one bar: hits like `x...X.o.`, or notes like `E4:4 .:2 ~G4! @Am7:8`. */
export function parseNotes(text: string, steps: number, home: number): Note[] {
  const line = text.replaceAll("|", " ").trim()
  const notes: Note[] = []
  if (/^[xXo.\s]*$/.test(line)) {
    const hits = line.replace(/\s/g, "")
    if (hits.length > steps) throw new ScoreError(`${hits.length} steps in a bar of ${steps}`)
    for (const [at, hit] of [...hits].entries()) {
      const dynamic = hit === "X" ? "accent" : hit === "o" ? "ghost" : "normal"
      if (hit !== ".") notes.push({ at, len: 1, keys: [home], dynamic, slide: false })
    }
    return notes
  }
  let at = 0
  for (const token of line.split(/\s+/)) {
    const match = /^(~?)([^~:!?]+)([!?]?)(?::(\d{1,4})(?:\/([1-9]\d?))?)?$/.exec(token)
    if (!match) throw new ScoreError(`Can't read "${token}". Write a note, then ! or ?, then :length, like E4!:4`)
    const head = match[2]!
    const divide = Number(match[5] ?? 1)
    const len = toTicks(Number(match[4] ?? 1) / divide)
    if (TICKS % divide) throw new ScoreError(`"${token}": divide a length by 2, 3, 4, 6, 8, 12 or 24, like :4/3`)
    if (len <= 0 || len > MAX_LENGTH)
      throw new ScoreError(`"${token}": a length is more than 0, up to ${MAX_LENGTH} steps`)
    if (head !== ".") {
      if (at >= steps) throw new ScoreError(`"${token}" starts after the bar's ${steps} steps`)
      const keys =
        head === "x" ? [home] : head.startsWith("@") ? parseChord(head.slice(1)) : head.split("+").map(parseKey)
      const unique = [...new Set(keys)].sort((a, b) => a - b)
      notes.push({ at, len, keys: unique, dynamic: dynamicOf(match[3]!), slide: match[1] === "~" })
    }
    at = toTicks(at + len)
  }
  return notes
}

export function formatNotes(notes: Note[], steps: number, home: number): string {
  const plain = notes.every(
    (n) => n.len === 1 && Number.isInteger(n.at) && !n.slide && n.keys.length === 1 && n.keys[0] === home
  )
  if (plain) {
    const at = new Map(notes.map((note) => [note.at, note.dynamic]))
    const marks = { accent: "X", normal: "x", ghost: "o" }
    return Array.from({ length: steps }, (_, i) => (at.has(i) ? marks[at.get(i)!] : ".")).join("")
  }
  const out: string[] = []
  const length = (n: number) => (n === 1 ? "" : `:${lengthText(n)}`)
  let cursor = 0
  for (const note of notes) {
    if (toTicks(note.at - cursor) > 0) out.push(`.${length(note.at - cursor)}`)
    const mark = note.dynamic === "accent" ? "!" : note.dynamic === "ghost" ? "?" : ""
    out.push(`${note.slide ? "~" : ""}${note.keys.map(noteName).join("+")}${mark}${length(note.len)}`)
    cursor = note.at + note.len
  }
  return out.join(" ")
}

/** In order, with each note ending where the next begins: one track is one line, and a second line is a second track. */
export function tidy(notes: Note[]): Note[] {
  const sorted = [...notes].sort((a, b) => a.at - b.at)
  return sorted.map((note, i) => {
    const next = sorted[i + 1]
    return next ? { ...note, len: toTicks(Math.min(note.len, next.at - note.at)) } : note
  })
}

/* —— The song —— */

const NAME = /^[\p{L}\p{N}][\p{L}\p{N} '-]{0,23}$/u

export function newTrack(instrument: InstrumentId, taken: string[]): Track {
  const base = INSTRUMENTS[instrument].name
  let name = base
  const used = new Set(taken.map((other) => other.toLowerCase()))
  for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} ${n}`
  return { name, instrument, muted: false, level: 70, pan: 0, pitch: 0, decay: 100, echo: 0, reverb: 12 }
}

function numberIn(text: string | undefined, low: number, high: number, label: string) {
  const value = Number(text)
  if (!text || !(value >= low && value <= high)) throw new ScoreError(`${label} is a number from ${low} to ${high}`)
  return value
}

const isSetting = (text: string): text is Setting => Object.hasOwn(SETTINGS, text)

function parseTrack(text: string, taken: string[]): Track {
  const colon = text.indexOf(":")
  const name = text.slice(0, colon).trim()
  const [instrument = "", ...settings] = text
    .slice(colon + 1)
    .trim()
    .split(/\s+/)
  if (colon < 0 || !NAME.test(name))
    throw new ScoreError("Write a track as `track Name: instrument`; a name is up to 24 letters, digits and spaces")
  if (taken.some((other) => other.toLowerCase() === name.toLowerCase()))
    throw new ScoreError(`Two tracks are named ${name}`)
  if (!isInstrument(instrument)) throw new ScoreError(`No instrument "${instrument}"`)
  const track = { ...newTrack(instrument, []), name }
  for (const setting of settings) {
    const [key = "", value] = setting.split("=")
    if (setting === "mute") track.muted = true
    else if (isSetting(key)) track[key] = numberIn(value, SETTINGS[key][0], SETTINGS[key][1], key)
    else throw new ScoreError(`No setting "${key}". Settings: ${Object.keys(SETTINGS).join(", ")}, mute`)
  }
  return track
}

export function parseOrder(text: string): number[] {
  const letters = [...text.toUpperCase().replace(/[\s,]/g, "")]
  if (letters.length > MAX_BARS) throw new ScoreError(`A song is up to ${MAX_BARS} bars`)
  return letters.map((letter) => {
    const index = PATTERNS.indexOf(letter)
    if (index < 0) throw new ScoreError(`"${letter}" is not a pattern. Patterns are A to P, like AABA`)
    return index
  })
}

export const formatOrder = (order: number[]) => order.map((index) => PATTERNS[index]).join("")

export function emptySong(): Song {
  return {
    tempo: 112,
    swing: 0,
    meter: "4/4",
    kit: "analog",
    echo: 0.75,
    feedback: 38,
    hall: 1.8,
    order: [],
    tracks: [],
    patterns: Array.from(PATTERNS, () => []),
    changes: Array.from(PATTERNS, () => ({}))
  }
}

export function parseScore(text: string): Song {
  const song = emptySong()
  let pattern = -1
  const written = new Set<number>()
  const lines = text.split(/\r?\n/)
  const read = (line: string) => {
    const section = /^\[(.+)\]$/.exec(line)
    if (section) {
      const [letter = "", ...words] = section[1]!.trim().split(/\s+/)
      pattern = PATTERNS.indexOf(letter)
      if (pattern < 0 || letter.length !== 1) throw new ScoreError("Patterns are [A] to [P]")
      if (written.has(pattern))
        throw new ScoreError(`[${letter}] is already written above. Put its tracks together there`)
      written.add(pattern)
      const change: Change = {}
      for (const word of words) {
        if (isMeter(word)) change.meter = word
        else change.tempo = numberIn(word, 40, 240, "A pattern's own meter is like 6/8; its tempo")
      }
      song.changes[pattern] = change
      return
    }
    if (pattern >= 0) {
      const colon = line.indexOf(":")
      const name = line.slice(0, colon).trim().toLowerCase()
      const row = song.tracks.findIndex((track) => track.name.toLowerCase() === name)
      if (colon < 0 || row < 0)
        throw new ScoreError(`No such track here. Tracks: ${song.tracks.map((track) => track.name).join(", ")}`)
      const { home } = INSTRUMENTS[song.tracks[row]!.instrument]
      if (song.patterns[pattern]![row])
        throw new ScoreError(
          `${song.tracks[row]!.name} is already written in this pattern. Give a second line its own track`
        )
      song.patterns[pattern]![row] = parseNotes(line.slice(colon + 1), barOf(song, pattern).steps, home)
      return
    }
    const space = line.search(/\s/)
    const key = space < 0 ? line : line.slice(0, space)
    const value = space < 0 ? "" : line.slice(space).trim()
    if (key === "tempo") song.tempo = numberIn(value, 40, 240, "tempo")
    else if (key === "swing") song.swing = numberIn(value, 0, 60, "swing")
    else if (key === "hall") song.hall = numberIn(value, 0.3, 6, "hall")
    else if (key === "echo") {
      const [time, feedback] = value.split(/\s+/)
      song.echo = numberIn(time, 0.25, 2, "echo time")
      song.feedback = numberIn(feedback, 0, 85, "echo feedback")
    } else if (key === "meter") {
      if (!isMeter(value)) throw new ScoreError(`No meter "${value}". Meters: ${Object.keys(METERS).join(", ")}`)
      song.meter = value
    } else if (key === "kit") {
      if (!isKit(value)) throw new ScoreError(`No kit "${value}". Kits: ${KITS.join(", ")}`)
      song.kit = value
    } else if (key === "song") song.order = parseOrder(value)
    else if (key === "track") {
      if (song.tracks.length === MAX_TRACKS) throw new ScoreError(`A song has up to ${MAX_TRACKS} tracks`)
      song.tracks.push(
        parseTrack(
          value,
          song.tracks.map((track) => track.name)
        )
      )
    } else
      throw new ScoreError(`Can't read "${key}". Expected tempo, swing, meter, kit, echo, hall, song, track or [A]`)
  }
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    try {
      read(line)
    } catch (error) {
      if (error instanceof ScoreError) throw new ScoreError(`Line ${i + 1}: ${error.message}`, { cause: error })
      throw error
    }
  }
  if (!song.tracks.length) throw new ScoreError("A song needs at least one track, like `track Piano: piano`")
  for (const rows of song.patterns) for (let row = 0; row < song.tracks.length; row++) rows[row] ??= []
  return song
}

export function formatScore(song: Song): string {
  const settings = (track: Track) =>
    Object.entries(SETTINGS).flatMap(([key, [, , usual]]) =>
      isSetting(key) && track[key] !== usual ? [` ${key}=${track[key]}`] : []
    )
  const lines = [
    `tempo ${song.tempo}`,
    `swing ${song.swing}`,
    `meter ${song.meter}`,
    `kit ${song.kit}`,
    `echo ${song.echo} ${song.feedback}`,
    `hall ${song.hall}`,
    ...(song.order.length ? [`song ${formatOrder(song.order)}`] : []),
    ...song.tracks.map(
      (track) => `track ${track.name}: ${track.instrument}${settings(track).join("")}${track.muted ? " mute" : ""}`
    )
  ]
  for (const [index, rows] of song.patterns.entries()) {
    const { meter, tempo } = song.changes[index]!
    if (!rows.some((notes) => notes.length) && !meter && !tempo) continue
    lines.push(`[${[PATTERNS[index], meter, tempo].filter(Boolean).join(" ")}]`)
    for (const [row, notes] of rows.entries()) {
      const track = song.tracks[row]!
      if (notes.length)
        lines.push(`${track.name}: ${formatNotes(notes, barOf(song, index).steps, INSTRUMENTS[track.instrument].home)}`)
    }
  }
  return lines.join("\n")
}
