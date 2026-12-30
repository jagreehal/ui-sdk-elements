import "../../src/theme.css"
import "./style.css"
import { getLoadedEntries, onEntriesLoaded } from "../../src/loader.ts"
import { registerShortcut, toast } from "@ui-sdk/web"
import { createAgent, registerTools } from "@ui-sdk/web/agent"
import { stepGridHtml } from "../../src/components/step-grid.ts"
import {
  cells,
  changedRows,
  octaveFor,
  octaveKeys,
  octaveNames,
  randomBar,
  removeSection,
  removeTrack,
  setBars,
  setKey,
  setMeter,
  setOwn,
  setSteps,
  setTempo
} from "./edit.ts"
import type { Brush } from "./edit.ts"
import { Engine } from "./engine.ts"
import { renderSong, toWav } from "./export.ts"
import { GENRE_GROUPS, GENRES, isGenre } from "./genres.ts"
import { INSTRUMENT_GROUPS, INSTRUMENTS, isInstrument, isPitched } from "./instruments.ts"
import { fromHash, toHash } from "./link.ts"
import { dial, groups, items, select } from "./markup.ts"
import {
  addTrack,
  barOf,
  formatNotes,
  formatOrder,
  formatScore,
  freeName,
  inBar,
  isKit,
  isMeter,
  isOwn,
  isSectionName,
  MAX_SECTIONS,
  MAX_TRACKS,
  meterOf,
  METERS,
  newSection,
  newTrack,
  parseNotes,
  parseOrder,
  parseScore,
  ScoreError,
  setInstrument,
  SETTINGS,
  songBars,
  songSeconds,
  tempoOf,
  withBar,
  type Dynamic,
  type Note,
  type Section,
  type Setting,
  type Song
} from "./score.ts"
import { drawScope } from "./scope.ts"
import { registerMusicTools } from "./webmcp.ts"

type El<T = object> = HTMLElement & T
type Change<T> = { value: T; reason?: string }
type GridProps = {
  value: string[]
  held: string[]
  tracks: string[]
  steps: number
  beat: number
  playhead: number
}
type Field = El<{ invalid: boolean | undefined }>

const $ = <T = object>(selector: string) => document.querySelector<El<T>>(selector)!
const setValue = (selector: string, value: string | number | null) =>
  ($<{ value: string | number | null }>(selector).value = value)

/** ui-sdk reports changes (valuechange, pressedchange, action) as a CustomEvent whose detail holds the value. */
function onChange<T>(target: HTMLElement, type: string, listener: (change: Change<T>) => void) {
  target.addEventListener(type, (event) => {
    if (event instanceof CustomEvent) listener(event.detail)
  })
}

/* —— State: one song, and where the person is in it —— */

let song: Song = parseScore(GENRES.pulse.score)
/** The open section, and which of its bars the grids show. */
let current = 0
let view = 0
let selected = 0
let octave = 4
/** The meter the grids are drawn for; a section can have its own. */
let shownMeter = song.meter
let shownSections = ""
let shownBars = 0
let playhead = { step: -1, section: 0 }
const brush: Brush = { len: 2, dynamic: "normal" }
const engine = new Engine(song)
const grid = $<GridProps>("#grid")
const roll = $<GridProps>("#roll")

const section = () => song.sections[current]!
/** A track's notes in the bar on show, counted from its bar line. */
const notesAt = (row: number) => inBar(section().notes[row]!, barOf(song, current).steps, view)
const writeBar = (row: number, notes: Note[]) =>
  (section().notes[row] = withBar(section().notes[row]!, barOf(song, current).steps, view, notes))
const homeOf = (row: number) => INSTRUMENTS[song.tracks[row]!.instrument].home

/* —— Saving: the URL and undo both hold the score —— */

const genreByScore = new Map(Object.entries(GENRES).map(([id, { score }]) => [formatScore(parseScore(score)), id]))
const past: string[] = []
let saved = ""
let saveTimer: ReturnType<typeof setTimeout> | undefined

