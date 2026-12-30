import { findInstrument, INSTRUMENTS, similarInstruments, type InstrumentId } from "./instruments.ts"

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

export const MAX_TRACKS = 24
export const MAX_SECTIONS = 64
export const MAX_BARS = 32
const MAX_ORDER = 256
const MAX_LENGTH = 896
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
  /** Section indexes, played in turn. Empty: the open section loops. */
  order: number[]
  tracks: Track[]
  sections: Section[]
}
/** A verse, a chorus or a single bar. It can leave the song's tempo or meter: a recitative, a 7/8 riff, a slow end. */
export type Section = { name: string; bars: number; tempo?: number; meter?: Meter; notes: Note[][] }

/** Whether a section keeps its own tempo and meter, so changing them there leaves the rest of the song alone. */
export const isOwn = (song: Song, section: number) =>
  Boolean(song.sections[section]?.meter ?? song.sections[section]?.tempo)
export const meterOf = (song: Song, section: number) => song.sections[section]?.meter ?? song.meter
export const tempoOf = (song: Song, section: number) => song.sections[section]?.tempo ?? song.tempo
export const barOf = (song: Song, section: number) => METERS[meterOf(song, section)]
/** A section's length in steps. */
export const lengthOf = (song: Song, section: number) => barOf(song, section).steps * song.sections[section]!.bars
export const sectionSeconds = (song: Song, section: number) => (lengthOf(song, section) * 15) / tempoOf(song, section)

/** The sections a song plays, in turn. One without an order plays the open section. */
export const playOrder = (song: Song, open: number) => (song.order.length ? song.order : [open])
export const songBars = (song: Song, open: number) =>
  playOrder(song, open).reduce((sum, section) => sum + song.sections[section]!.bars, 0)
export const songSeconds = (song: Song, open: number) =>
  playOrder(song, open).reduce((sum, section) => sum + sectionSeconds(song, section), 0)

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
    const match = /^(~?)([^~:!?]+)([!?]?)(?::(\d{1,5})(?:\/([1-9]\d?))?)?$/.exec(token)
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

/**
 * One track of a section. `|` separates bars, and each bar starts on its bar line however the one before it counted up.
 * `%` repeats the bar before. A line shorter than the section starts over, so one bar of drums fills a verse.
 */
export function parseLine(text: string, steps: number, bars: number, home: number): Note[] {
  const written: Note[][] = []
  for (const [i, bar] of splitBars(text).entries()) {
    const repeat = /^%(?::(\d{1,2}))?$/.exec(bar)
    if (!repeat) {
      try {
        written.push(parseNotes(bar, steps, home))
      } catch (error) {
        if (!(error instanceof ScoreError) || bars === 1) throw error
        throw new ScoreError(`Bar ${i + 1}: ${error.message}`, { cause: error })
      }
      continue
    }
    const last = written.at(-1)
    if (!last) throw new ScoreError("% repeats the bar before it, so it can't come first")
    for (let n = 0; n < Number(repeat[1] ?? 1); n++) written.push(last)
  }
  if (written.length > bars) throw new ScoreError(`${written.length} bars in a section of ${bars}`)
  return tidy(
    Array.from({ length: bars }, (_, bar) =>
      written[bar % written.length]!.map((note) => ({ ...note, at: toTicks(note.at + bar * steps) }))
    ).flat()
  )
}

const splitBars = (text: string) =>
  text
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((bar) => bar.trim())

/** The notes that start in one bar, counted from its bar line. */
export const inBar = (notes: Note[], steps: number, bar: number) =>
  notes
    .filter((note) => Math.floor(note.at / steps) === bar)
    .map((note) => ({ ...note, at: toTicks(note.at - bar * steps) }))

/** The notes with one bar replaced. */
export const withBar = (notes: Note[], steps: number, bar: number, next: Note[]) =>
  tidy([
    ...notes.filter((note) => Math.floor(note.at / steps) !== bar),
    ...next.map((note) => ({ ...note, at: toTicks(note.at + bar * steps) }))
  ])

