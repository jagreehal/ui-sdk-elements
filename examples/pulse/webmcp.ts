import { GENRES } from "./genres.ts"
import { INSTRUMENT_GROUPS } from "./instruments.ts"
import {
  CHORD_NAMES,
  formatScore,
  KITS,
  MAX_BARS,
  MAX_SECTIONS,
  MAX_TRACKS,
  METERS,
  playOrder,
  ScoreError,
  SETTINGS,
  songBars,
  songSeconds,
  type Song
} from "./score.ts"

// ui-sdk's tools (snapshot, query, act) work every control on the page. These hand an agent the music itself:
// look up what a song can be made of, read the song, write one, and change part of it.

export const NOTATION = `A song is plain text, one thing per line: settings, then tracks, then sections.
tempo 40-240 (quarter notes a minute) | swing 0-60 (33 is a triplet feel) | meter ${Object.keys(METERS).join(", ")} | kit ${KITS.join(", ")}
echo <time in quarter notes 0.25-2> <repeats 0-85> | hall <reverb seconds 0.3-6>
song Intro Verse1 Chorus Verse2 Chorus Outro = the sections in the order they play. A section can play many times. Leave it out and the open section loops.
track <Name>: <instrument> ${Object.entries(SETTINGS)
  .map(([key, [low, high, usual]]) => `${key}=${usual} (${low} to ${high})`)
  .join(" ")} mute. Settings are optional; up to ${MAX_TRACKS} tracks.
[Chorus 8 bars] starts a section: a one-word name, then its length, up to ${MAX_BARS} bars. It may have its own meter and tempo, like [Bridge 4 bars 7/8 96]. Up to ${MAX_SECTIONS} sections, each written once. Steps are sixteenth notes; a bar has: ${Object.entries(
  METERS
)
  .map(([meter, { steps }]) => `${meter}=${steps}`)
  .join(", ")}.
Under it, <Track name>: <bar> | <bar> | <bar>. Leave out silent tracks. In a section of several bars:
- | separates bars. Each bar starts on its bar line, so a miscount never shifts the bars after it.
- % repeats the bar before, %:3 repeats it three times.
- A line shorter than the section starts over: one bar of drums fills all 8, two bars of bass play four times. Write rests (.) for bars that should be silent.
A bar is written one of two ways:
- Hits, a character a step: x hit, X accent, o ghost, . rest. Example: X..x..x.X..x..o.
- Notes, separated by spaces: C4 or F#3 or Bb5 (C4 is middle C), . for a rest. Add ! accent or ? ghost, then :steps for the length: E4!:4 is an accented quarter note, .:2 an eighth rest. A length can be a fraction: :4/3 is a triplet eighth, :1/2 a 32nd. ^ or v after a note is a quarter tone up or down: E4v. Join notes for a chord: C4+E4+G4:8. A chord name takes @: @Dm7:8, @G7/B:4. Put ~ in front to slide from the last note: ~G4:2. A length may ring past the bar line; write . in the bars it rings through.
Chord endings: (none) major, ${CHORD_NAMES.join(", ")}.
One track plays one line at a time; give a second line its own track.
Lines starting with # are comments.`

const ADVICE = `For a full-length song, aim for 2 to 4 minutes: at 4/4 and 120, a bar is 2 seconds, so 64 to 100 bars.
Use sections of 4 or 8 bars: an intro, verses, a chorus that returns, a bridge, an ending. Write Verse1 and Verse2 as separate sections when the melody differs.
Use 6 to 10 tracks with different jobs: drums (kick, snare or clap, hat), bass, chords, a pad or strings, a lead or voice, a counter-melody or fills. Give each its own octave, level and pan.
Let sections differ in energy: fewer tracks in verses, more in choruses, a drum fill or crash into a new part.
Give melodies a phrase that repeats and changes, with rests to breathe. Keep to one key unless you mean to leave it.
Write it with write_score, then use edit_score to add or change sections. Read any warnings that come back.`

/** What Pulse can be written with: the notation, every instrument by family, and the genres it ships. */
export const sounds = () => ({
  notation: NOTATION,
  advice: ADVICE,
  instruments: Object.fromEntries(INSTRUMENT_GROUPS.map((group) => [group.label, group.items.map((i) => i.value)])),
  genres: Object.values(GENRES).map((genre) => genre.name),
  example: GENRES.pop.score
})

