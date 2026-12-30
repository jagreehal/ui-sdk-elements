import { INSTRUMENTS } from "./instruments.ts"
import {
  barOf,
  isOwn,
  LOWEST_KEY,
  meterOf,
  noteName,
  refit,
  tempoOf,
  tidy,
  type Dynamic,
  type Note,
  type Song
} from "./score.ts"

// Edits to one bar, as the two grids make them: the steps grid has a row per track, the note editor a row per pitch.
// A note between steps (a triplet, a 32nd) shows in the cell it starts in, and a quarter tone in the key below it.

export type Brush = { len: number; dynamic: Dynamic }

/** Cells of one bar that start a note (`starts`) and the cells it rings through (`held`), given each note's rows. */
export function cells(notes: Note[], steps: number, rows: (note: Note) => number[]) {
  const starts: string[] = []
  const held: string[] = []
  for (const note of notes)
    for (const row of rows(note)) {
      const start = Math.floor(note.at)
      if (start >= 0) starts.push(`${row}:${start}`)
      for (let at = Math.max(0, start + 1); at < Math.min(steps, note.at + note.len); at++) held.push(`${row}:${at}`)
    }
  return { starts, held }
}

function stepsByRow(cellIds: string[]) {
  const rows = new Map<number, Set<number>>()
  for (const cell of cellIds) {
    const [row, step] = cell.split(":").map(Number)
    rows.set(row!, (rows.get(row!) ?? new Set()).add(step!))
  }
  return rows
}

/** The rows a grid edit touched: the steps each now has, and which notes there are new. */
export function changedRows(before: string[], after: string[]) {
  const old = stepsByRow(before)
  const now = stepsByRow(after)
  return [...new Set([...old.keys(), ...now.keys()])].flatMap((row) => {
    const had = old.get(row) ?? new Set<number>()
    const steps = now.get(row) ?? new Set<number>()
    if (had.size === steps.size && [...had].every((at) => steps.has(at))) return []
    return [{ row, steps, isNew: (note: Note) => !had.has(Math.floor(note.at)) }]
  })
}

/** Makes `notes` start exactly on `steps`. A new note repeats the pitch before it, or the track's home note. */
export function setSteps(notes: Note[], steps: Set<number>, home: number, brush: Brush): Note[] {
  const kept = notes.filter((note) => steps.has(Math.floor(note.at)))
  const added = [...steps]
    .filter((at) => !notes.some((note) => Math.floor(note.at) === at))
    .map((at): Note => {
      const before = notes.filter((note) => note.at < at).at(-1)
      return { at, keys: before?.keys ?? [home], slide: false, ...brush }
    })
  return tidy([...kept, ...added])
}

/** Makes `key` sound exactly on `steps`. Where notes already start in a step, it joins the first of them. */
export function setKey(notes: Note[], key: number, steps: Set<number>, brush: Brush): Note[] {
  const plays = (other: number) => Math.floor(other) === key
  const sounding = new Set(notes.filter((note) => note.keys.some(plays)).map((note) => Math.floor(note.at)))
  const seen = new Set<number>()
  const next = notes.flatMap((note): Note[] => {
    const at = Math.floor(note.at)
    const first = !seen.has(at)
    seen.add(at)
    if (steps.has(at))
      return [first && !sounding.has(at) ? { ...note, keys: [...note.keys, key].sort((a, b) => a - b) } : note]
    const keys = note.keys.filter((other) => !plays(other))
    return keys.length ? [{ ...note, keys }] : []
  })
  for (const at of steps) if (!seen.has(at)) next.push({ at, keys: [key], slide: false, ...brush })
  return tidy(next)
}

/** One octave of pitches, highest first, from C to C. Octave 0 stops at A0. */
export const octaveKeys = (octave: number) =>
  Array.from({ length: 13 }, (_, i) => 12 * (octave + 2) - i).filter((key) => key >= LOWEST_KEY)
export const octaveNames = (octave: number) => octaveKeys(octave).map(noteName)

/** The octave holding most of the track's notes, so choosing a track shows its music. */
export function octaveFor(song: Song, section: number, row: number) {
  const { instrument } = song.tracks[row]!
  const written = [song.sections[section]!, ...song.sections].map(({ notes }) => notes[row]!).find((n) => n.length)
  const keys = written?.flatMap((note) => note.keys).sort((a, b) => a - b) ?? [INSTRUMENTS[instrument].home]
  return Math.min(7, Math.max(0, Math.floor(keys[Math.floor(keys.length / 2)]! / 12) - 1))
}

/** How likely each instrument is to play on a step; `beat` is the step within the beat. */
function chance(instrument: string, beat: number, backbeat: boolean) {
  if (/kick|surdo|taiko|bass-drum/.test(instrument)) return beat === 0 ? 0.7 : 0.12
  if (/snare|clap/.test(instrument)) return backbeat ? 0.95 : 0.05
  if (/open-hat|crash|china|gong/.test(instrument)) return beat === 2 ? 0.3 : 0.02
  if (/hat|ride|shaker|maracas|tambourine/.test(instrument)) return beat % 2 === 0 ? 0.85 : 0.25
  return beat % 2 === 0 ? 0.35 : 0.15
}

/** A new bar for every track. Tuned tracks draw on the notes the song already gives them, so it stays in key. */
export function randomBar(song: Song, section: number): Note[][] {
  const { steps, beat } = barOf(song, section)
  return song.tracks.map((track, row) => {
    const phrases = song.sections.flatMap(({ notes }) => notes[row]!)
    const { home } = INSTRUMENTS[track.instrument]
    const notes: Note[] = []
    for (let at = 0; at < steps; at++) {
      const backbeat = at % beat === 0 && Math.floor(at / beat) % 2 === 1
      if (Math.random() >= chance(track.instrument, at % beat, backbeat)) continue
      const model = phrases[Math.floor(Math.random() * phrases.length)]
      notes.push({
        at,
        len: model?.len ?? 1,
        keys: model?.keys ?? [home],
        dynamic: Math.random() < 0.2 ? "accent" : "normal",
        slide: false
      })
    }
    return tidy(notes)
  })
}

/** Sets the song's tempo, or only the section's if it keeps its own. */
export function setTempo(song: Song, section: number, tempo: number) {
  if (isOwn(song, section)) song.sections[section]!.tempo = tempo
  else song.tempo = tempo
}

/** Sets the song's meter, or only the section's if it keeps its own. Notes past a new bar line go. */
export function setMeter(song: Song, section: number, meter: Song["meter"]) {
  refit(song, () => {
    if (isOwn(song, section)) song.sections[section]!.meter = meter
    else song.meter = meter
  })
}

/** Gives a section its own tempo and meter, or puts it back on the song's. */
export function setOwn(song: Song, section: number, own: boolean) {
  const part = song.sections[section]!
  const [tempo, meter] = [tempoOf(song, section), meterOf(song, section)]
  refit(song, () => {
    delete part.tempo
    delete part.meter
    if (own) Object.assign(part, { tempo, meter })
  })
}

/** Makes a section longer, with empty bars, or shorter. */
export const setBars = (song: Song, section: number, bars: number) =>
  refit(song, () => (song.sections[section]!.bars = bars))

export function removeTrack(song: Song, row: number) {
  song.tracks.splice(row, 1)
  for (const { notes } of song.sections) notes.splice(row, 1)
}

/** Takes a section out of the song and its order. */
export function removeSection(song: Song, section: number) {
  song.sections.splice(section, 1)
  song.order = song.order.filter((index) => index !== section).map((index) => (index > section ? index - 1 : index))
}