export function formatLine(notes: Note[], steps: number, bars: number, home: number): string {
  const written = Array.from({ length: bars }, (_, bar) => formatNotes(inBar(notes, steps, bar), steps, home))
  // The shortest run of bars that fills the section by starting over.
  let run = 1
  while (written.some((bar, i) => bar !== written[i % run])) run++
  return written
    .slice(0, run)
    .map((bar, i) => (i && bar === written[i - 1] ? "%" : bar))
    .join(" | ")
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
  const found = findInstrument(instrument)
  if (!found) {
    const similar = similarInstruments(instrument)
    throw new ScoreError(`No instrument "${instrument}"${similar.length ? `. Close: ${similar.join(", ")}` : ""}`)
  }
  const track = { ...newTrack(found, []), name }
  for (const setting of settings) {
    const [key = "", value] = setting.split("=")
    if (setting === "mute") track.muted = true
    else if (isSetting(key)) track[key] = numberIn(value, SETTINGS[key][0], SETTINGS[key][1], key)
    else throw new ScoreError(`No setting "${key}". Settings: ${Object.keys(SETTINGS).join(", ")}, mute`)
  }
  return track
}

const SECTION_NAME = /^\p{L}[\p{L}\p{N}-]{0,15}$/u
export const isSectionName = (text: string) => SECTION_NAME.test(text)
/** People write "Verse 1"; the name is Verse1. A count of bars or a tempo after a name stays apart. */
const joinNumbers = (text: string) => text.replace(/(\p{L}) +([1-9]|[12]\d|3\d)(?![\d/])(?! *bars?\b)/gu, "$1$2")

const findSection = (sections: Section[], name: string) =>
  sections.findIndex((section) => section.name.toLowerCase() === name.toLowerCase())

/** Section names with spaces between, like `Verse Chorus Verse`. One-letter names can run together: AABA. */
export function parseOrder(text: string, sections: Section[]): number[] {
  const order = joinNumbers(text)
    .split(/[\s,]+/)
    .filter(Boolean)
    .flatMap((word) => {
      const whole = findSection(sections, word)
      const found = whole < 0 ? [...word].map((letter) => findSection(sections, letter)) : [whole]
      if (found.includes(-1))
        throw new ScoreError(
          `"${word}" is not a section. Sections: ${sections.map((section) => section.name).join(", ")}`
        )
      return found
    })
  if (order.length > MAX_ORDER) throw new ScoreError(`A song plays up to ${MAX_ORDER} sections in turn`)
  return order
}

export const formatOrder = (order: number[], sections: Section[]) => {
  const names = order.map((index) => sections[index]!.name)
  const together = names.join("")
  return names.every((name) => name.length === 1) && findSection(sections, together) < 0 ? together : names.join(" ")
}

export const newSection = (name: string, tracks: number): Section => ({
  name,
  bars: 1,
  notes: Array.from({ length: tracks }, () => [])
})

/** A name no section has yet: the next free letter, or `base` with a number. */
export function freeName(sections: Section[], base = "") {
  const letter = base ? undefined : [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((name) => findSection(sections, name) < 0)
  if (letter) return letter
  const stem = (base || "Part").replace(/\d+$/, "").slice(0, 13)
  let n = 2
  while (findSection(sections, `${stem}${n}`) >= 0) n++
  return `${stem}${n}`
}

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
    sections: []
  }
}

/** Gives a track another instrument. A row that only plays the old home note is a rhythm, so it moves to the new one. */
export function setInstrument(song: Song, row: number, instrument: InstrumentId) {
  const track = song.tracks[row]!
  const from = INSTRUMENTS[track.instrument].home
  const { home } = INSTRUMENTS[instrument]
  track.instrument = instrument
  for (const { notes } of song.sections)
    if (notes[row]!.every((note) => note.keys.length === 1 && note.keys[0] === from))
      notes[row] = notes[row]!.map((note) => ({ ...note, keys: [home] }))
}

export function addTrack(song: Song, track: Track) {
  song.tracks.push(track)
  for (const { notes } of song.sections) notes.push([])
}

/** Runs a change to meters or bar counts, then refits the notes. Each bar keeps its place, and what no longer fits goes. */
export function refit(song: Song, change: () => void) {
  const before = song.sections.map((_, index) => barOf(song, index).steps)
  change()
  for (const [index, section] of song.sections.entries()) {
    const from = before[index]!
    const { steps } = barOf(song, index)
    section.notes = section.notes.map((notes) =>
      notes.flatMap((note) => {
        const bar = Math.floor(note.at / from)
        const at = note.at - bar * from
        return bar < section.bars && at < steps ? [{ ...note, at: toTicks(bar * steps + at) }] : []
      })
    )
  }
}

