import { GENRES } from "./genres.ts"
import { INSTRUMENT_GROUPS } from "./instruments.ts"
import { CHORD_NAMES, KITS, METERS, ScoreError, SETTINGS } from "./score.ts"

// ui-sdk's tools (snapshot, query, act) work every control on the page. These three hand an agent the music itself:
// read the song, write a song, and look up what a song can be made of.

export const NOTATION = `A song is plain text, one thing per line.
tempo 40-240 (quarter notes a minute) | swing 0-60 (33 is a triplet feel) | meter ${Object.keys(METERS).join(", ")} | kit ${KITS.join(", ")}
echo <time in quarter notes 0.25-2> <repeats 0-85> | hall <reverb seconds 0.3-6>
song AABA = the order bars play in. Leave it out and the open pattern loops.
track <Name>: <instrument> ${Object.entries(SETTINGS)
  .map(([key, [low, high, usual]]) => `${key}=${usual} (${low} to ${high})`)
  .join(" ")} mute. Settings are optional; up to 16 tracks.
[A] starts a pattern, A to P, each written once. A pattern may have its own meter and tempo, like [B 7/8 96]. A pattern is one bar, counted in sixteenth-note steps: ${Object.entries(
  METERS
)
  .map(([meter, { steps }]) => `${meter}=${steps}`)
  .join(", ")}.
Under it, <Track name>: <notes>. Leave out silent tracks. Notes are written one of two ways:
- Hits, a character a step: x hit, X accent, o ghost, . rest. Example: X..x..x.X..x..o.
- Notes, separated by spaces: C4 or F#3 or Bb5 (C4 is middle C), . for a rest. Add ! accent or ? ghost, then :steps for the length: E4!:4 is an accented quarter note, .:2 an eighth rest. A length can be a fraction: :4/3 is a triplet eighth, :1/2 a 32nd. ^ or v after a note is a quarter tone up or down: E4v. Join notes for a chord: C4+E4+G4:8. A chord name takes @: @Dm7:8, @G7/B:4. Put ~ in front to slide from the last note: ~G4:2. A length may ring past the bar line.
Chord endings: (none) major, ${CHORD_NAMES.join(", ")}.
One track plays one line at a time; give a second line its own track.
Lines starting with # are comments.`

/** What Pulse can be written with: the notation, every instrument by family, and the genres it ships. */
export const sounds = () => ({
  notation: NOTATION,
  instruments: Object.fromEntries(INSTRUMENT_GROUPS.map((group) => [group.label, group.items.map((i) => i.value)])),
  genres: Object.values(GENRES).map((genre) => genre.name),
  example: GENRES.bossa.score
})

type Text = { type: "string"; description: string }
type Flag = { type: "boolean"; description: string }
type Tool = {
  name: string
  description: string
  inputSchema: { type: "object"; properties: Record<string, Text | Flag>; required?: string[] }
  annotations?: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
  execute: (input: { score?: string; play?: boolean }) => object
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
  read: () => { score: string; playing: boolean; openPattern: string }
  /** Replaces the song. Throws ScoreError, naming the line, when the text can't be read. */
  write: (score: string, play: boolean) => { tracks: string[]; bars: number; seconds: number }
}

export function registerMusicTools(composer: Composer) {
  const register = (tool: Tool) => void document.modelContext?.registerTool?.(tool)
  register({
    name: "list_sounds",
    description:
      "How to write music for Pulse: the score notation, every instrument by family (orchestral, band, percussion from around the world, voices, synths), the built-in genres, and an example score. Read this before write_score.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    execute: sounds
  })
  register({
    name: "read_score",
    description:
      "The whole song on the page as text: tempo, meter, tracks with their instruments and mix, every pattern's notes and the song order. To change part of it, edit this text and pass it to write_score.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: composer.read
  })
  register({
    name: "write_score",
    description:
      "Replaces the song with a score, in any genre, meter and instrumentation. The person can undo it. A mistake changes nothing and answers with the line and what would work. Write original music; don't transcribe songs someone else owns.",
    inputSchema: {
      type: "object",
      properties: {
        score: { type: "string", description: "The song, in the notation list_sounds explains." },
        play: { type: "boolean", description: "Start playing it. The browser may wait for the person's first click." }
      },
      required: ["score"]
    },
    execute: ({ score = "", play = false }) => {
      try {
        return { ok: true, ...composer.write(String(score), play === true) }
      } catch (error) {
        if (error instanceof ScoreError) return { ok: false, error: error.message }
        throw error
      }
    }
  })
}
