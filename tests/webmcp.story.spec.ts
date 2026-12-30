import { story } from "executable-stories-playwright"
import { expect, test } from "./fixtures"

story.feature({
  title: "WebMCP: a browser's own agent drives the examples through ui-sdk's tools",
  narrative:
    "Both examples call registerTools(agent), which registers snapshot, query and act on document.modelContext. " +
    "Bundled Chromium has no WebMCP, so this lane installs a double that behaves like Chrome's (JSON-string schemas and input). " +
    "Each test checks what the user sees after a tool call, not only the tool's answer.",
  tags: ["agents", "webmcp"]
})

test.use({ webmcp: true })

test("Pulse offers ui-sdk's three tools and four for music, with parseable schemas", async ({
  pulsePage,
  webMcp
}, testInfo) => {
  story.init(testInfo)
  story.given("Pulse in a browser with document.modelContext")
  await pulsePage.goto()
  await pulsePage.agent.ready()
  story.then("snapshot, query and act are registered, and tools to read, write and learn the score")
  const tools = await webMcp.tools()
  expect(tools.map((tool) => tool.name)).toEqual([
    "act",
    "edit_score",
    "list_sounds",
    "query",
    "read_score",
    "snapshot",
    "write_score"
  ])
  story.and("act's input schema asks for steps")
  const act: { required?: string[] } = JSON.parse(tools.find((tool) => tool.name === "act")!.inputSchema)
  expect(act.required).toContain("steps")
  story.table({
    label: "Tools",
    columns: ["Name", "Description"],
    rows: tools.map((tool) => [tool.name, tool.description.slice(0, 90)])
  })
})

test("a browser agent programs Pulse's grid through act", async ({ pulsePage, webMcp }, testInfo) => {
  story.init(testInfo)
  story.given("Pulse, section A")
  await pulsePage.goto()
  await pulsePage.agent.ready()
  story.when('the browser agent calls act to set Hat to "xxxxxxxxxxxxxxxx"')
  const result = await webMcp.act([{ ref: "Steps", action: "setTrack", args: ["Hat", "xxxxxxxxxxxxxxxx"] }])
  expect(result.ok).toBe(true)
  story.then("all sixteen Hat cells are on, as the user sees them")
  await expect(pulsePage.grid.hits("Hat")).toHaveCount(16)
})

test("a browser agent reads Pulse's beat from the snapshot and writes a new one in a single act call", async ({
  pulsePage,
  webMcp
}, testInfo) => {
  story.init(testInfo)
  story.given("Pulse, section A, as a browser agent first reads it")
  await pulsePage.goto()
  await pulsePage.agent.ready()
  const grid = (await webMcp.snapshot()).find((entry) => entry.component === "step-grid")!
  story.then("the snapshot names every track and shows its steps in the format setTrack takes")
  expect(grid.actions).toContain("setTrack")
  expect(grid.items?.map((item) => item.label)).toContain("Kick: x...x...x...x...")
  story.table({
    label: "The grid as the agent reads it",
    columns: ["Track", "Steps"],
    rows: grid.items!.map((item) => item.label.split(": "))
  })

  story.when("the agent sends one act call: tempo 86, a half-time beat, then Play")
  const result = await webMcp.act([
    { ref: "Tempo", action: "setValue", args: [86] },
    { ref: "Steps", action: "setTrack", args: ["Kick", "x.........x....."] },
    { ref: "Steps", action: "setTrack", args: ["Snare", "........x......."] },
    { ref: "Steps", action: "setTrack", args: ["Hat", "x.x.x.x.x.x.x.x."] },
    { ref: "Play", action: "setPressed", args: [true] }
  ])
  expect(result.ok).toBe(true)
  story.then("the user sees and hears it: the grid, the tempo and Play all changed")
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(2)
  await expect(pulsePage.grid.hits("Hat")).toHaveCount(8)
  await expect(pulsePage.tempoReadout).toHaveText("86")
  await expect(pulsePage.playButton).toHaveAttribute("aria-pressed", "true")
  await expect(pulsePage.grid.playhead).toBeAttached()
  story.and("reading the snapshot again returns the beat the agent wrote")
  const after = (await webMcp.snapshot()).find((entry) => entry.component === "step-grid")!
  expect(after.items?.map((item) => item.label)).toContain("Snare: ........x.......")
  await story.screenshot({ page: pulsePage.page, alt: "A half-time beat written by a browser agent in one call" })
})