function save() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(flush, 200)
}

function flush() {
  clearTimeout(saveTimer)
  const text = formatScore(song)
  if (text === saved) return
  if (saved) past.push(saved)
  if (past.length > 100) past.shift()
  saved = text
  history.replaceState(null, "", toHash(song))
  // Named only while the song is still that genre's piece, note for note.
  setValue("#genre", genreByScore.get(text) ?? null)
  showScore()
}

function undo() {
  flush()
  const text = past.pop()
  if (!text) return void toast("Nothing to undo")
  saved = ""
  show(parseScore(text))
  flush()
  toast("Undone")
}

const isWritten = ({ notes }: Section) => notes.some((row) => row.length)
/** Where a song begins: the first in its order, or the first section with notes when it has no order. */
const firstSection = (from: Song) => from.order[0] ?? Math.max(0, from.sections.findIndex(isWritten))

/** Opens another song, from its first bar if music is playing. The one before it stays in undo. */
function open(next: Song) {
  if (saved) flush()
  current = firstSection(next)
  view = 0
  show(next)
  engine.restart()
  flush()
}

/** Puts a version of the song on the page. Music that is playing carries on from where it was. */
function show(next: Song) {
  song = next
  engine.song = song
  engine.refresh()
  if (!song.sections[current]) current = firstSection(song)
  engine.section = current
  selected = Math.min(selected, song.tracks.length - 1)
  showSong()
}

/** After an edit to notes: what's on the page, the sound and the link all follow. */
function edited() {
  showBar(current)
  save()
}

/* —— Markup the loader upgrades —— */

$("#genre-slot").innerHTML = select("genre", "Genre", groups(GENRE_GROUPS), "pulse")
$("#meter-slot").innerHTML = select(
  "meter",
  "Meter",
  items(Object.keys(METERS).map((value) => ({ value, label: value }))),
  "4/4"
)
$("#instrument-slot").innerHTML = select("instrument", "Instrument", groups(INSTRUMENT_GROUPS), "kick")
$("#length-slot").innerHTML = select(
  "length",
  "Note length",
  items([
    { value: "1", label: "Sixteenth" },
    { value: "2", label: "Eighth" },
    { value: "3", label: "Dotted eighth" },
    { value: "4", label: "Quarter" },
    { value: "6", label: "Dotted quarter" },
    { value: "8", label: "Half" },
    { value: "12", label: "Dotted half" },
    { value: "16", label: "Whole" }
  ]),
  "2"
)

/* —— Showing the song —— */

function showSong() {
  setValue("#swing", song.swing)
  setValue("#kit", song.kit)
  setValue("#echo", song.echo)
  setValue("#feedback", song.feedback)
  setValue("#hall", song.hall)
  setValue("#order", formatOrder(song.order, song.sections))
  showSections()
  showTracks()
}

/** The steps grid and the rulers, for the open section's meter. */
function showGrid() {
  const { steps, beat } = barOf(song, current)
  shownMeter = meterOf(song, current)
  const names = song.tracks.map((track) => track.name)
  document.documentElement.style.setProperty("--steps", String(steps))
  for (const ruler of document.querySelectorAll(".ruler"))
    ruler.innerHTML = Array.from(
      { length: steps },
      (_, i) => `<li${i % beat ? "" : ' class="beat"'}>${i + 1}</li>`
    ).join("")
  grid.innerHTML = stepGridHtml(names, steps)
  Object.assign(grid, { tracks: names, steps, beat })
  Object.assign(roll, { steps, beat })
}

