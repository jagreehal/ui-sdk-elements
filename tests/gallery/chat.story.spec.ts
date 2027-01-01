import type { Locator, Page } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { allowClipboard, readClipboard } from "../components/Clipboard"
import { boxOf } from "../components/Pointer"
import { expect, test } from "../fixtures"

story.feature({
  title: "The gallery: chats and agents",
  narrative: "Each chat component does what its page says, by pointer and by keyboard.",
  tags: ["gallery", "ai", "chat"]
})

const blockClipboard = (page: Page) =>
  page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("blocked"))
  })

test("agent opens its tools one at a time, or all at once", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("an agent with two folded tools")
  await galleryPage.goto("agent")
  const { demo } = galleryPage
  const berth = demo.getByRole("button", { name: "Find a free berth" })
  const tides = demo.getByRole("button", { name: "Read the tide table" })
  story.when("each is opened by hand")
  await berth.click()
  await expect(demo.getByRole("region", { name: "Input of find_berth" })).toContainText("In metres")
  await expect(demo.getByRole("button", { name: "Expand all" })).toBeVisible()
  await tides.press("Enter")
  story.then("the button offers to fold them all, and to open them again")
  await demo.getByRole("button", { name: "Collapse all" }).click()
  await expect(berth).toHaveAttribute("aria-expanded", "false")
  await expect(tides).toHaveAttribute("aria-expanded", "false")
  await demo.getByRole("button", { name: "Expand all" }).click()
  await expect(berth).toHaveAttribute("aria-expanded", "true")
  await expect(tides).toHaveAttribute("aria-expanded", "true")
})

test("artifact copies, rewrites, downloads and closes", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a file an agent wrote")
  const { page, demo } = galleryPage
  await allowClipboard(page)
  await galleryPage.goto("artifact")
  const action = (name: string) => demo.getByRole("button", { name, exact: true })
  const code = demo.getByRole("region", { name: "Code of crossing.py" })
  story.when("it's copied, written again and downloaded")
  await action("Copy").click()
  await expect(demo.getByRole("status")).toHaveText("Copied")
  expect(await readClipboard(page)).toContain("SAFETY = 0.5")
  await action("Write it again").click()
  await expect(demo.getByRole("status")).toHaveText("Writing")
  await expect(action("Copy")).toBeDisabled()
  await expect(demo.getByRole("status")).toHaveText("Written by the tide agent")
  await expect(code).toContainText("m can cross at {hours}")
  const download = page.waitForEvent("download")
  await action("Download").click()
  expect((await download).suggestedFilename()).toBe("crossing.py")
  story.then("closing and opening it move focus along")
  await action("Close").click()
  await expect(action("Open crossing.py")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(demo.locator("[data-slot=artifact]")).toBeFocused()
})

test("artifact says when the clipboard is blocked", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a browser that refuses the clipboard")
  await blockClipboard(galleryPage.page)
  await galleryPage.goto("artifact")
  story.when("the file is copied")
  await galleryPage.demo.getByRole("button", { name: "Copy", exact: true }).click()
  story.then("it says so")
  await expect(galleryPage.demo.getByRole("status")).toHaveText("The browser blocked the clipboard")
})

