import { story } from "executable-stories-playwright"
import { expect, test } from "./fixtures"

story.feature({
  title: "Pulse: a music composer from stock components, one composed component and a brand made of tokens",
  narrative:
    "examples/pulse uses ui-sdk's menubar, toolbar, toggle, slider, select, field, segmented control, tabs, meter and toast as they ship, themed by theme.css. " +
    "The step grid is ui-step-grid, a component this package composes from ui-sdk core (createGridFocus + definePrimitive). " +
    "Pulse's look is only --ds-* overrides. Every sound is synthesized with Web Audio.",
  tags: ["examples", "compose", "brand", "agents"]
})

test("it plays: the playhead sweeps the composed grid and the meter reads the output", async ({
  pulsePage
}, testInfo) => {
  story.init(testInfo)
  story.given("Pulse with pattern A")
  await pulsePage.goto()
  await expect(pulsePage.grid.cell("Kick", 1)).toHaveAttribute("aria-selected", "true")
  story.when("Play is pressed")
  await pulsePage.play()
  story.then("the playhead moves across steps on the audio clock")
  await expect(pulsePage.grid.playhead).toBeAttached()
  const first = await pulsePage.grid.playhead.getAttribute("col")
  await expect.poll(() => pulsePage.grid.playhead.getAttribute("col")).not.toBe(first)
  story.and("the output meter shows signal")
  await expect.poll(async () => Number(await pulsePage.outputLevel.getAttribute("aria-valuenow"))).toBeGreaterThan(0)
  await story.screenshot({ page: pulsePage.page, alt: "Pulse playing pattern A" })
})

test("the step grid is one tab stop: arrows move, Space toggles, and the URL keeps the beat", async ({
  pulsePage,
  page
}, testInfo) => {
  story.init(testInfo)
  story.given("pattern D, where Kick step 2 is off")
  await pulsePage.goto()
  await pulsePage.choosePattern("D")
  await expect(pulsePage.grid.cell("Kick", 2)).toHaveAttribute("aria-selected", "false")
  story.when("Kick step 1 is focused, then Right arrow and Space")
  await pulsePage.grid.focusCell("Kick", 1)
  await page.keyboard.press("ArrowRight")
  await expect(pulsePage.grid.cell("Kick", 2)).toBeFocused()
  await page.keyboard.press("Space")
  story.then("step 2 turns on, as a selected grid cell")
  await expect(pulsePage.grid.cell("Kick", 2)).toHaveAttribute("aria-selected", "true")
  story.and("Down arrow moves to the Snare row in the same column")
  await page.keyboard.press("ArrowDown")
  await expect(pulsePage.grid.cell("Snare", 2)).toBeFocused()
  story.and("the share link now holds it, written as you'd read it")
  await expect.poll(() => pulsePage.linkedTrack("D", "Kick")).toBe("xx......x.......")
  story.when("the page is reloaded from its URL")
  await pulsePage.reload()
  await pulsePage.choosePattern("D")
  story.then("the beat is still there: the link is the beat")
  await expect(pulsePage.grid.cell("Kick", 2)).toHaveAttribute("aria-selected", "true")
})

test("a genre brings its own instruments and meter, and one Undo returns your song", async ({
  pulsePage
}, testInfo) => {
  story.init(testInfo)
  story.given("Pulse with one step of its own added to pattern A")
  await pulsePage.goto()
  await pulsePage.grid.toggle("Kick", 2)
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(5)
  story.when("Opera aria is chosen")
  await pulsePage.pick("Genre", "Opera aria")
  story.then("the page is a 12/8 score for singers and orchestra")
  await expect(pulsePage.picker("Meter")).toHaveText(/12\/8/)
  await expect(pulsePage.tempoReadout).toHaveText("63")
  await expect(pulsePage.grid.cell("Soprano", 24)).toBeVisible()
  story.and("it plays, and counts through the song's bars")
  await pulsePage.play()
  await expect(pulsePage.position).toHaveText("Bar 1 of 6")
  await expect.poll(async () => Number(await pulsePage.outputLevel.getAttribute("aria-valuenow"))).toBeGreaterThan(0)
  await story.screenshot({ page: pulsePage.page, alt: "Pulse playing the opera aria" })
  await pulsePage.play()
  story.when("the person presses Undo")
  await pulsePage.undo()
  story.then("their own song is back, and no genre claims it")
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(5)
  await expect(pulsePage.tempoReadout).toHaveText("112")
  await expect(pulsePage.picker("Genre")).toHaveText(/Your own/)
})

