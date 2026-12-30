import { renderSong } from "./export.ts"
import { INSTRUMENTS, isInstrument, type InstrumentId } from "./instruments.ts"
import { LOUDNESS } from "./loudness.ts"
import { emptySong, newTrack, type Note } from "./score.ts"

// Runs in a browser for scripts/pulse-loudness.ts, which writes loudness.ts from what this returns.

const TARGET = 0.017
const LEVEL = 30
/** How far forward each family sits once every instrument measures the same. */
const FAMILY = new Map([
  ["Drum kit", 1.3],
  ["Percussion", 0.8],
  ["Bass", 1.35],
  ["Synths", 0.9],
  ["Effects", 0.7],
  ["Voices", 1.1]
])
/** Instruments that sit apart from their family. */
const OWN = new Map<InstrumentId, number>([
  ["kick", 2],
  ["rock-kick", 2],
  ["sub-kick", 2.1],
  ["hat", 0.45],
  ["open-hat", 0.5],
  ["ride", 0.4],
  ["ride-bell", 0.45],
  ["crash", 0.7],
  ["china", 0.7],
  ["brush", 0.6],
  ["side-stick", 0.7],
  ["shaker", 0.35],
  ["maracas", 0.35],
  ["triangle", 0.35],
  ["tambourine", 0.45],
  ["sleigh-bells", 0.4],
  ["cascara", 0.5],
  ["clave", 0.6],
  ["castanets", 0.5],
  ["guiro", 0.5],
  ["pad", 0.65],
  ["glass-pad", 0.6],
  ["crackle", 0.2],
  ["wind", 0.3]
])

/** The loudest 120 ms of an instrument's home note. */
async function loudest(id: InstrumentId) {
  const song = emptySong()
  song.hall = 0.3
  song.tracks = [{ ...newTrack(id, []), level: LEVEL, reverb: 0 }]
  const note: Note = { at: 0, len: 12, keys: [INSTRUMENTS[id].home], dynamic: "normal", slide: false }
  song.sections = [{ name: "A", bars: 1, notes: [[note]] }]
  const audio = await renderSong(song, 0)
  const data = audio.getChannelData(0)
  const size = Math.floor(audio.sampleRate * 0.12)
  let most = 0
  for (let from = 0; from + size < data.length; from += size >> 2)
    most = Math.max(
      most,
      data.subarray(from, from + size).reduce((sum, x) => sum + x * x, 0)
    )
  return Math.sqrt(most / size)
}

export async function measure() {
  const ids = Object.keys(INSTRUMENTS).filter(isInstrument)
  const gains: [InstrumentId, number][] = []
  for (let i = 0; i < ids.length; i += 8)
    gains.push(
      ...(await Promise.all(
        ids.slice(i, i + 8).map(async (id): Promise<[InstrumentId, number]> => {
          const forward = OWN.get(id) ?? FAMILY.get(INSTRUMENTS[id].group) ?? 1
          const gain = ((LOUDNESS[id] * TARGET) / (await loudest(id))) * forward
          return [id, Number(Math.min(40, Math.max(0.02, gain)).toPrecision(3))]
        })
      ))
    )
  return gains
}