test("attachment previews, retries and removes files", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three pictures, and three files in different states")
  await galleryPage.goto("attachment")
  const { page, demo } = galleryPage
  const files = demo.getByRole("group", { name: "Attachments" })
  await expect(demo.getByText("2.1 MB")).toBeVisible()
  story.when("each picture is opened and closed")

  for (const name of ["dunes.jpg", "harbor.jpg", "forest.jpg"]) {
    await demo.getByRole("button", { name: `Preview ${name}` }).click()
    await expect(page.getByRole("dialog", { name })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(demo.getByRole("button", { name: `Preview ${name}` })).toBeFocused()
  }

  story.then("a failed upload can be tried again")
  await demo.getByRole("button", { name: "Retry tide-table.csv" }).click()
  await expect(files).toBeFocused()
  await expect(demo.getByRole("button", { name: "Retry tide-table.csv" })).toHaveCount(0)
  await expect(demo.getByText("18 KB")).toBeVisible()
  story.then("each file can be removed, without opening it, and focus stays in the list")

  for (const name of ["dunes.jpg", "harbor.jpg", "forest.jpg", "route-map.pdf", "tide-table.csv", "packing-list.md"]) {
    await demo.getByRole("button", { name: `Remove ${name}` }).click()
    await expect(demo.getByText(`Removed ${name}.`)).toBeVisible()
    await expect(files).toBeFocused()
  }

  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test("bubble counts a reaction", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a message you cheered")
  await galleryPage.goto("bubble")
  const cheer = galleryPage.demo.getByRole("button", { name: "Cheer" })
  await expect(cheer).toHaveAttribute("aria-pressed", "true")
  story.when("the cheer is taken back")
  await cheer.click()
  story.then("the count goes down, and up again")
  await expect(cheer).toHaveAccessibleName("Cheer, 2")
  await expect(cheer).toHaveAttribute("aria-pressed", "false")
  await cheer.press("Enter")
  await expect(cheer).toHaveAccessibleName("Cheer, 3")
})

test("chain-of-thought opens while it runs, folds after, and shows a failure", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("research that's done, and folded")
  await galleryPage.goto("chain-of-thought")
  const { demo } = galleryPage
  const line = demo.getByRole("button", { name: /^Research/ })
  await expect(line).toHaveAttribute("aria-expanded", "false")
  story.when("it runs again")
  await demo.getByRole("button", { name: "Replay", exact: true }).click()
  await expect(line).toHaveAttribute("aria-expanded", "true")
  await expect(demo.getByText("Reading the energy bill")).toBeVisible()
  await expect(demo.getByText("Looking up the May weather")).toBeVisible()
  story.then("it folds under a summary, and each step opens onto what it returned")
  await expect(line).toHaveAccessibleName("Researched in 3 steps")
  await expect(line).toHaveAttribute("aria-expanded", "false")
  await expect(demo.getByRole("status")).toContainText("May was cooler than usual")
  await line.click()
  await demo.getByRole("button", { name: "Read the energy bill" }).click()
  await expect(demo.getByRole("region", { name: "Energy bill" })).toContainText("341 kWh")
  story.then("a failed step shows on the folded line")
  await demo.getByRole("button", { name: "Replay with a failed step" }).click()
  await expect(line).toHaveAccessibleName(/1 failed/)
  await expect(line).toHaveAttribute("aria-expanded", "false")
  await expect(demo.getByRole("status")).toContainText("I couldn't check the weather")
  await line.click()
  await demo.getByRole("button", { name: "Failed to look up the May weather" }).click()
  await expect(demo.getByText("didn't answer within 10 seconds")).toBeVisible()
})

test("chain-of-thought stays as the reader left it", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("research that's running, and open")
  await galleryPage.goto("chain-of-thought")
  const { demo } = galleryPage
  const line = demo.getByRole("button", { name: /^Research/ })
  await demo.getByRole("button", { name: "Replay", exact: true }).click()
  await expect(line).toHaveAttribute("aria-expanded", "true")
  story.when("the reader folds and opens it")
  await line.click()
  await expect(line).toHaveAttribute("aria-expanded", "false")
  await line.click()
  story.then("it's still open at the end")
  await expect(line).toHaveAccessibleName("Researched in 3 steps")
  await expect(line).toHaveAttribute("aria-expanded", "true")
})