test("a person writes a melody: instrument, pitch, length and chords", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  story.given("the Pluck track of an empty pattern")
  await pulsePage.goto()
  await pulsePage.choosePattern("H")
  await pulsePage.pick("Track", "Pluck")
  story.when("it becomes a Cello and a quarter-note G3 is written in the note editor")
  await pulsePage.pick("Instrument", "Cello")
  await pulsePage.pick("Note length", "Quarter")
  await pulsePage.noteEditor.toggle("G3", 5)
  story.then("the bar reads as text: a rest, then the note")
  await expect(pulsePage.barAsText).toHaveValue(".:4 G3:4")
  await expect(pulsePage.grid.cell("Cello", 5)).toHaveAttribute("aria-selected", "true")
  story.when("a second pitch joins it")
  await pulsePage.noteEditor.toggle("B3", 5)
  story.then("it is a chord")
  await expect(pulsePage.barAsText).toHaveValue(".:4 G3+B3:4")
  story.when("the bar is typed instead, with a chord name, an accent and a slide")
  await pulsePage.barAsText.fill("@Dm7:8 E3!:4 ~G3:4")
  await pulsePage.barAsText.blur()
  story.then("both grids follow")
  await expect(pulsePage.barAsText).toHaveValue("F3+A3+C4+D4:8 E3!:4 ~G3:4")
  await expect(pulsePage.noteEditor.cell("A3", 1)).toHaveAttribute("aria-selected", "true")
  await expect(pulsePage.noteEditor.cell("G3", 13)).toHaveAttribute("aria-selected", "true")
  await story.screenshot({ page: pulsePage.page, alt: "A cello line in the note editor" })
})

test("a mistake in the text says what's wrong and changes nothing", async ({ pulsePage, page }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.when("a bar is typed with a note that doesn't exist")
  await pulsePage.barAsText.fill("H4:4")
  story.then("the field explains, and the bar is as it was")
  await expect(page.getByText(/"H4" is not a note\. Write C4/)).toBeVisible()
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(4)
  story.when("the whole score is edited with an unknown instrument")
  await pulsePage.score.fill("tempo 90\ntrack Lead: kazoo")
  story.then("the line is named")
  await expect(page.getByText(/Line 2: No instrument "kazoo"/)).toBeVisible()
  await expect(pulsePage.tempoReadout).toHaveText("112")
})

test("song order, tracks and the mix are part of the link", async ({ pulsePage, page }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.when("the bars are ordered AABD, a track is added, Snare is muted and the kit is Crisp")
  await pulsePage.songOrder.fill("aabd")
  await page.getByRole("button", { name: "Add track" }).click()
  await page.getByRole("button", { name: "Mute Snare" }).click()
  await pulsePage.chooseKit("Crisp")
  await expect.poll(() => pulsePage.linkedScore()).toMatch(/song AABD[^]*track Snare: snare mute[^]*track Piano: piano/)
  story.and("the page is reloaded")
  await pulsePage.reload()
  story.then("all of it is still there")
  await expect(pulsePage.songOrder).toHaveValue("AABD")
  await expect(pulsePage.grid.cell("Piano", 1)).toBeVisible()
  await expect(page.getByRole("button", { name: "Mute Snare" })).toHaveAttribute("aria-pressed", "true")
  await expect(pulsePage.kitChoice("Crisp")).toHaveAttribute("aria-checked", "true")
})