test("a browser agent composes from nothing, in a meter and band of its choosing", async ({
  pulsePage,
  webMcp
}, testInfo) => {
  story.init(testInfo)
  story.given("an agent that has read what Pulse can play")
  await pulsePage.goto()
  await pulsePage.agent.ready()
  const sounds = await webMcp.listSounds()
  const instruments = Object.values(sounds.instruments).flat()
  for (const needed of ["soprano", "clave", "fuzz", "tenor-sax", "timpani", "sitar", "muted-guitar", "church-organ"])
    expect(instruments).toContain(needed)
  story.kv({ label: "Instruments", value: String(instruments.length) })
  story.kv({ label: "Genres", value: sounds.genres.join(", ") })

  story.when("it writes a slow 6/8 lullaby for harp, flute and choir")
  const score = `tempo 84
meter 6/8
hall 3
song AAB
track Harp: harp reverb=30
track Flute: flute level=60 pan=20
track Choir: choir-oo level=50
[A]
Harp: G3 D4 G4 B4 G4 D4 G3 E4 G4 C5 G4 E4
Flute: B5:6 ~C6:4 A5:2
[B]
Harp: D3 A3 D4 F#4 D4 A3 G3+B3+D4+G4:6
Flute: A5?:6 G5:6
Choir: @D:6 @G:6`
  const written = await webMcp.writeScore(score, true)
  expect(written).toMatchObject({ ok: true, tracks: ["Harp", "Flute", "Choir"], bars: 3 })
  story.then("the person sees it in the grid and hears it")
  await expect(pulsePage.grid.cell("Flute", 7)).toHaveAttribute("aria-selected", "true")
  await expect(pulsePage.picker("Meter")).toHaveText(/6\/8/)
  await expect(pulsePage.position).toBeVisible()
  await story.screenshot({ page: pulsePage.page, alt: "A lullaby written by a browser agent" })

  story.when("it reads the song back, changes one line and writes it again")
  const { score: read, playing } = await webMcp.readScore()
  expect(playing).toBe(true)
  expect(await webMcp.writeScore(read.replace("tempo 84", "tempo 72"))).toMatchObject({ ok: true })
  await expect(pulsePage.tempoReadout).toHaveText("72")
  story.then("the person can undo both, and has their own song again")
  await pulsePage.undo()
  await expect(pulsePage.tempoReadout).toHaveText("84")
  await pulsePage.page.keyboard.press("Escape")
  await pulsePage.undo()
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(4)
})

test("a browser agent writes a full-length song, then changes only its chorus", async ({
  pulsePage,
  webMcp
}, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.given("an agent that writes the example song list_sounds gives it")
  const { example } = await webMcp.listSounds()
  const written = await webMcp.writeScore(example, true)
  story.then("it is over two minutes long, for ten instruments")
  expect(written).toMatchObject({ ok: true, bars: 64, warnings: [] })
  expect(written.seconds).toBeGreaterThan(120)
  expect(written.tracks).toHaveLength(10)
  await expect(pulsePage.position).toHaveText(/^Bar 1 of 64, Intro$/)
  story.when("the agent adds strings to the chorus while the song plays")
  const edited = await webMcp.editScore("track Strings: strings\n[Chorus]\nStrings: @A:16 | @B:16 | @G#m:16 | @C#m:16")
  expect(edited).toMatchObject({ ok: true, bars: 64 })
  story.then("the song plays on, and only the chorus changed")
  await expect(pulsePage.playButton).toHaveAttribute("aria-pressed", "true")
  await pulsePage.play()
  const { score } = await webMcp.readScore()
  expect(score.match(/^Strings: /gm)).toHaveLength(1)
  expect(score).toContain("[Verse2 8 bars]")
  await pulsePage.chooseSection("Chorus")
  await pulsePage.barChoice(2).click()
  await expect(pulsePage.grid.cell("Strings", 1)).toHaveAttribute("aria-selected", "true")
  await story.screenshot({ page: pulsePage.page, alt: "A full-length song written by a browser agent" })
})

