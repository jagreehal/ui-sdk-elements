import assert from "node:assert/strict"
import test from "node:test"
import { GENRES, isGenre } from "./genres.ts"
import { INSTRUMENTS } from "./instruments.ts"
import { Clock, timeOf } from "./clock.ts"
import { changedRows, octaveFor, octaveNames, setKey, setMeter, setSteps, setTempo } from "./edit.ts"
import { barOf, barSeconds, formatNotes, formatScore, newTrack, parseNotes, parseScore, tidy } from "./score.ts"

const lead = (line: string) => `track Lead: piano\n[A]\nLead: ${line}`

test("every genre parses, fits its bars, plays only written patterns and survives a round trip", () => {
  for (const id of Object.keys(GENRES)) {
    assert(isGenre(id))
    let song
    try {
      song = parseScore(GENRES[id].score)
    } catch (error) {
      throw new Error(`${id}: ${String(error)}`, { cause: error })
    }
    assert.deepEqual(parseScore(formatScore(song)), song, id)
    for (const [letter, pattern] of song.patterns.entries()) {
      const { steps } = barOf(song, letter)
      for (const [row, notes] of pattern.entries()) {
        const label: string = `${id} ${"ABCDEFGHIJKLMNOP"[letter]} ${song.tracks[row]!.name}`
        assert.deepEqual(tidy(notes), notes, `${label}: overlapping notes`)
        const last = notes.at(-1)
        // The longest pieces let a final note ring on, but a miscounted bar lands far outside.
        if (last) assert(last.at + last.len <= steps + 4, `${label} ends at ${last.at + last.len} of ${steps}`)
      }
    }
    for (const index of song.order)
      assert(
        song.patterns[index]!.some((notes) => notes.length),
        `${id}: empty bar`
      )
    for (const [row, track] of song.tracks.entries())
      assert(
        song.patterns.some((pattern) => pattern[row]!.length),
        `${id}: ${track.name} never plays`
      )
  }
})

test("notes carry pitch, length, dynamics, slides and chords", () => {
  assert.deepEqual(parseNotes("C4!:4 .:2 ~Bb3? E4+G4:2", 16, 60), [
    { at: 0, len: 4, keys: [60], dynamic: "accent", slide: false },
    { at: 6, len: 1, keys: [58], dynamic: "ghost", slide: true },
    { at: 7, len: 2, keys: [64, 67], dynamic: "normal", slide: false }
  ])
  const pitches = (chord: string) => parseNotes(chord, 16, 60)[0]!.keys.map((key) => key % 12)
  assert.deepEqual(new Set(pitches("@Dm7")), new Set([2, 5, 9, 0]))
  assert.deepEqual(new Set(pitches("@F#m7b5/C")), new Set([6, 9, 0, 4]))
  assert.deepEqual(parseNotes("@E5", 16, 60)[0]!.keys, [40, 47, 52])
})

test("triplets, 32nds and quarter tones are exact, and read back as written", () => {
  const line = "C4:4/3 D4:4/3 E4:4/3 F4:1/2 G4:1/2 .:3 D#4^:8"
  const notes = parseNotes(line, 16, 60)
  assert.deepEqual(notes[2]!.at + notes[2]!.len, 4)
  assert.equal(notes[4]!.at, 4.5)
  assert.equal(notes[5]!.keys[0], 63.5)
  assert.equal(formatNotes(notes, 16, 60), line)
  assert.deepEqual(parseNotes("E4v", 16, 60)[0]!.keys, [63.5])
  assert.throws(() => parseNotes("C4:4/5", 16, 60), /divide a length by 2, 3/)
})

test("a pattern can keep its own tempo and meter", () => {
  const text = "tempo 120\nsong AB\ntrack Lead: tenor\n[A]\nLead: C4:16\n[B 7/8 60]\nLead: D4:14"
  const song = parseScore(text)
  assert.deepEqual([barSeconds(song, 0), barSeconds(song, 1)], [2, 3.5])
  assert.deepEqual(parseScore(formatScore(song)), song)
  assert.throws(() => parseScore("track Lead: tenor\n[A 9/9]"), /Line 2: .*like 6\/8/)
})

test("hits read as they look, with accents and ghosts", () => {
  const notes = parseNotes("X.o. | x...", 16, 60)
  assert.deepEqual(
    notes.map((note) => [note.at, note.dynamic]),
    [
      [0, "accent"],
      [2, "ghost"],
      [4, "normal"]
    ]
  )
})