test("chat streams a reply, and sends by key", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("an empty chat")
  await galleryPage.goto("chat")
  const { page, demo } = galleryPage
  const field = demo.getByRole("textbox", { name: "Message" })
  const log = demo.getByRole("log")
  const thoughts = log.getByText("They want totals per customer")
  story.when("a starter is pressed")
  await demo.getByRole("button", { name: "Add up orders by customer" }).click()
  await expect(field).toBeFocused()
  await expect(log).toHaveAttribute("aria-busy", "true")
  story.then("the thinking shows, then folds as the answer starts")
  await expect(thoughts).toBeVisible()
  await field.fill("What about sorting?")
  await field.press("Enter")
  await expect(field).toHaveValue("What about sorting?")
  await expect(log.getByText("Thought", { exact: true })).toBeVisible()
  await expect(thoughts).toBeHidden()
  await expect(log).toHaveAttribute("aria-busy", "false", { timeout: 15_000 })
  story.then("the Markdown is drawn, and its image is only a link")
  await expect(log.getByRole("region", { name: "Code" })).toContainText("const totals = new Map()")
  await expect(log.getByRole("listitem")).toHaveCount(2)
  await expect(log.locator("strong")).toHaveText("once")
  await expect(log.getByRole("link", { name: "a chart of the totals" })).toHaveAttribute(
    "href",
    "https://charts.example.com/totals.png"
  )
  await expect(log.locator("img")).toHaveCount(0)
  await log.getByText("Thought", { exact: true }).click()
  await expect(thoughts).toBeVisible()
  story.then("Shift+Enter breaks a line, Enter sends, and a blank message goes nowhere")
  await field.fill("One")
  await field.press("Shift+Enter")
  await field.pressSequentially("Two")
  await expect(field).toHaveValue("One\nTwo")
  await field.press("Enter")
  await expect(field).toHaveValue("")
  await expect(log.getByText("You said")).toHaveCount(2)
  story.then("Stop ends the reply with a note, and a new thread clears it all")
  await demo.getByRole("button", { name: "Stop" }).click()
  await expect(log.getByText("You stopped this reply.")).toBeVisible()
  await field.fill("   ")
  await field.press("Enter")
  await demo.getByRole("button", { name: "Send" }).click()
  await expect(log.getByText("You said")).toHaveCount(2)
  await demo.getByRole("button", { name: "New thread" }).click()
  await expect(demo.getByText("What are you working on?")).toBeVisible()
  await expect(log).toBeHidden()
  await expect(field).toHaveValue("")
  await expect(page.getByText("You said")).toHaveCount(0)
})

test("chat draws unfinished and hostile Markdown safely", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("replies from a page's own data")
  await galleryPage.goto("chat")
  const { page, demo } = galleryPage
  const requests: Array<string> = []
  page.on("request", (request) => requests.push(request.url()))
  const log = demo.getByRole("log")

  const say = (text: string) =>
    demo.locator("ui-chat").evaluate((el: HTMLElement & { turns: unknown }, words) => {
      el.turns = [
        { id: "a", from: "user", text: "<b>Hi</b> **there**" },
        { id: "b", from: "agent", text: words }
      ]
    }, text)

  story.when("a reply holds HTML, a script link and images")
  await say(
    [
      "# Title",
      "<img src=x onerror=alert(1)> and [bad](javascript:alert(1)) and [good](/docs)",
      "![pixel](https://evil.example.com/p.png?q=secret) and [![badge](https://evil.example.com/b.png)](https://ok.example.com)",
      "3. third\n4. fourth",
      "> quoted *words*",
      "keep snake_case_names and 2 * 3 * 4"
    ].join("\n\n")
  )
  story.then("it reads as text and safe links, and nothing loads")
  await expect(log.getByText("<b>Hi</b> **there**")).toBeVisible()
  await expect(log.getByRole("heading", { name: "Title" })).toBeVisible()
  await expect(log.getByText("<img src=x onerror=alert(1)>")).toBeVisible()
  await expect(log.getByRole("link")).toHaveText(["good", "pixel", "badge"])
  await expect(log.getByRole("link", { name: "badge" })).toHaveAttribute("href", "https://ok.example.com")
  await expect(log.getByRole("list")).toHaveAttribute("start", "3")
  await expect(log.locator("em")).toHaveText(["words"])
  await expect(log.locator("img")).toHaveCount(0)
  expect(requests.filter((url) => url.includes("evil"))).toEqual([])
  story.then("a code block that hasn't closed yet is a code block already")
  await say("Try:\n\n```js\nconst a = `**x**`")
  await expect(log.getByRole("region", { name: "Code" })).toHaveText("const a = `**x**`")
  await say("Try:\n\n```js\nconst a = 1\n```\nDone, **almost")
  await expect(log.getByRole("region", { name: "Code" })).toHaveText("const a = 1")
  await expect(log.getByText("Done, **almost")).toBeVisible()
})

