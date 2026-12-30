import { timeOf } from "./clock.ts"
import { barOf, lengthOf, playOrder, sectionSeconds, tempoOf, type Song } from "./score.ts"
import { playStep, Synth } from "./synth.ts"

/** The song once through (or the given section, if it has no order) as audio, faster than real time. */
export async function renderSong(live: Song, open: number, sampleRate = 44100) {
  // Bars are scheduled as rendering goes, so work from a copy the person can't edit meanwhile.
  const song = structuredClone(live)
  const order = playOrder(song, open)
  const bars: { section: number; start: number; from: number; time: number }[] = []
  let end = 0.05
  let ringing = 0
  for (const section of order) {
    const { steps } = barOf(song, section)
    for (let from = 0; from < lengthOf(song, section); from += steps)
      bars.push({ section, start: end, from, time: end + timeOf(song, section, from) })
    for (const note of song.sections[section]!.notes.flat())
      ringing = Math.max(ringing, end + timeOf(song, section, note.at + note.len))
    end += sectionSeconds(song, section)
  }
  // Room for the last notes, their release, and the echo until it's a thousandth as loud. Silence is trimmed after.
  const repeats = song.feedback > 0 ? Math.log(0.001) / Math.log(song.feedback / 100) : 1
  const slowest = Math.min(...order.map((section) => tempoOf(song, section)))
  const echo = song.tracks.some((track) => track.echo > 0) ? (repeats * song.echo * 60) / slowest : 0
  const seconds = Math.max(end, ringing) + 4 + song.hall + Math.min(20, echo)
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate)
  const synth = new Synth(ctx)
  synth.apply(song)
  // One bar at a time, a little ahead: a graph holding every note of the song at once renders far slower.
  const schedule = ({ section, start, from }: (typeof bars)[number]) => {
    for (let step = from; step < from + barOf(song, section).steps; step++) playStep(synth, song, section, step, start)
  }
  for (const [i, bar] of bars.entries()) {
    if (i === 0) schedule(bar)
    else
      void ctx.suspend(bar.time - 0.05).then(() => {
        schedule(bar)
        return ctx.resume()
      })
  }
  return trim(await ctx.startRendering(), end)
}

/** Drops the silence after the music, but never before `least` seconds, so a bar still loops cleanly. */
function trim(audio: AudioBuffer, least: number) {
  const sides = [audio.getChannelData(0), audio.getChannelData(1)]
  let length = audio.length
  const shortest = Math.min(length, Math.ceil(least * audio.sampleRate))
  while (length > shortest && sides.every((data) => Math.abs(data[length - 1]!) < 0.0002)) length--
  const trimmed = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: audio.sampleRate })
  for (const [side, data] of sides.entries()) trimmed.copyToChannel(data.subarray(0, length), side)
  return trimmed
}

/** 16-bit stereo WAV. */
export function toWav(audio: AudioBuffer) {
  const sides = [audio.getChannelData(0), audio.getChannelData(1)]
  const size = audio.length * 4
  const view = new DataView(new ArrayBuffer(44 + size))
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, "RIFF")
  view.setUint32(4, 36 + size, true)
  text(8, "WAVEfmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, audio.sampleRate, true)
  view.setUint32(28, audio.sampleRate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  text(36, "data")
  view.setUint32(40, size, true)
  for (let i = 0; i < audio.length; i++)
    for (const [side, data] of sides.entries())
      view.setInt16(44 + i * 4 + side * 2, Math.max(-1, Math.min(1, data[i]!)) * 32767, true)
  return new Blob([view], { type: "audio/wav" })
}
