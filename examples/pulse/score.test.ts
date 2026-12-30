import assert from "node:assert/strict"
import test from "node:test"
import { GENRES, isGenre } from "./genres.ts"
import { INSTRUMENTS } from "./instruments.ts"
import { Clock, timeOf } from "./clock.ts"
import {
  changedRows,
  octaveFor,
  octaveNames,
  removeSection,
  setBars,
  setKey,
  setMeter,
  setSteps,
  setTempo
} from "./edit.ts"
import {
  formatLine,
  formatNotes,
  formatScore,
  lengthOf,
  newTrack,
  parseLine,
  parseNotes,
  parseScore,
  sectionSeconds,
  tidy
} from "./score.ts"

const lead = (line: string) => `track Lead: piano\n[A]\nLead: ${line}`

test("every genre parses, fits its bars, plays only written sections and survives a round trip", () => {
  for (const id of Object.keys(GENRES)) {
    assert(isGenre(id))
    let song
    try {
      song = parseScore(GENRES[id].score)
    } catch (error) {
      throw new Error(`${id}: ${String(error)}`, { cause: error })
    }
    assert.deepEqual(parseScore(formatScore(song)), song, id)
    for (const [index, section] of song.sections.entries()) {
      const steps = lengthOf(song, index)
      for (const [row, notes] of section.notes.entries()) {
        const label: string = `${id} ${section.name} ${song.tracks[row]!.name}`
        assert.deepEqual(tidy(notes), notes, `${label}: overlapping notes`)
        const last = notes.at(-1)
        // The longest pieces let a final note ring on, but a miscounted bar lands far outside.
        if (last) assert(last.at + last.len <= steps + 4, `${label} ends at ${last.at + last.len} of ${steps}`)
      }
    }
    for (const index of song.order)
      assert(
        song.sections[index]!.notes.some((notes) => notes.length),
        `${id}: empty bar`
      )
    for (const [row, track] of song.tracks.entries())
      assert(
        song.sections.some(({ notes }) => notes[row]!.length),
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

test("a section can keep its own tempo and meter", () => {
  const text = "tempo 120\nsong AB\ntrack Lead: tenor\n[A]\nLead: C4:16\n[B 7/8 60]\nLead: D4:14"
  const song = parseScore(text)
  assert.deepEqual([sectionSeconds(song, 0), sectionSeconds(song, 1)], [2, 3.5])
  assert.deepEqual(parseScore(formatScore(song)), song)
  assert.throws(() => parseScore("track Lead: tenor\n[A 9/9]"), /Line 2: Can.t read "9\/9".*6\/8/)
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

test("a section with its own tempo keeps meter edits to itself", () => {
  const song = parseScore("track Kick: kick\n[A]\nKick: ...............x\n[B 96]")
  setMeter(song, 1, "2/4")
  setTempo(song, 1, 60)
  assert.deepEqual([song.meter, song.sections[1]!.meter, song.sections[1]!.tempo], ["4/4", "2/4", 60])
  assert.equal(song.sections[0]!.notes[0]!.length, 1)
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
  assert.deepEqual([ticks[8]!.step, ticks[8]!.section, ticks.at(-1)!.section], [0, 1, 0])
  const [next] = clock.due(song, 0, false, 60, 60.12)
  assert.ok(next!.start + timeOf(song, next!.section, next!.step) >= 60)
})

test("a note editor click adds its pitch once, and a second click takes it away", () => {
  const notes = parseNotes("C4:1/2 D4:1/2", 16, 60)
  const added = setKey(notes, 64, new Set([0]), { len: 1, dynamic: "normal" })
  assert.equal(formatNotes(added, 16, 60), "C4+E4:1/2 D4:1/2")
  assert.deepEqual(setKey(added, 64, new Set(), { len: 1, dynamic: "normal" }), notes)
})

test("a track is written once in each section", () => {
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

test("a section of several bars reads bar by bar, with repeats", () => {
  const starts = (line: string, bars: number) => parseLine(line, 16, bars, 60).map((note) => note.at)
  assert.deepEqual(starts("x | . | x | %", 4), [0, 32, 48])
  assert.deepEqual(starts("x | %:2 | .", 4), [0, 16, 32])
  assert.deepEqual(starts("x | ....x", 4), [0, 20, 32, 52], "a short line starts over")
  assert.deepEqual(starts("C4:4 | D4:4", 2), [0, 16], "a short bar leaves the next on its bar line")
  const held = parseLine("C4:32 | .", 16, 2, 60)
  assert.equal(held[0]!.len, 32)
  assert.deepEqual(parseLine(formatLine(held, 16, 2, 60), 16, 2, 60), held)
  assert.equal(formatLine(parseLine("x...x...", 16, 8, 60), 16, 8, 60), "x...x...........")
  assert.throws(() => parseLine("x | y", 16, 2, 60), /Bar 2: /)
  assert.throws(() => parseLine("% | x", 16, 2, 60), /can't come first/)
  assert.throws(() => parseLine("x | x | x", 16, 2, 60), /3 bars in a section of 2/)
})

test("sections have names, play in a named order and count their own bars", () => {
  const song = parseScore(
    "song verse 1 Chorus Verse1\ntrack Kick: kick\n[Verse 1]\nKick: x | %:3\n[Chorus 8 bars 6/8 90]\nKick: x"
  )
  assert.deepEqual(
    song.sections.map(({ name, bars, meter, tempo }) => [name, bars, meter, tempo]),
    [
      ["Verse1", 4, undefined, undefined],
      ["Chorus", 8, "6/8", 90]
    ]
  )
  assert.deepEqual(song.order, [0, 1, 0])
  assert.equal(song.sections[1]!.notes[0]!.length, 8)
  assert.deepEqual(parseScore(formatScore(song)), song)
  assert.throws(() => parseScore("song Verse Bridge\ntrack Kick: kick\n[Verse]"), /Line 1: "Bridge" is not a section/)
})

test("links from before sections had names keep their silent bars", () => {
  const song = parseScore("song AABD\ntrack Kick: kick\n[A]\nKick: x")
  assert.deepEqual(
    song.order.map((index) => song.sections[index]!.name),
    ["A", "A", "B", "D"]
  )
})

test("every mistake is reported at once, and one mistake is reported once", () => {
  const text = "track Lead: electric guitar\ntrack Bass: bass\ntempo 900\n[A]\nLead: C4\nBass: H2\n[B 99 bars]"
  assert.throws(
    () => parseScore(text),
    ({ message }: Error) => {
      assert.deepEqual(
        message.split("\n").map((line) => line.split(":")[0]),
        ["Line 1", "Line 3", "Line 6", "Line 7"]
      )
      assert.match(message, /Close: .*guitar/)
      return true
    }
  )
})

test("a track too many is one mistake, however often it plays", () => {
  const tracks = Array.from({ length: 25 }, (_, i) => `track T${i}: piano`).join("\n")
  assert.throws(() => parseScore(`${tracks}\n[A]\nT24: C4\n[B]\nT24: C4`), {
    message: "Line 25: A song has up to 24 tracks"
  })
})

test("an edit changes only what it names", () => {
  const song = parseScore(
    "tempo 100\nsong Verse\ntrack Kick: kick\ntrack Bass: bass\n[Verse 2 bars]\nKick: x\nBass: C2:4 | D2:4"
  )
  const next = parseScore(
    "song Verse Chorus\ntrack Lead: tenor\n[Verse]\nBass: E2:4\n[Chorus 4 bars]\nLead: C4:16",
    song
  )
  assert.equal(next.tempo, 100)
  assert.deepEqual(next.sections[0]!.notes[0], song.sections[0]!.notes[0])
  assert.deepEqual(
    next.sections[0]!.notes[1]!.map((note) => note.keys[0]),
    [40, 40]
  )
  assert.deepEqual([next.order, next.sections[1]!.bars, next.tracks.length], [[0, 1], 4, 3])
  assert.equal(song.sections.length, 1, "the song it started from is untouched")
  assert.deepEqual(parseScore(formatScore(next)), next)
})

test("changing a section's length or meter keeps each note in its bar", () => {
  const song = parseScore("song AB\ntrack Kick: kick\n[A 4 bars]\nKick: x...........x...\n[B]\nKick: x")
  setMeter(song, 0, "3/4")
  assert.deepEqual(
    song.sections[0]!.notes[0]!.map((note) => note.at),
    [0, 12, 24, 36]
  )
  setBars(song, 0, 2)
  assert.equal(song.sections[0]!.notes[0]!.length, 2)
  removeSection(song, 0)
  assert.deepEqual([song.sections[0]!.name, song.order], ["B", [0]])
})

test("an edit that changes the meter keeps every section's notes in their bars", () => {
  const song = parseScore("track Kick: kick\n[A 3 bars]\nKick: x...........x...\n[B 2 bars 6/8]\nKick: x")
  const next = parseScore("meter 3/4", song)
  assert.deepEqual(
    next.sections.map(({ notes }) => notes[0]!.map((note) => note.at)),
    [
      [0, 12, 24],
      [0, 12]
    ]
  )
})

test("a one-bar section takes one bar", () => {
  const song = parseScore("track Lead: piano\n[A]\nLead: C4:4")
  assert.throws(() => parseScore("[A]\nLead: C4:4 | D4:4", song), /Line 2: 2 bars in a section of 1/)
  assert.equal(parseScore("[A 2 bars]\nLead: C4:4 | D4:4", song).sections[0]!.notes[0]![1]!.at, 16)
})

test("a song order reads back as the sections it names", () => {
  const song = parseScore("song A B\ntrack Kick: kick\n[A]\n[B]\n[AB]")
  assert.deepEqual(parseScore(formatScore(song)).order, [0, 1])
  assert.throws(() => parseScore("song CODA\ntrack Kick: kick\n[Verse]"), /"CODA" is not a section/)
})