type Text = { type: "string"; description: string }
type Flag = { type: "boolean"; description: string }
type Tool = {
  name: string
  description: string
  inputSchema: { type: "object"; properties: Record<string, Text | Flag>; required?: string[] }
  annotations?: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
  execute: (input: { score?: string; changes?: string; play?: boolean }) => object
}

declare global {
  interface ModelContext {
    registerTool?: (tool: Tool) => Promise<void> | void
  }
  interface Document {
    /** WebMCP. Only some browsers have it, so check before use. */
    modelContext?: ModelContext
  }
}

export type Composer = {
  /** What's on the page: the song, the open section and whether it plays. */
  state: () => { song: Song; open: number; playing: boolean }
  /** Replaces the song. Throws ScoreError, naming each line, when the text can't be read. */
  write: (score: string, play: boolean) => void
  /** Changes what the text names and leaves the rest. Throws like write. */
  edit: (changes: string, play: boolean) => void
}

/** What an agent hears back about the song it wrote, with what it may have forgotten. */
function report(song: Song, open: number) {
  const silent = song.tracks.filter((_, row) => song.sections.every(({ notes }) => !notes[row]!.length))
  const order = playOrder(song, open)
  const unplayed = song.order.length ? song.sections.filter((_, index) => !order.includes(index)) : []
  return {
    tracks: song.tracks.map((track) => track.name),
    sections: song.sections.map(({ name, bars }) => `${name}: ${bars} ${bars === 1 ? "bar" : "bars"}`),
    bars: songBars(song, open),
    seconds: Math.round(songSeconds(song, open)),
    warnings: [
      ...silent.map((track) => `${track.name} has no notes`),
      ...unplayed.map(({ name }) => `${name} is not in the song order`)
    ]
  }
}

/** A mistake in a score is an answer the agent can act on; anything else is a real failure. */
function answer(composer: Composer, run: () => void) {
  try {
    run()
    const { song, open } = composer.state()
    return { ok: true, ...report(song, open) }
  } catch (error) {
    if (error instanceof ScoreError) return { ok: false, error: error.message }
    throw error
  }
}

export function registerMusicTools(composer: Composer) {
  const register = (tool: Tool) => void document.modelContext?.registerTool?.(tool)
  register({
    name: "list_sounds",
    description:
      "How to write music for Pulse: the score notation, advice for a full-length song, every instrument by family (orchestral, band, percussion from around the world, voices, synths), the built-in genres, and a complete example song. Read this before write_score.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    execute: sounds
  })
  register({
    name: "read_score",
    description:
      "The whole song on the page as text: tempo, meter, tracks with their instruments and mix, every section's notes and the song order. To change part of it, pass only that part to edit_score.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => {
      const { song, open, playing } = composer.state()
      return { score: formatScore(song), playing, openSection: song.sections[open]!.name }
    }
  })
  register({
    name: "write_score",
    description:
      "Replaces the song with a score: anything from a one-bar loop to a full-length song with many sections and instruments, in any genre. The person can undo it. Answers with its length and warnings. A mistake changes nothing and answers with every line to fix. Write original music; don't transcribe songs someone else owns.",
    inputSchema: {
      type: "object",
      properties: {
        score: { type: "string", description: "The song, in the notation list_sounds explains." },
        play: { type: "boolean", description: "Start playing it. The browser may wait for the person's first click." }
      },
      required: ["score"]
    },
    execute: ({ score = "", play = false }) => answer(composer, () => composer.write(String(score), play === true))
  })
  register({
    name: "edit_score",
    description:
      "Changes part of the song, in the same notation. Send only what changes: settings, a `track` line to add a track or change its instrument and mix, a [Section] with only the tracks to rewrite, or a new [Section]. Everything else stays, and music that is playing carries on. To silence a track in a section, write a rest: `Bass: .`. Add a new section's name to the `song` line to hear it.",
    inputSchema: {
      type: "object",
      properties: {
        changes: { type: "string", description: "The lines to change, such as `tempo 96` or a [Chorus] and its Bass." },
        play: { type: "boolean", description: "Start playing if the song is stopped." }
      },
      required: ["changes"]
    },
    execute: ({ changes = "", play = false }) => answer(composer, () => composer.edit(String(changes), play === true))
  })
}