test("a score can change tempo and meter, and a new song starts from its first bar", async ({
  pulsePage,
  webMcp
}, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  await pulsePage.agent.ready()
  story.given("a song already playing")
  await pulsePage.play()
  await expect(pulsePage.grid.playhead).toBeAttached()
  story.when("an agent writes a recitative that becomes a 7/8 aria, with triplets and a quarter tone")
  const written = await webMcp.writeScore(
    `tempo 240
song AB
track Voice: tenor
[A]
Voice: C4:4/3 D4:4/3 E4:4/3 G4:12
[B 7/8 60]
Voice: E4v:14`,
    true
  )
  expect(written).toMatchObject({ ok: true, bars: 2, seconds: 5 })
  story.then("it plays from bar 1, then the page turns to seven eighths at its own tempo")
  await expect(pulsePage.position).toHaveText("Bar 1 of 2")
  await expect(pulsePage.position).toHaveText("Bar 2 of 2")
  await expect(pulsePage.tempoReadout).toHaveText("60")
  await expect(pulsePage.picker("Meter")).toHaveText(/7\/8/)
  await expect(pulsePage.grid.cell("Voice", 14)).toBeVisible()
  await expect(pulsePage.grid.cell("Voice", 15)).toHaveCount(0)
})

test("a score without a song order opens on the section it wrote", async ({ pulsePage, webMcp }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  story.when("an agent writes only section C")
  await webMcp.writeScore("track Kick: kick\n[C]\nKick: x...x...x...x...", false)
  story.then("the grid shows its notes")
  await expect(pulsePage.grid.cell("Kick", 5)).toHaveAttribute("aria-selected", "true")
})

test("a score with a mistake comes back with the line and the fix", async ({ pulsePage, webMcp }, testInfo) => {
  story.init(testInfo)
  await pulsePage.goto()
  await pulsePage.agent.ready()
  story.when("an agent writes a chord that doesn't exist")
  const result = await webMcp.writeScore("track Keys: piano\n[A]\nKeys: @Cwat:4")
  story.then("nothing changes, and the answer says where and what would work")
  expect(result.ok).toBe(false)
  expect(result.error).toMatch(/^Line 3: "@Cwat" is not a chord\. Endings: /)
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(4)
  story.and("a typo in the grid's own setTrack is an error too, not a silent bar")
  const typo = await webMcp.act([{ ref: "Steps", action: "setTrack", args: ["Kick", "C4 E4"] }])
  expect(typo.ok).toBe(false)
  await expect(pulsePage.grid.hits("Kick")).toHaveCount(4)
})

test("when the browser holds the sound back, Pulse says so instead of showing a silent Play", async ({
  pulsePage,
  webMcp,
  page
}, testInfo) => {
  story.init(testInfo)
  story.given("a browser that starts audio only after the person's first press, as Chrome does on a page not yet used")
  // Automated Chrome lets audio start anyway, so this stands in for the rule: resume() waits for a real pointer press.
  await page.addInitScript(() => {
    let used = false
    addEventListener("pointerdown", (event) => (used ||= event.isTrusted), true)
    const resume = AudioContext.prototype.resume
    AudioContext.prototype.resume = function () {
      return used ? resume.call(this) : new Promise<void>(() => {})
    }
  })
  await pulsePage.goto()
  await pulsePage.agent.ready()
  story.when("a browser agent presses Play before the person has touched the page")
  expect((await webMcp.act([{ ref: "Play", action: "setPressed", args: [true] }])).ok).toBe(true)
  story.then("Play goes back to off and a toast asks the person to press it")
  await expect(page.getByRole("listitem", { name: "Press Play to hear it" })).toBeVisible()
  await expect(pulsePage.playButton).toHaveAttribute("aria-pressed", "false")
  story.when("the person presses Play")
  await pulsePage.play()
  story.then("it plays")
  await expect(pulsePage.grid.playhead).toBeAttached()
})

test("a browser agent re-brands the studio through act", async ({ studioPage, webMcp }, testInfo) => {
  story.init(testInfo)
  story.given("Brand Studio in light teal")
  await studioPage.goto()
  await studioPage.agent.ready()
  story.when("the browser agent calls act to set Mode to dark")
  const result = await webMcp.act([{ ref: "Mode", action: "setValue", args: ["dark"] }])
  expect(result.ok).toBe(true)
  story.then("the preview turns dark")
  await expect.poll(() => studioPage.previewDarkness()).toBeLessThan(120)
})