/** The parts that depend on which tracks there are: grid rows, mixer strips and the track list. */
function showTracks() {
  showGrid()
  $("#mixer").innerHTML = song.tracks
    .map(
      (track, row) => `
    <div class="strip">
      ${dial({ id: `level-${row}`, label: `${track.name} level`, caption: track.name, min: 0, max: 100, value: track.level }, "fader")}
      <ui-toggle class="mute" id="mute-${row}"${track.muted ? " default-pressed" : ""}><button aria-label="Mute ${track.name}">M</button></ui-toggle>
    </div>`
    )
    .join("")
  for (const [row, track] of song.tracks.entries()) {
    onChange<number>($(`#level-${row}`), "valuechange", ({ value }) => mix(() => (track.level = value)))
    onChange<boolean>($(`#mute-${row}`), "pressedchange", ({ value }) => mix(() => (track.muted = value)))
  }

  $("#track-slot").innerHTML = select(
    "track",
    "Track",
    items(song.tracks.map(({ name }, row) => ({ value: String(row), label: name }))),
    String(selected)
  )
  onChange<string>($("#track"), "valuechange", ({ value }) => showTrack(Number(value)))
  showTrack(selected)
}

/** The track the note editor and the sound controls work on. */
function showTrack(row: number) {
  selected = row
  const track = song.tracks[row]!
  setValue("#track", String(row))
  setValue("#instrument", track.instrument)
  octave = octaveFor(song, current, row)
  setValue("#octave", String(octave))
  const knobs: [Setting, string][] = [
    ["pitch", "pitch"],
    ["decay", "decay"],
    ["pan", "pan"],
    ["echo", "echo send"],
    ["reverb", "reverb send"]
  ]
  $("#knobs").innerHTML = knobs
    .map(([key, label]) => {
      const [min, max] = SETTINGS[key]
      const caption = label[0]!.toUpperCase() + label.slice(1)
      return dial({ id: `knob-${key}`, label: `${track.name} ${label}`, caption, min, max, value: track[key] })
    })
    .join("")
  for (const [key] of knobs)
    onChange<number>($(`#knob-${key}`), "valuechange", ({ value }) => mix(() => (track[key] = value)))
  $("#track-title").textContent = `Notes: ${track.name}`
  const pitched = isPitched(track.instrument)
  $("#roll-panel").hidden = !pitched
  $("#roll-note").hidden = pitched
  showRoll()
  showBar(current)
}

function showRoll() {
  const names = octaveNames(octave)
  roll.innerHTML = stepGridHtml(names, barOf(song, current).steps)
  roll.tracks = names
}

const choices = (labels: string[]) =>
  "<ui-segmented-control-indicator></ui-segmented-control-indicator>" +
  labels.map((label, i) => `<ui-segmented-control-item value="${i}">${label}</ui-segmented-control-item>`).join("")

/** The section picker. Redrawn only when a name changes, so choosing one keeps the keyboard where it is. */
function showSections() {
  const names = song.sections.map(({ name }) => name)
  if (names.join() !== shownSections) $("#section").innerHTML = choices(names)
  shownSections = names.join()
}

/** One bar of a section, in both grids and as text. */
function showBar(index: number, bar = view) {
  current = index
  const { name, bars, notes } = section()
  view = Math.min(bar, bars - 1)
  engine.section = index
  if (meterOf(song, index) !== shownMeter) {
    showGrid()
    showRoll()
  }
  setValue("#section", String(index))
  if (bars !== shownBars) $("#bar").innerHTML = choices(Array.from({ length: bars }, (_, i) => String(i + 1)))
  shownBars = bars
  $("#bar-panel").hidden = bars === 1
  setValue("#bar", String(view))
  setValue("#bars", bars)
  if (!$("#name").contains(document.activeElement)) {
    setValue("#name", name)
    showProblem("#name-field")
  }
  setValue("#tempo", tempoOf(song, index))
  setValue("#meter", shownMeter)
  $<{ pressed: boolean }>("#own").pressed = isOwn(song, index)
  const { steps } = barOf(song, index)
  // Every note counted from this bar line, so one held over from an earlier bar still shows.
  const from = (row: number) => notes[row]!.map((note) => ({ ...note, at: note.at - view * steps }))
  const all = song.tracks.map((_, row) => cells(from(row), steps, () => [row]))
  grid.value = all.flatMap((track) => track.starts)
  grid.held = all.flatMap((track) => track.held)
  const keys = octaveKeys(octave)
  const mine = cells(from(selected), steps, (note) =>
    note.keys.map((key) => keys.indexOf(Math.floor(key))).filter((row) => row >= 0)
  )
  roll.value = mine.starts
  roll.held = mine.held
  // Typing keeps the person's own text and caret; the grid beside it shows what it means.
  if (!$("#line").contains(document.activeElement)) {
    setValue("#line", formatNotes(notesAt(selected), steps, homeOf(selected)))
    showProblem("#line-field")
  }
  showPlayhead()
}