test("a mistake names its line and what would work", () => {
  assert.throws(() => parseScore(lead("H4")), /Line 3: .*C4, F#3 or Bb5/)
  assert.throws(() => parseScore(lead("@Cwat")), /Line 3: .*Endings: m, 5|Line 3: .*Endings/)
  assert.throws(() => parseScore(lead("C4:16 D4")), /after the bar's 16 steps/)
  assert.throws(() => parseScore(lead("x".repeat(17))), /17 steps in a bar of 16/)
  assert.throws(() => parseScore("track Lead: kazoo"), /Line 1: No instrument "kazoo"/)
  assert.throws(() => parseScore("tempo 900\ntrack Lead: piano"), /tempo is a number from 40 to 240/)
  assert.throws(() => parseScore("tempo 90"), /at least one track/)
  assert.throws(() => parseScore("track <img src=x>: piano"), /up to 24 letters/)
})

test("every instrument can be written in a score", () => {
  const ids = Object.keys(INSTRUMENTS)
  for (const id of ids) assert.equal(parseScore(`track One: ${id}`).tracks[0]!.instrument, id)
})

test("whatever the editor writes, the score reads back", () => {
  const notes = setSteps(parseNotes(".:1/24 C4:16", 16, 60), new Set([0, 15]), 60, { len: 1, dynamic: "normal" })
  assert.deepEqual(parseNotes(formatNotes(notes, 16, 60), 16, 60), notes)
  assert.equal(newTrack("piano", ["piano"]).name, "Piano 2")
  assert.throws(() => parseNotes("A0v", 16, 60), /outside A0 to C8/)
  assert.throws(() => parseScore("track Kick: kick\n[A]\nKick: x\n[A 2/4]"), /Line 4: \[A\] is already written/)
})

test("a pattern with its own tempo keeps meter edits to itself", () => {
  const song = parseScore("track Kick: kick\n[A]\nKick: ...............x\n[B 96]")
  setMeter(song, 1, "2/4")
  setTempo(song, 1, 60)
  assert.deepEqual([song.meter, song.changes[1]], ["4/4", { meter: "2/4", tempo: 60 }])
  assert.equal(song.patterns[0]![0]!.length, 1)
})

test("a grid edit reports only the rows and notes it changed", () => {
  const [change, ...others] = changedRows(["0:0", "0:1", "1:4"], ["0:0", "0:1", "0:8", "1:4"])
  assert.equal(others.length, 0)
  assert.deepEqual([change!.row, [...change!.steps]], [0, [0, 1, 8]])
  const notes = setSteps(parseNotes("C4:4/3 D4:4/3", 16, 60), change!.steps, 60, { len: 1, dynamic: "normal" })
  assert.equal(notes.find(change!.isNew)?.at, 8)
})

test("swing keeps notes in order, between the steps too", () => {
  const song = parseScore("tempo 60\nswing 60\ntrack Kick: kick")
  const times = [0, 0.5, 1, 1.5, 2].map((at) => timeOf(song, 0, at))
  assert.deepEqual(
    times.map((time) => time.toFixed(3)),
    ["0.000", "0.200", "0.400", "0.450", "0.500"]
  )
})

test("the clock stays in time when the tempo changes mid-bar", () => {
  const song = parseScore("tempo 240\ntrack Kick: kick")
  const clock = new Clock()
  clock.rewind(0)
  const before = [...clock.due(song, 0, false, 0, 0.5)]
  assert.equal(before.length, 8)
  song.tempo = 60
  const after = [...clock.due(song, 0, false, 0.5, 1)].map((tick) => tick.start + timeOf(song, 0, tick.step))
  assert.deepEqual(after, [0.5, 0.75])
})

test("the clock follows the song order and picks up from now after a sleep", () => {
  const song = parseScore("tempo 240\nsong AB\ntrack Kick: kick\n[A 2/4]")
  const clock = new Clock()
  clock.rewind(0)
  const ticks = [...clock.due(song, 0, false, 0, 1.51)]
  assert.deepEqual([ticks[8]!.step, ticks[8]!.pattern, ticks.at(-1)!.pattern], [0, 1, 0])
  const [next] = clock.due(song, 0, false, 60, 60.12)
  assert.ok(next!.start + timeOf(song, next!.pattern, next!.step) >= 60)
})

test("a note editor click adds its pitch once, and a second click takes it away", () => {
  const notes = parseNotes("C4:1/2 D4:1/2", 16, 60)
  const added = setKey(notes, 64, new Set([0]), { len: 1, dynamic: "normal" })
  assert.equal(formatNotes(added, 16, 60), "C4+E4:1/2 D4:1/2")
  assert.deepEqual(setKey(added, 64, new Set(), { len: 1, dynamic: "normal" }), notes)
})

test("a track is written once in each pattern", () => {
  assert.throws(() => parseScore("track Lead: tenor\n[A]\nLead: C4\nLead: D4"), /Line 4: Lead is already written/)
})

test("the note editor reaches down to A0", () => {
  assert.deepEqual(octaveNames(0), ["C1", "B0", "A#0", "A0"])
  assert.equal(octaveFor(parseScore("track Bass: double-bass\n[A]\nBass: A0:4"), 0, 0), 0)
})

test("a note before the first one starts on the instrument's home note", () => {
  const notes = setSteps(parseNotes(".:4 G3:4", 16, 60), new Set([2, 4]), 60, { len: 1, dynamic: "normal" })
  assert.equal(formatNotes(notes, 16, 60), ".:2 C4 . G3:4")
})

test("mute is a bare word, so mute=false is a mistake and not a mute", () => {
  assert.throws(() => parseScore("track Kick: kick mute=false"), /Line 1/)
  assert.equal(parseScore("track Kick: kick mute").tracks[0]!.muted, true)
})