test("chat keeps a link's brackets, code in a list and a selection", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a reply still arriving, with its thinking open")
  await galleryPage.goto("chat")
  const { page, demo } = galleryPage
  const log = demo.getByRole("log")

  const say = (text: string) =>
    demo.locator("ui-chat").evaluate((el: HTMLElement & { turns: unknown }, words) => {
      el.turns = [
        { id: "a", from: "user", text: "Which map?" },
        { id: "b", from: "agent", reasoning: "Compare the two maps.", text: words }
      ]
    }, text)

  const selected = () => page.evaluate(() => getSelection()?.toString())
  await say("One")
  await log.getByText("Thought", { exact: true }).click()
  story.when("words are selected and the reply grows")

  for (const words of ["Which map?", "Compare the two maps."]) {
    await log.getByText(words).selectText()
    await say(`One two, after ${words}`)
    await expect(log.getByText(`One two, after ${words}`)).toBeVisible()
    expect(await selected()).toContain(words)
  }

  story.then("an address with brackets is whole, and bold italics leave no stars")
  await say('See [Map](https://example.com/Map_(mathematics) "The (math) one") and ***this*** one.')
  await expect(log.getByRole("link", { name: "Map" })).toHaveAttribute("href", "https://example.com/Map_(mathematics)")
  await expect(log.getByText("See Map and this one.")).toBeVisible()
  story.then("a code block under a step keeps its lines")
  await say("1. Run this:\n   ```sh\n   one\n   two\n   ```\n2. Then stop")
  await expect(log.getByRole("region", { name: "Code" })).toContainText(/one\n\s*two/, { useInnerText: true })
  await expect(log.getByRole("listitem")).toHaveText(["Run this:", "Then stop"])
  story.then("quotes without end don't break the chat")
  await say(">".repeat(20_000))
  await say("Still here")
  await expect(log.getByText("Still here")).toBeVisible()
})

test("checkpoint goes back to a turn and on again", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three turns, the last with nothing to undo")
  await galleryPage.goto("checkpoint")
  const { demo } = galleryPage
  const restore = demo.getByRole("button", { name: /^Restore to/ })
  const next = demo.getByRole("button", { name: "Continue" })
  await expect(restore).toHaveCount(2)
  await next.click()
  await expect(demo.getByText("That's the last turn. Restore one first.")).toBeVisible()
  story.when("the first is restored")
  await demo.getByRole("button", { name: "Restore to Outline written" }).click()
  story.then("the others go, and Continue brings them back")
  await expect(demo.getByText("2 turns dropped.")).toBeVisible()
  await expect(next).toBeFocused()
  await expect(restore).toHaveCount(0)
  await expect(demo.getByText("Cut the history section")).toBeHidden()
  await next.click()
  await expect(demo.getByText("Sent “Cut it to one page.”")).toBeVisible()
  await next.click()
  await demo.getByRole("button", { name: "Restore to Cut to a page" }).click()
  await expect(demo.getByText("1 turn dropped.")).toBeVisible()
})

test("commit folds its files and copies the whole hash", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a commit with four files")
  const { page, demo } = galleryPage
  await allowClipboard(page)
  await galleryPage.goto("commit")
  const files = demo.getByRole("button", { name: "Files changed" })
  await expect(demo.getByRole("listitem")).toHaveCount(4)
  story.when("they are folded, and the hash is copied")
  await files.click()
  await expect(demo.getByRole("listitem")).toHaveCount(0)
  await files.press("Enter")
  await expect(demo.getByRole("listitem")).toHaveCount(4)
  await demo.getByRole("button", { name: "Copy the commit's hash" }).click()
  story.then("all of it is on the clipboard")
  await expect(demo.getByText("Copied all 40 characters of the hash.")).toBeVisible()
  expect(await readClipboard(page)).toHaveLength(40)
})