test("Stop is silence, even in the middle of long notes", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  story.given("an ambient piece of bar-long notes, playing")
  await pulsePage.goto()
  await pulsePage.pick("Genre", "Ambient")
  // Without the hall and echo, whose tails are meant to outlast Stop.
  await pulsePage.score.fill("hall 0.3\ntrack Pad: strings reverb=0\n[A]\nPad: @Dmaj9:64")
  await pulsePage.play()
  const level = async () => Number(await pulsePage.outputLevel.getAttribute("aria-valuenow"))
  await expect.poll(level).toBeGreaterThan(0)
  story.when("Stop is pressed")
  await pulsePage.play()
  story.then("the output falls to nothing at once, and no late note follows")
  await expect.poll(level, { timeout: 1500 }).toBe(0)
  expect((await pulsePage.outputOver(500)).highest).toBe(0)
})

test("a song exports as a WAV file", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.when("Export WAV is chosen")
  const download = await pulsePage.exportWav()
  story.then("a stereo WAV of the bar downloads")
  expect(download.suggestedFilename()).toBe("pulse.wav")
  const chunks: Uint8Array[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const wav = Buffer.concat(chunks)
  expect(wav.toString("ascii", 0, 4)).toBe("RIFF")
  expect(wav.readUInt16LE(22)).toBe(2)
  let peak = 0
  for (let at = 44; at + 1 < wav.length; at += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(at)))
  story.and("it has music in it, and never clips")
  expect(peak).toBeGreaterThan(3000)
  expect(peak).toBeLessThan(32767)
})

test("undo while playing keeps the music where it is", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.given("a song playing its second bar")
  await pulsePage.score.fill("tempo 240\nsong ABBBBBBB\ntrack Kick: kick\n[A]\nKick: x...\n[B]\nKick: x...x...")
  await pulsePage.playButton.focus()
  await pulsePage.play()
  await expect(pulsePage.position).toHaveText("Bar 2 of 8")
  story.when("the last edit is undone")
  await pulsePage.grid.toggle("Kick", 3)
  await pulsePage.page.keyboard.press("u")
  story.then("the next bar follows")
  await expect(pulsePage.position).toHaveText("Bar 3 of 8")
  await expect(pulsePage.playButton).toHaveAttribute("aria-pressed", "true")
  story.when("undo goes back to the first song, which has no order")
  await pulsePage.page.keyboard.press("u")
  story.then("the bar count goes")
  await expect(pulsePage.position).toHaveCount(0)
})

test("a held chord rings on through an undo and a removed track", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.given("one chord held for a six-second bar, and a second track")
  await pulsePage.score.fill("tempo 40\nhall 0.3\ntrack Kick: kick\ntrack Pad: strings reverb=0\n[A]\nPad: @Dmaj9:16")
  await pulsePage.play()
  await expect.poll(async () => (await pulsePage.outputOver(100)).lowest).toBeGreaterThan(5)
  story.when("the last edit is undone, then the other track is removed")
  await pulsePage.grid.toggle("Kick", 3)
  await pulsePage.page.keyboard.press("u")
  await pulsePage.page.getByRole("button", { name: "Remove track" }).click()
  story.then("the chord never stops")
  expect((await pulsePage.outputOver(1000)).lowest).toBeGreaterThan(5)
})

test("a new song opens on its first pattern", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.given("the page on pattern D")
  await pulsePage.choosePattern("D")
  story.when("a genre that writes D and begins on A is chosen")
  await pulsePage.pick("Genre", "Bossa nova")
  story.then("pattern A is open")
  await expect(pulsePage.patternChoice("A")).toBeChecked()
})

test("a named track keeps its name when its instrument changes", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.given("a track the person called Lead")
  await pulsePage.score.fill("track Lead: piano\n[A]\nLead: C4:4")
  story.when("its instrument changes to Cello")
  await pulsePage.pick("Instrument", "Cello")
  story.then("it is still Lead, on a cello")
  await expect.poll(() => pulsePage.linkedScore()).toContain("track Lead: cello")
})

