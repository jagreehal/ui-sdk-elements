import { formatScore, isKit, METERS, parseScore, tidy, type Note, type Song } from "./score.ts"

// The song lives in the URL as its score, so a link is the music and anyone (or any agent) can read it.
// A three-minute song with ten tracks makes a link of about 10 KB.

export const toHash = (song: Song) => `#${new URLSearchParams({ score: formatScore(song) })}`

/** The song in a link, or null when it holds none. Throws ScoreError when the score can't be read. */
export function fromHash(hash: string): Song | null {
  const params = new URLSearchParams(hash.slice(1))
  const score = params.get("score")
  if (score) return parseScore(score)
  const patterns = params.get("p")?.split(".")
  if (patterns?.length === 4 && patterns.every((text) => /^[0-9a-f]{24}$/.test(text)))
    return fromFirst(params, patterns)
  return null
}

const PLUCK = [55, 58, 60, 62, 65, 67, 70, 72]

/** The first version's own six tracks, in the order its links list them. */
const FIRST = `tempo 112
swing 12
hall 1.2
track Kick: kick level=90 reverb=0
track Snare: snare
track Clap: clap echo=35
track Hat: hat
track Open hat: open-hat
track Pluck: pluck echo=35`

/** Links from Pulse's first version: four patterns of six fixed tracks, each track's 16 steps as four hex digits. */
function fromFirst(params: URLSearchParams, patterns: string[]): Song {
  const song = parseScore(FIRST)
  const tempo = Number(params.get("t"))
  if (tempo >= 60 && tempo <= 180) song.tempo = tempo
  const swing = Number(params.get("s") ?? NaN)
  if (swing >= 0 && swing <= 60) song.swing = swing
  const kit = params.get("k")
  if (isKit(kit)) song.kit = kit
  const { steps } = METERS[song.meter]
  song.sections = patterns.map((text, index) => ({
    name: "ABCD"[index]!,
    bars: 1,
    notes: song.tracks.map((_, row) => {
      const bits = parseInt(text.slice(row * 4, row * 4 + 4), 16) || 0
      const notes = Array.from({ length: steps }, (_, at) => at).flatMap((at): Note[] => {
        // Pluck had no pitches of its own: it walked this scale by step number.
        const key = row === 5 ? PLUCK[(at * 3 + Math.floor(at / 4)) % PLUCK.length]! : 60
        return bits & (1 << at) ? [{ at, len: 1, keys: [key], dynamic: "normal", slide: false }] : []
      })
      return tidy(notes)
    })
  }))
  return song
}