type Line = { number: number; text: string }
type Draft = { header: Line; lines: Line[] }

/** Reads one `[Name 8 bars 7/8 96]` header; what it leaves out stays as `section` has it. */
function readHeader(text: string, section: Section) {
  const words = text.replace(/(\d+) *bars?\b/i, (_, bars: string) => {
    section.bars = numberIn(bars, 1, MAX_BARS, "The number of bars")
    if (!Number.isInteger(section.bars)) throw new ScoreError("A section has a whole number of bars")
    return ""
  })
  for (const word of words.trim().split(/\s+/).slice(1)) {
    if (isMeter(word)) section.meter = word
    else section.tempo = numberIn(word, 40, 240, `Can't read "${word}". After the name: 8 bars, 6/8, and a tempo that`)
  }
}

/** Reads a line above the tracks and sections, like `tempo 96`. */
function readSetting(song: Song, key: string, value: string) {
  if (key === "tempo") song.tempo = numberIn(value, 40, 240, "tempo")
  else if (key === "swing") song.swing = numberIn(value, 0, 60, "swing")
  else if (key === "hall") song.hall = numberIn(value, 0.3, 6, "hall")
  else if (key === "echo") {
    const [time, feedback] = value.split(" ")
    song.echo = numberIn(time, 0.25, 2, "echo time")
    song.feedback = numberIn(feedback, 0, 85, "echo feedback")
  } else if (key === "meter") {
    if (!isMeter(value)) throw new ScoreError(`No meter "${value}". Meters: ${Object.keys(METERS).join(", ")}`)
    refit(song, () => (song.meter = value))
  } else if (key === "kit") {
    if (!isKit(value)) throw new ScoreError(`No kit "${value}". Kits: ${KITS.join(", ")}`)
    song.kit = value
  } else
    throw new ScoreError(
      `Can't read "${key}". Expected tempo, swing, meter, kit, echo, hall, song, track or a section like [Verse 8 bars]`
    )
}

/** Adds a track, or gives the one with its name this instrument and mix. */
function readTrack(song: Song, value: string, written: Set<string>) {
  const track = parseTrack(value, [...written])
  written.add(track.name)
  const row = song.tracks.findIndex((other) => other.name.toLowerCase() === track.name.toLowerCase())
  if (row >= 0) {
    setInstrument(song, row, track.instrument)
    song.tracks[row] = track
    return
  }
  if (song.tracks.length === MAX_TRACKS) throw new ScoreError(`A song has up to ${MAX_TRACKS} tracks`)
  addTrack(song, track)
}

/** Reads `Name: bars` into a section. */
function readLine(song: Song, index: number, name: string, bars: string, written: Set<number>) {
  const section = song.sections[index]!
  const row = song.tracks.findIndex((track) => track.name.toLowerCase() === name)
  const track = song.tracks[row]
  if (!track)
    throw new ScoreError(
      `No such track here. Tracks: ${song.tracks.map((other) => other.name).join(", ")}. Settings go above the first section`
    )
  if (written.has(row))
    throw new ScoreError(`${track.name} is already written in [${section.name}]. Give a second line its own track`)
  written.add(row)
  section.notes[row] = parseLine(bars, barOf(song, index).steps, section.bars, INSTRUMENTS[track.instrument].home)
}

/** The section a header names, added to the song if it's new, with what the header says about it. */
function readSection(song: Song, header: string, lines: Line[], written: Set<string>) {
  const name = header.split(/\s+/)[0]!
  if (!isSectionName(name))
    throw new ScoreError(`"${name}" can't name a section. Use a letter, then letters, digits or -, up to 16`)
  if (written.has(name.toLowerCase()))
    throw new ScoreError(`[${name}] is already written above. Put its tracks together there`)
  written.add(name.toLowerCase())
  let index = findSection(song.sections, name)
  if (index < 0) {
    if (song.sections.length === MAX_SECTIONS) throw new ScoreError(`A song has up to ${MAX_SECTIONS} sections`)
    const section = newSection(name, song.tracks.length)
    // Without a count in the header, a section is as long as its longest line.
    section.bars = Math.min(MAX_BARS, Math.max(1, ...lines.map((line) => countBars(line.text))))
    index = song.sections.push(section) - 1
  }
  refit(song, () => readHeader(header, song.sections[index]!))
  return index
}