test("putting the score back before it saves puts the music back", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  const original = await pulsePage.score.inputValue()
  story.when("the score is changed and changed back straight away")
  await pulsePage.score.fill(original.replace("tempo 112", "tempo 200"))
  await pulsePage.score.fill(original)
  story.then("the page plays the original tempo")
  await expect(pulsePage.tempoReadout).toHaveText("112")
  await expect.poll(() => pulsePage.linkedScore()).toContain("tempo 112")
})

test("an export keeps the last note to its end", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.given("a four-second bar whose chord is held for twelve seconds")
  await pulsePage.score.fill("tempo 60\nhall 0.3\ntrack Pad: strings reverb=0\n[A]\nPad: @C:48")
  const download = await pulsePage.exportWav()
  const chunks: Uint8Array[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const seconds = (Buffer.concat(chunks).length - 44) / (44100 * 4)
  story.then("the file holds all twelve, and not much silence after")
  expect(seconds).toBeGreaterThan(12)
  expect(seconds).toBeLessThan(13.5)
})

test("a share link from Pulse's first version still opens", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  story.given("an old link, with six fixed tracks per pattern")
  const pattern = "0103" + "0000".repeat(4) + "0009"
  await pulsePage.goto(`#t=100&s=0&k=dust&p=${[pattern, pattern, pattern, pattern].join(".")}`)
  story.then("its beat loads, and Pluck keeps its tune")
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(3)
  await expect(pulsePage.grid.hits("Pluck")).toHaveCount(2)
  await expect(pulsePage.tempoReadout).toHaveText("100")
  await expect.poll(() => pulsePage.linkedTrack("A", "Pluck")).toBe("G3 .:2 A#3")
})

test("an agent programs a beat by name, through the same components", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  story.given("ui-sdk's agent bridge on the page (createAgent)")
  await pulsePage.goto()
  const snapshot = await pulsePage.agent.snapshot()
  story.then("every control has a name an agent can use")
  expect(snapshot.filter((entry) => !entry.label)).toEqual([])
  story.table({
    label: "What the agent sees",
    columns: ["Component", "Label"],
    rows: snapshot.map((e) => [e.component, e.label ?? ""])
  })
  story.when('it sets the Kick track to "x.x.x.x.x.x.x.x." and the tempo to 128')
  const result = await pulsePage.agent.act([
    { ref: "Steps", action: "setTrack", args: ["Kick", "x.x.x.x.x.x.x.x."] },
    { ref: "Tempo", action: "setValue", args: [128] }
  ])
  expect(result.ok, result.error?.message).toBe(true)
  story.then("the grid, the tempo readout and the share link all follow")
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(8)
  await expect(pulsePage.tempoReadout).toHaveText("128")
  await expect.poll(() => pulsePage.shareHash()).toContain("tempo+128")
  await story.screenshot({ page: pulsePage.page, alt: "Kick programmed by the agent" })
})

test("the brand is tokens only, and the loader fetched just this page's entries", async ({ pulsePage }, testInfo) => {
  story.init(testInfo)
  story.given("Pulse overrides --ds-* tokens and nothing else")
  await pulsePage.goto()
  story.then("the composed grid and the stock toggle both paint with the brand accent")
  await expect.poll(async () => (await pulsePage.paintedAccent()).onCell).toBe("rgb(255, 106, 43)")
  const painted = await pulsePage.paintedAccent()
  story.kv({
    label: "--ds-accent, an on cell, the Play border",
    value: [painted.token, painted.onCell, painted.playBorder]
  })
  expect(painted.playBorder).toBe("rgb(255, 106, 43)")
  story.and("the page loaded the entries its tags use, and none it doesn't")
  await expect(pulsePage.loadedEntries).toContainText("step-grid")
  for (const used of ["slider", "segmented-control", "menubar", "meter"])
    await expect(pulsePage.loadedEntries).toContainText(used)
  story.kv({ label: "Loaded", value: (await pulsePage.loadedEntries.textContent()) ?? "" })
  for (const unused of ["dialog", "color-picker", "accordion"])
    await expect(pulsePage.loadedEntries).not.toContainText(unused)
})