function showPlayhead() {
  const step = playhead.section === current ? playhead.step - view * barOf(song, current).steps : -1
  grid.playhead = step
  roll.playhead = step
}

function showScore() {
  if ($("#score").contains(document.activeElement)) return
  setValue("#score", saved)
  showProblem("#score-field")
}

/** Shows what's wrong under a field, or clears it. */
function showProblem(field: string, problem?: string) {
  const element = document.querySelector<Field>(field)!
  element.invalid = problem ? true : undefined
  element.querySelector("ui-field-error")!.textContent = problem ?? ""
}

/** Runs an edit that reads text; a mistake is shown under its field and changes nothing. */
function attempt(field: string, run: () => void) {
  try {
    run()
    showProblem(field)
  } catch (error) {
    if (!(error instanceof ScoreError)) throw error
    showProblem(field, error.message)
  }
}

function mix(change: () => void) {
  change()
  engine.refresh()
  save()
}

/* —— Playing —— */

function setPlaying(playing: boolean) {
  const toggle = $<{ pressed: boolean }>("#play")
  if (toggle.pressed !== playing) toggle.pressed = playing
  if (playing) {
    void engine.start()
    // An agent can press Play before the person has used the page, and the browser holds the sound until they do.
    setTimeout(() => {
      if (engine.playing || !toggle.pressed) return
      setPlaying(false)
      toast("Press Play to hear it", { description: "Your browser starts sound once you have used the page." })
    }, 500)
  } else {
    engine.stop()
    playhead = { step: -1, section: current }
    showPlayhead()
    $("#where").textContent = ""
  }
}

function advance() {
  const reached = engine.reached()
  if (!reached) return
  playhead = reached
  const inOrder = song.order.length > 0 && !engine.loop
  const played = song.sections[reached.section]
  if (!played) return
  const bar = Math.floor(reached.step / barOf(song, reached.section).steps)
  const before = song.order.slice(0, reached.turn).reduce((sum, index) => sum + song.sections[index]!.bars, 0)
  const name = played.name.length > 1 ? `, ${played.name}` : ""
  $("#where").textContent = inOrder ? `Bar ${before + bar + 1} of ${songBars(song, current)}${name}` : ""
  // The page turns with the music, unless someone is in the middle of writing.
  const writing = $("#steps").contains(document.activeElement) || $("#notes").contains(document.activeElement)
  const turned = inOrder ? reached.section !== current || bar !== view : reached.section === current && bar !== view
  if (turned && !writing) return showBar(reached.section, bar)
  showPlayhead()
}

/** Hears one written note, when the song isn't already playing it. */
function audition(row: number, note: Note | undefined, reason?: string) {
  if (note && !engine.playing && reason !== "imperative") engine.audition(row, note)
}

/* —— Whole-song actions —— */

function openGenre(id: string) {
  if (!isGenre(id)) return
  open(parseScore(GENRES[id].score))
  toast(GENRES[id].name, { description: "Your last song is one Undo away." })
}

function randomize() {
  for (const [row, notes] of randomBar(song, current).entries()) writeBar(row, notes)
  edited()
  toast(`${place()} randomized`, { description: "Press R again, or shape it by hand." })
}