/**
 * Reads a score. With `base`, the text changes that song: only the settings, tracks and sections it names,
 * and in a section only the tracks it writes.
 */
export function parseScore(text: string, base?: Song): Song {
  const song = base ? structuredClone(base) : emptySong()
  const problems: { number: number; message: string }[] = []
  /** Runs one line's work, keeping what's wrong with it so every mistake is reported at once. */
  const at = (number: number, run: () => void) => {
    try {
      run()
    } catch (error) {
      if (!(error instanceof ScoreError)) throw error
      problems.push({ number, message: error.message })
    }
  }
  const drafts: Draft[] = []
  const tracks = new Set<string>()
  /** Tracks whose own line failed, so their notes aren't reported as a second mistake. */
  const failed = new Set<string>()
  let order: Line | undefined

  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const line = { number: i + 1, text: raw.trim() }
    if (!line.text || line.text.startsWith("#")) continue
    const header = /^\[(.+)\]$/.exec(line.text)
    const [key = "", ...rest] = line.text.split(/\s+/)
    const value = rest.join(" ")
    if (header) drafts.push({ header: { ...line, text: joinNumbers(header[1]!.trim()) }, lines: [] })
    else if (drafts.length) drafts.at(-1)!.lines.push(line)
    else if (key === "song") order = { ...line, text: value }
    else if (key === "track") {
      const name = value.split(":")[0]!.trim().toLowerCase()
      failed.add(name)
      at(line.number, () => {
        readTrack(song, value, tracks)
        failed.delete(name)
      })
    } else at(line.number, () => readSetting(song, key, value))
  }

  const sections = new Set<string>()
  for (const { header, lines } of drafts)
    at(header.number, () => {
      const index = readSection(song, header.text, lines, sections)
      const rows = new Set<number>()
      for (const line of lines) {
        const [name = "", ...bars] = line.text.split(":")
        const track = name.trim().toLowerCase()
        if (!failed.has(track)) at(line.number, () => readLine(song, index, track, bars.join(":"), rows))
      }
    })

  if (!song.tracks.length && !failed.size)
    problems.push({ number: 0, message: "A song needs at least one track, like `track Piano: piano`" })
  if (order) {
    const { number, text: names } = order
    // Links saved before sections had names left empty bars out, so their letters are added back.
    if (/^[A-P]+$/.test(names) && song.sections.every(({ name }) => name.length === 1))
      for (const letter of names)
        if (findSection(song.sections, letter) < 0) song.sections.push(newSection(letter, song.tracks.length))
    at(number, () => (song.order = parseOrder(names, song.sections)))
  }
  if (problems.length) {
    problems.sort((a, b) => a.number - b.number)
    const shown = problems.slice(0, 8).map(({ number, message }) => (number ? `Line ${number}: ${message}` : message))
    if (problems.length > shown.length) shown.push(`And ${problems.length - shown.length} more`)
    throw new ScoreError(shown.join("\n"))
  }
  if (!song.sections.length) song.sections.push(newSection("A", song.tracks.length))
  return song
}

/** How many bars a line writes out, counting `%:3` as three. */
const countBars = (line: string) =>
  splitBars(line.slice(line.indexOf(":") + 1)).reduce(
    (sum, bar) => sum + Number(/^%:(\d{1,2})$/.exec(bar)?.[1] ?? 1),
    0
  )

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
    ...(song.order.length ? [`song ${formatOrder(song.order, song.sections)}`] : []),
    ...song.tracks.map(
      (track) => `track ${track.name}: ${track.instrument}${settings(track).join("")}${track.muted ? " mute" : ""}`
    )
  ]
  for (const [index, { name, bars, meter, tempo, notes }] of song.sections.entries()) {
    lines.push(`[${[name, bars > 1 && `${bars} bars`, meter, tempo].filter(Boolean).join(" ")}]`)
    for (const [row, line] of notes.entries()) {
      const track = song.tracks[row]!
      const { home } = INSTRUMENTS[track.instrument]
      if (line.length) lines.push(`${track.name}: ${formatLine(line, barOf(song, index).steps, bars, home)}`)
    }
  }
  return lines.join("\n")
}