test("commit says when the clipboard is blocked", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a browser that refuses the clipboard")
  await blockClipboard(galleryPage.page)
  await galleryPage.goto("commit")
  story.when("the hash is copied")
  await galleryPage.demo.getByRole("button", { name: "Copy the commit's hash" }).click()
  story.then("it says so")
  await expect(galleryPage.demo.getByText("The browser blocked the clipboard.")).toBeVisible()
})

test("confirmation runs nothing until it's approved", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a question about a risky command")
  await galleryPage.goto("confirmation")
  const { page, demo } = galleryPage
  const question = demo.getByRole("group", { name: "Run rm -rf exports/2024?" })
  const again = demo.getByRole("button", { name: "Ask again" })
  story.when("it's denied")
  await question.getByRole("button", { name: "Deny" }).click()
  await expect(question).toBeHidden()
  await expect(demo.getByRole("status")).toContainText("I left the folder alone.")
  await expect(again).toBeFocused()
  story.then("asked again, focus is on Deny, so a stray Enter approves nothing")
  await page.keyboard.press("Enter")
  await expect(question.getByRole("button", { name: "Deny" })).toBeFocused()
  await question.getByRole("button", { name: "Approve" }).click()
  await expect(demo.getByRole("status")).toContainText("Running rm -rf exports/2024")
  await expect(demo.getByRole("status")).toContainText("Deleted 48 files.")
})

test("context warns when it's nearly full, and refuses what won't fit", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a chat that uses 8% of its window")
  await galleryPage.goto("context")
  const { page, demo } = galleryPage
  const attach = demo.getByRole("button", { name: "Attach a file" })
  story.when("files fill it")
  await attach.click()
  await attach.click()
  await attach.click()
  const gauge = demo.getByRole("button", { name: "87% of context used, nearly full" })
  await expect(gauge).toBeVisible()
  await attach.click()
  await expect(demo.getByText("That file won't fit. Compact the chat first.")).toBeVisible()
  story.then("the button opens the counts, by pointer and by key")
  await gauge.hover()
  const counts = page.getByRole("dialog", { name: "Context window" })
  await expect(counts).toContainText("112,040 of 128,000")
  await expect(counts.getByRole("progressbar", { name: "Context used" })).toHaveAttribute("aria-valuenow", "87")
  await page.mouse.move(0, 0)
  await expect(counts).toBeHidden()
  await demo.getByRole("button", { name: "Compact" }).click()
  const calm = demo.getByRole("button", { name: "3% of context used" })
  await calm.press("Enter")
  await expect(counts).toContainText("5,100 of 128,000")
  await page.keyboard.press("Escape")
  await expect(calm).toBeFocused()
})

test("environment-variables keeps values off the page until asked", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three values and one that isn't set")
  const { page, demo } = galleryPage
  await allowClipboard(page)
  await galleryPage.goto("environment-variables")
  const variables = demo.locator("ui-environment-variables")
  await expect(demo.getByText("Hidden")).toHaveCount(3)
  await expect(demo.getByText("Not set")).toBeVisible()
  expect(await variables.innerHTML()).not.toContain("fake-key")
  story.when("each is copied while hidden")

  for (const [name, value] of [
    ["TIDES_API_KEY", "fake-key-for-the-demo"],
    ["DATABASE_URL", "postgres://demo:not-a-password@db.example/harbour"],
    ["LOG_LEVEL", "debug"]
  ] as const) {
    await demo.getByRole("button", { name: `Copy the value of ${name}` }).click()
    await expect(demo.getByRole("status")).toHaveText(`Copied ${name}.`)
    expect(await readClipboard(page)).toBe(value)
  }

  await expect(demo.getByRole("button", { name: "Copy the value of MAIL_FROM" })).toBeDisabled()
  expect(await variables.innerHTML()).not.toContain("fake-key")
  story.then("a press shows them all, and another takes them away")
  const show = demo.getByRole("button", { name: "Show values" })
  await show.click()
  await expect(show).toHaveAttribute("aria-pressed", "true")
  await expect(demo.getByText("fake-key-for-the-demo")).toBeVisible()
  await show.press("Space")
  expect(await variables.innerHTML()).not.toContain("fake-key")
})