/** The bar on show, by name. */
const place = () => (section().bars > 1 ? `${section().name}, bar ${view + 1}` : section().name)

/** A long take is hundreds of megabytes of audio in memory. */
const LONGEST_EXPORT = 15 * 60

async function exportWav() {
  if (songSeconds(song, current) > LONGEST_EXPORT) return void toast("A WAV can hold up to 15 minutes")
  toast("Rendering your song")
  const url = URL.createObjectURL(toWav(await renderSong(song, current)))
  const link = Object.assign(document.createElement("a"), { href: url, download: "pulse.wav" })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

async function share() {
  flush()
  try {
    await navigator.clipboard.writeText(location.href)
    toast("Share link copied", { description: "The link holds the whole song: notes, instruments and mix." })
  } catch {
    toast("Your browser didn't allow copying", { description: "Copy the address bar instead: it is the share link." })
  }
}

function writeScore(text: string, play: boolean) {
  open(parseScore(text))
  if (play) setPlaying(true)
}

/** Changes the parts of the song the text names. Music that is playing carries on. */
function editScore(text: string, play: boolean) {
  const next = parseScore(text, song)
  flush()
  show(next)
  flush()
  if (play) setPlaying(true)
}

function addSection(next: Section) {
  if (song.sections.length === MAX_SECTIONS) return void toast(`A song has up to ${MAX_SECTIONS} sections`)
  song.sections.push(next)
  showSections()
  showBar(song.sections.length - 1, 0)
  save()
  toast(`${next.name} added`, {
    description: song.order.length ? "Add its name to the song order to hear it in the song." : undefined
  })
}

const actions = {
  randomize,
  add: () => addSection(newSection(freeName(song.sections), song.tracks.length)),
  duplicate: () => addSection({ ...structuredClone(section()), name: freeName(song.sections, section().name) }),
  clear: () => {
    section().notes = song.tracks.map(() => [])
    edited()
    toast(`${section().name} cleared`)
  },
  remove: () => {
    if (song.sections.length === 1) return void toast("A song needs at least one section")
    const { name } = section()
    removeSection(song, current)
    current = Math.max(0, current - 1)
    showSong()
    save()
    toast(`${name} removed`, { description: "Undo brings it back." })
  },
  undo,
  share,
  export: exportWav,
  new: () => open(parseScore("tempo 100\ntrack Kick: kick\ntrack Snare: snare\ntrack Hat: hat\ntrack Piano: piano"))
}
const isAction = (id: string): id is keyof typeof actions => Object.hasOwn(actions, id)

/* —— Wiring —— */

function wireTransport() {
  onChange<boolean>($("#play"), "pressedchange", ({ value }) => setPlaying(value))
  onChange<string>($("#genre"), "valuechange", ({ value }) => openGenre(value))
  onChange<number>($("#tempo"), "valuechange", ({ value }) => mix(() => setTempo(song, current, value)))
  onChange<number>($("#swing"), "valuechange", ({ value }) => mix(() => (song.swing = value)))
  onChange<string>($("#meter"), "valuechange", ({ value }) => {
    if (!isMeter(value) || value === meterOf(song, current)) return
    setMeter(song, current, value)
    edited()
  })
  onChange<boolean>($("#own"), "pressedchange", ({ value }) => {
    setOwn(song, current, value)
    edited()
  })
  onChange<string>($("#section"), "valuechange", ({ value }) => showBar(Number(value), 0))
  onChange<string>($("#bar"), "valuechange", ({ value }) => showBar(current, Number(value)))
  onChange<number>($("#bars"), "valuechange", ({ value }) => {
    setBars(song, current, value)
    edited()
  })
  onChange<string>($("#name"), "valuechange", ({ value }) =>
    attempt("#name-field", () => {
      const name = value.trim()
      if (!isSectionName(name)) throw new ScoreError("Start with a letter, then letters, digits or -, up to 16")
      if (song.sections.some((other) => other !== section() && other.name.toLowerCase() === name.toLowerCase()))
        throw new ScoreError(`Another section is named ${name}`)
      section().name = name
      showSections()
      setValue("#section", String(current))
      setValue("#order", formatOrder(song.order, song.sections))
      save()
    })
  )
  $("#name").addEventListener("focusout", () => setTimeout(() => showBar(current)))
  onChange<boolean>($("#loop"), "pressedchange", ({ value }) => {
    engine.loop = value
    $("#where").textContent = ""
  })
  onChange<string>($("#order"), "valuechange", ({ value }) =>
    attempt("#order-field", () => {
      song.order = parseOrder(value, song.sections)
      save()
    })
  )
  onChange<string>($("#kit"), "valuechange", ({ value }) => {
    if (!isKit(value) || value === song.kit) return
    mix(() => (song.kit = value))
    setValue("#kit", value)
    toast(`${value[0]!.toUpperCase()}${value.slice(1)} kit`)
  })
  for (const menu of ["#section-menu", "#song-menu"])
    onChange<string>($(menu), "action", ({ value }) => {
      if (isAction(value)) void actions[value]()
    })
}

function wireNotes() {
  onChange<string[]>(grid, "valuechange", ({ value, reason }) => {
    for (const { row, steps, isNew } of changedRows(grid.value, value)) {
      const len = isPitched(song.tracks[row]!.instrument) ? brush.len : 1
      writeBar(row, setSteps(notesAt(row), steps, homeOf(row), { ...brush, len }))
      audition(row, notesAt(row).find(isNew), reason)
    }
    edited()
  })
  onChange<string[]>(roll, "valuechange", ({ value, reason }) => {
    const keys = octaveKeys(octave)
    for (const { row, steps, isNew } of changedRows(roll.value, value)) {
      const key = keys[row]!
      writeBar(selected, setKey(notesAt(selected), key, steps, brush))
      const added = notesAt(selected).find((note) => note.keys.includes(key) && isNew(note))
      audition(selected, added && { ...added, keys: [key] }, reason)
    }
    edited()
  })
  onChange<string>($("#line"), "valuechange", ({ value }) =>
    attempt("#line-field", () => {
      const { steps } = barOf(song, current)
      writeBar(selected, parseNotes(value, steps, homeOf(selected)))
      edited()
    })
  )
  // Leaving the field settles it: what was typed becomes the notation the song keeps.
  $("#line").addEventListener("focusout", () => setTimeout(() => showBar(current)))

  onChange<string>($("#instrument"), "valuechange", ({ value }) => {
    if (!isInstrument(value)) return
    const track = song.tracks[selected]!
    const taken = song.tracks.filter((other) => other !== track).map((other) => other.name)
    // A track named after its instrument follows it. A name the person chose stays.
    const usual = INSTRUMENTS[track.instrument].name
    if (track.name.replace(/ \d+$/, "") === usual) track.name = newTrack(value, taken).name
    setInstrument(song, selected, value)
    const home = homeOf(selected)
    engine.refresh()
    showTracks()
    save()
    audition(selected, { at: 0, len: 4, keys: [home], dynamic: "normal", slide: false })
  })
  onChange<string>($("#octave"), "valuechange", ({ value }) => {
    octave = Number(value)
    setValue("#octave", value)
    showRoll()
    showBar(current)
  })
  onChange<string>($("#length"), "valuechange", ({ value }) => {
    brush.len = Number(value)
    setValue("#length", value)
  })
  onChange<Dynamic>($("#dynamic"), "valuechange", ({ value }) => (brush.dynamic = value))

  $("#add-track button").addEventListener("click", () => {
    if (song.tracks.length === MAX_TRACKS) return void toast(`A song has up to ${MAX_TRACKS} tracks`)
    const track = newTrack(
      "piano",
      song.tracks.map((other) => other.name)
    )
    addTrack(song, track)
    selected = song.tracks.length - 1
    engine.refresh()
    showTracks()
    save()
    toast(`${track.name} added`, { description: "Choose its instrument, then write its notes." })
  })
  $("#remove-track button").addEventListener("click", () => {
    if (song.tracks.length === 1) return void toast("A song needs at least one track")
    const { name } = song.tracks[selected]!
    removeTrack(song, selected)
    selected = Math.max(0, selected - 1)
    engine.refresh()
    showTracks()
    save()
    toast(`${name} removed`, { description: "Undo brings it back." })
  })
}

function wireSpaceAndScore() {
  onChange<number>($("#echo"), "valuechange", ({ value }) => mix(() => (song.echo = value)))
  onChange<number>($("#feedback"), "valuechange", ({ value }) => mix(() => (song.feedback = value)))
  onChange<number>($("#hall"), "valuechange", ({ value }) => mix(() => (song.hall = value)))
  onChange<string>($("#score"), "valuechange", ({ value }) =>
    attempt("#score-field", () => {
      if (value === formatScore(song)) return
      const next = parseScore(value)
      flush()
      show(next)
      save()
    })
  )
  $("#score").addEventListener("focusout", () =>
    setTimeout(() => {
      if (!document.querySelector<Field>("#score-field")!.invalid) showScore()
    })
  )
}

function openLink() {
  try {
    const linked = fromHash(location.hash)
    if (linked) open(linked)
    return linked !== null
  } catch (error) {
    if (!(error instanceof ScoreError)) throw error
    toast("This link's score can't be read", { description: error.message })
    return false
  }
}

async function boot() {
  await Promise.all(
    [
      "ui-step-grid",
      "ui-toggle",
      "ui-slider",
      "ui-segmented-control",
      "ui-menu",
      "ui-select",
      "ui-input",
      "ui-textarea",
      "ui-field",
      "ui-button"
    ].map((tag) => customElements.whenDefined(tag))
  )
  if (!openLink()) open(song)
  wireTransport()
  wireNotes()
  wireSpaceAndScore()
  addEventListener("pagehide", flush)
  // Someone pasted another song's link over this one.
  addEventListener("hashchange", openLink)

  registerShortcut("p", () => setPlaying(!$<{ pressed: boolean }>("#play").pressed), { description: "Play or stop" })
  registerShortcut("r", randomize, { description: "Randomize the bar" })
  registerShortcut("u", undo, { description: "Undo" })
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8])
    registerShortcut(String(n), () => song.sections[n - 1] && showBar(n - 1, 0), {
      description: `Section ${n}`
    })

  requestAnimationFrame(frame)

  // Offered once the grid knows its tracks, so an agent's first step can name them.
  const agent = createAgent({ allow: (step) => (step.confirm ? window.confirm(step.confirm) : true) })
  registerTools(agent, { allow: () => true })
  const composer = {
    state: () => ({ song, open: current, playing: engine.playing }),
    write: writeScore,
    edit: editScore
  }
  registerMusicTools(composer)
  Object.assign(window, { pulse: { agent, engine, setPlaying, composer } })
}

/* —— Playhead, scope and level, drawn from the audio clock —— */

const calm = matchMedia("(prefers-reduced-motion: reduce)")
let lastDraw = 0

function frame(now: number) {
  requestAnimationFrame(frame)
  advance()
  if (now - lastDraw < (calm.matches ? 160 : 30)) return
  lastDraw = now
  drawScope(engine.analyser, (level) => setValue("#level", level))
}

/* —— Agents: the same components, by name, through ui-sdk's bridge —— */

const loadedOut = $("#loaded")
onEntriesLoaded((entries) => (loadedOut.textContent = `Entries loaded: ${entries.join(", ")}`))
loadedOut.textContent = `Entries loaded: ${getLoadedEntries().join(", ")}`

void boot()