test("environment-variables follows a name that changes", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("values in view")
  await galleryPage.goto("environment-variables")
  const { demo } = galleryPage
  await demo.getByRole("button", { name: "Show values" }).click()
  const value = demo.locator("ui-environment-variables-value").first()
  story.when("the page gives a row another variable")
  await value.evaluate((el) => el.setAttribute("name", "LOG_LEVEL"))
  story.then("the row shows that one's value")
  await expect(value).toHaveText("debug")
})

test("file-tree folds folders and picks files", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("the files one turn changed")
  await galleryPage.goto("file-tree")
  const { demo } = galleryPage
  const file = (name: string) => demo.getByRole("button", { name })
  story.when("each file is picked")

  for (const [name, note] of [
    ["zones.ts added", "New: finds a port's time zone."],
    ["utc.ts deleted", "Deleted: nothing uses it."],
    ["package.json", "Unchanged."],
    ["board.ts modified", "Shows arrivals in local time."]
  ] as const) {
    await file(name).click()
    await expect(file(name)).toHaveAttribute("aria-current", "true")
    await expect(demo.getByText(note)).toBeVisible()
  }

  await expect(demo.locator("[aria-current]")).toHaveCount(1)
  story.then("folders fold, by pointer and by key")
  await demo.getByText("lib", { exact: true }).click()
  await expect(file("zones.ts")).toBeHidden()
  await demo.locator("summary").first().press("Enter")
  await expect(file("board.ts")).toBeHidden()
  await expect(file("package.json")).toBeVisible()
})

test("generated-image draws, stops and refuses a blank prompt", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a picture")
  await galleryPage.goto("generated-image")
  const { demo } = galleryPage
  const frame = demo.locator("[data-slot=generated-image]")
  const prompt = demo.getByRole("textbox", { name: "Prompt" })
  await expect(demo.getByRole("img", { name: "Dunes under a low sun" })).toBeVisible()
  const before = await boxOf(frame)
  story.when("a new one is stopped")
  await prompt.fill("Dunes at night")
  await prompt.press("Enter")
  await expect(frame).toHaveAttribute("aria-busy", "true")
  await demo.getByRole("button", { name: "Stop" }).click()
  await expect(frame).toHaveText("Stopped before it finished")
  story.then("it can be drawn again, and the frame never changes size")
  await demo.getByRole("button", { name: "Generate" }).click()
  await expect(frame).toHaveText("Generating…")
  await expect(demo.getByRole("img", { name: "Dunes at night" })).toBeVisible()
  expect((await boxOf(frame)).height).toBe(before.height)
  await prompt.fill("  ")
  await prompt.press("Enter")
  await expect(demo.getByText("Write a prompt first.")).toBeVisible()
  await expect(demo.getByRole("img", { name: "Dunes at night" })).toBeVisible()
})

test("inline-citation previews its page, by pointer and by focus", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three citations")
  await galleryPage.goto("inline-citation")
  const { page, demo } = galleryPage
  const chips = demo.locator("ui-hover-card-trigger a")
  await expect(chips).toHaveCount(3)
  story.when("each is pointed at")
  const titles = ["Ten months without landing", "Swift bricks: a hollow brick", "What we learned from 400 bricks"]

  for (const [index, title] of titles.entries()) {
    await chips.nth(index).hover()
    await expect(page.getByRole("link", { name: title })).toBeVisible()
    await page.mouse.move(0, 0)
    await expect(page.getByRole("link", { name: title })).toBeHidden()
  }

  story.then("focus opens it too, Escape closes it, and the link opens a new tab")
  const chip = chips.first()
  await page.keyboard.press("Tab")
  await chip.focus()
  await expect(page.getByRole("link", { name: "Ten months without landing" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("link", { name: "Ten months without landing" })).toBeHidden()
  await expect(chip).toBeFocused()
  await expect(chip).toHaveAccessibleName("swifts.example.org (opens in a new tab)")
  await expect(chip).toHaveAttribute("rel", "noopener noreferrer")
})

test("message-branch flips between versions, and writes new ones", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a reply with two versions")
  await galleryPage.goto("message-branch")
  const { demo } = galleryPage
  const next = demo.getByRole("button", { name: "Next version" })
  const previous = demo.getByRole("button", { name: "Previous version" })
  const count = demo.locator("ui-message-branch-count")
  await expect(count).toHaveText("1 of 2")
  story.when("the arrows are pressed, round both ends")
  await next.click()
  await expect(demo.getByText("Rebuild something you already use")).toBeVisible()
  await expect(demo.getByText("Name the smallest thing")).toBeHidden()
  await next.click()
  await expect(count).toHaveText("1 of 2")
  await previous.press("Enter")
  await expect(count).toHaveText("2 of 2")
  story.then("a new version shows as it's written, and can be stopped")
  await demo.getByRole("button", { name: "Regenerate" }).click()
  await expect(count).toHaveText("3 of 3")
  await expect(demo.getByText("Ask a friend")).toBeVisible()
  await demo.getByRole("button", { name: "Stop" }).click()
  await expect(demo.getByText("Stopped. The version keeps the words it has.")).toBeVisible()
  story.then("one can be written while another is read, up to four")
  await demo.getByRole("button", { name: "Regenerate" }).click()
  await previous.click()
  await expect(count).toHaveText("3 of 4")
  await expect(demo.getByText("Version 4 is ready.")).toBeVisible()
  await expect(count).toHaveText("3 of 4")
  await demo.getByRole("button", { name: "Regenerate" }).click()
  await expect(demo.getByText("All 4 versions are written, so none was added.")).toBeVisible()
  story.then("alone, a version needs no arrows")
  await demo.locator("ui-message-branch-version:not(:first-child)").evaluateAll((all) => {
    for (const version of all) {
      version.remove()
    }
  })
  await expect(count).toBeHidden()
  await expect(demo.getByText("Name the smallest thing")).toBeVisible()
})

test("message-scroller follows, stays put once scrolled, and jumps back", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a conversation with room to grow")
  await galleryPage.goto("message-scroller")
  const { page, demo } = galleryPage
  const messages = demo.getByRole("region", { name: "Messages" })
  const jump = demo.getByRole("button", { name: "Jump to latest" })
  const ask = demo.getByRole("button", { name: "Ask" })
  const left = () => messages.evaluate((el) => Math.round(el.scrollHeight - el.scrollTop - el.clientHeight))
  await expect(jump).toHaveAttribute("inert", "")
  story.when("a reply comes in")
  await ask.click()
  await expect(demo.getByText("The reply is complete.")).toBeVisible({ timeout: 10_000 })
  await expect.poll(left).toBeLessThan(9)
  story.then("scrolled up, the view stays where the reader put it")
  await messages.hover()
  await page.mouse.wheel(0, -200)
  await expect(jump).not.toHaveAttribute("inert")
  await jump.click()
  await expect(messages).toBeFocused()
  await expect.poll(left).toBeLessThan(9)
  await expect(jump).toHaveAttribute("inert", "")
  await messages.hover()
  await page.mouse.wheel(0, -200)
  await expect(jump).not.toHaveAttribute("inert")
  story.then("a new question takes it to the end, and Stop ends the reply")
  await ask.click()
  await expect.poll(left).toBeLessThan(9)
  await expect(demo.getByText("Watch the jar, not the clock.")).toBeVisible()
  await messages.hover()
  await page.mouse.wheel(0, -200)
  await expect(jump).not.toHaveAttribute("inert")
  // WebKit glides to the end of a wheel's turn.
  let top = Number.NaN
  await expect
    .poll(async () => {
      const last = top
      top = await messages.evaluate((el) => el.scrollTop)

      return top === last
    })
    .toBe(true)
  await expect(demo.getByText("Put a rubber band at the starter's level right after you feed it.")).toBeAttached()
  expect(await messages.evaluate((el) => el.scrollTop)).toBe(top)
  await demo.getByRole("button", { name: "Stop" }).click()
  await ask.click()
  await expect(demo.getByText("That was the last question.")).toBeVisible()
})

test("message copies its text and keeps one rating", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a reply with actions")
  const { page, demo } = galleryPage
  await allowClipboard(page)
  await galleryPage.goto("message")
  story.when("it's copied")
  await demo.getByRole("button", { name: "Copy" }).click()
  await expect(demo.getByText("Copied")).toBeVisible()
  expect(await readClipboard(page)).toContain("Leave the causeway by 16:00")
  await expect(demo.getByText("Copied")).toHaveCount(0)
  story.then("one rating replaces the other, and pressing it again takes it back")
  const good = demo.getByRole("button", { name: "Good answer" })
  const bad = demo.getByRole("button", { name: "Bad answer" })
  await good.click()
  await expect(good).toHaveAttribute("aria-pressed", "true")
  await bad.click()
  await expect(good).toHaveAttribute("aria-pressed", "false")
  await expect(bad).toHaveAttribute("aria-pressed", "true")
  await bad.press("Space")
  await expect(bad).toHaveAttribute("aria-pressed", "false")
})

test("model-selector picks a model and an effort that fits it", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a composer set to Fjord 4 at medium effort")
  await galleryPage.goto("model-selector")
  const { page, demo } = galleryPage
  const model = demo.getByRole("button", { name: /^Model:/ })
  const effort = demo.getByRole("button", { name: /^Effort:/ })

  const pick = async (menu: Locator, name: string) => {
    await menu.click()
    await page.getByRole("menuitemradio", { name, exact: true }).click()
    await expect(page.getByRole("menu")).toHaveCount(0)
  }

  story.when("high effort is chosen, then a small model")
  await pick(effort, "High")
  await expect(effort).toHaveAccessibleName("Effort: High")
  await pick(model, "Fjord 4 mini")
  story.then("the effort is lowered, and high is refused")
  await expect(model).toHaveAccessibleName("Model: Fjord 4 mini")
  await expect(effort).toHaveAccessibleName("Effort: Medium")
  await expect(demo.getByText("Fjord 4 mini stops at medium effort, so it was lowered.")).toBeVisible()
  await pick(effort, "High")
  await expect(effort).toHaveAccessibleName("Effort: Medium")
  await expect(demo.getByText("Pick a larger one for high.")).toBeVisible()
  story.then("every other choice works, by pointer and by key")
  await pick(effort, "Low")
  await expect(effort).toHaveAccessibleName("Effort: Low")
  await pick(model, "Juniper Lite")
  await pick(model, "Juniper Pro")
  await model.press("Enter")
  await expect(page.getByRole("menuitemradio", { name: "Juniper Pro" })).toHaveAttribute("aria-checked", "true")
  await page.keyboard.press("Home")
  await page.keyboard.press("Enter")
  await expect(model).toHaveAccessibleName("Model: Fjord 4")
  await expect(model).toBeFocused()
  await pick(model, "Fjord 4")
  story.then("the message goes with both")
  await demo.getByRole("textbox", { name: "Message" }).fill("Hello")
  await demo.getByRole("button", { name: "Send" }).click()
  await expect(demo.getByText("Sent to Fjord 4, low effort.")).toBeVisible()
})
