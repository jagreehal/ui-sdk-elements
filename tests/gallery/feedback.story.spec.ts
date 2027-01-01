import { story } from "executable-stories-playwright"
import { allowClipboard, readClipboard } from "../components/Clipboard"
import { expect, test } from "../fixtures"

story.feature({
  title: "Feedback, docs, code and button components",
  narrative: "Every control in these demos does what it says, and the edge cases each component promises hold.",
  tags: ["gallery", "components"]
})

test("alert: retrying swaps the failure for the good news, and undo brings it back", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  story.given("an alert about a failed backup")
  await galleryPage.goto("alert")
  const alert = galleryPage.demo.getByRole("alert")
  await expect(alert).toContainText("backup failed")
  story.when("Retry is pressed, then Undo")
  await alert.getByRole("button", { name: "Retry" }).click()
  await expect(alert).toContainText("Backup saved")
  await expect(alert.getByRole("button", { name: "Undo" })).toBeFocused()
  await alert.getByRole("button", { name: "Undo" }).click()
  story.then("each alert takes the other's place and focus isn't lost")
  await expect(alert).toContainText("backup failed")
  await expect(alert.getByRole("button", { name: "Retry" })).toBeFocused()
})

test("circular progress: counts, and stops at both ends", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("six of eight glasses")
  await galleryPage.goto("circular-progress")
  const { demo } = galleryPage
  const ring = demo.getByRole("progressbar", { name: "Water today" })
  const more = demo.getByRole("button", { name: "One glass more" })
  const less = demo.getByRole("button", { name: "One glass less" })
  story.when("two more are drunk")
  await more.click()
  await expect(ring).toHaveAttribute("aria-valuenow", "7")
  await expect(demo.getByText("88%")).toBeVisible()
  await more.click()
  await expect(demo.getByText("All 8 glasses.")).toBeVisible()
  await expect(more).toHaveAttribute("aria-disabled", "true")
  await more.press("Enter")
  await expect(ring).toHaveAttribute("aria-valuenow", "8")
  story.then("it stops at nothing too")

  for (let glasses = 8; glasses > 0; glasses--) {
    await less.click()
  }

  await expect(demo.getByText("0 of 8 glasses.")).toBeVisible()
  await expect(less).toHaveAttribute("aria-disabled", "true")
  await expect(demo.getByRole("progressbar", { name: "Syncing" })).not.toHaveAttribute("aria-valuenow")
})

test("progress: sweeps while it counts, then runs to the end", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a paused upload")
  await galleryPage.goto("progress")
  const { demo } = galleryPage
  const bar = demo.getByRole("progressbar", { name: "Holiday photos" })
  await expect(bar).toHaveAttribute("aria-valuenow", "8")
  story.when("it starts over")
  await demo.getByRole("button", { name: "Start over" }).click()
  await expect(demo.getByText("Counting the photos…")).toBeVisible()
  await expect(bar).not.toHaveAttribute("aria-valuenow")
  story.then("it ends full")
  await expect(demo.getByText("All 12 photos are up.")).toBeVisible({ timeout: 10_000 })
  await expect(bar).toHaveAttribute("aria-valuenow", "12")
  await expect(demo.getByRole("button", { name: "Upload again" })).toBeEnabled()
})

test("spinner: one payment at a time", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("spinner")
  const { demo } = galleryPage
  story.when("Pay is pressed")
  await demo.getByRole("button", { name: "Pay" }).click()
  await expect(demo.getByText("Paying for ferry tickets…")).toBeVisible()
  await expect(demo.getByRole("button", { name: "Paying" })).toHaveAttribute("aria-disabled", "true")
  await expect(demo.getByRole("button").locator("[data-slot=spinner]")).toBeVisible()
  story.then("it says when it's paid")
  await expect(demo.getByText("Ferry tickets are paid")).toBeVisible()
  await expect(demo.getByRole("button").locator("[data-slot=spinner]")).toBeHidden()
})

test("empty and skeleton: content comes and goes", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("no albums")
  await galleryPage.goto("empty")
  const { demo } = galleryPage
  story.when("three are imported and deleted")
  await demo.getByRole("button", { name: "Import three" }).click()
  await expect(demo.getByRole("listitem")).toHaveCount(3)
  await expect(demo.getByText("No albums yet")).toBeHidden()

  for (const album of ["Lisbon", "Garden", "Night walks"]) {
    await demo.getByRole("button", { name: `Delete ${album}` }).click()
  }

  await expect(demo.getByText("No albums yet")).toBeVisible()
  await expect(demo.getByRole("button", { name: "New album" })).toBeFocused()
  await demo.getByRole("button", { name: "New album" }).click()
  await expect(demo.getByText("Untitled album")).toBeVisible()

  story.given("a skeleton holding an article's place")
  await galleryPage.goto("skeleton")
  await demo.getByRole("button", { name: "Finish loading" }).click()
  await expect(demo.getByText("A week by the fjord")).toBeVisible()
  await expect(demo.getByRole("article")).toHaveAttribute("aria-busy", "false")
  await demo.getByRole("button", { name: "Load again" }).click()
  await expect(demo.getByText("A week by the fjord")).toBeHidden()
})

test("hint: opens to say why publishing was refused", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("hint")
  const { demo, page } = galleryPage
  const publish = demo.getByRole("button", { name: "Publish" })
  story.when("Publish is pressed without a title")
  await publish.click()
  await expect(page.getByRole("tooltip").getByText("It needs a title first.")).toBeVisible()
  await expect(demo.getByText("Draft: no title yet")).toBeVisible()
  story.then("a title lets it through")
  await demo.getByRole("button", { name: "Add a title" }).click()
  await publish.hover()
  await expect(page.getByRole("tooltip").getByText("Everyone can read it.")).toBeVisible()
  await publish.click()
  await expect(demo.getByText("Published.")).toBeVisible()
})

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test("toggle tooltip: opens and closes on a press", async ({ galleryPage }, testInfo) => {
    story.init(testInfo)
    await galleryPage.goto("toggle-tooltip")
    const button = galleryPage.demo.getByRole("button", { name: "About shore power" })
    const note = galleryPage.page.getByRole("tooltip").getByText("Measured at your berth")
    story.when("the button is tapped twice")
    await button.tap()
    await expect(note).toBeVisible()
    await button.tap()
    story.then("the note has come and gone")
    await expect(note).toBeHidden()
  })
})

test("toast: undoes an archive, and follows a report to its end", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("toast")
  const { demo, page } = galleryPage
  const letters = demo.getByRole("list", { name: "Inbox" })

  for (const [type, title] of [
    ["success", "Position saved"],
    ["info", "High tide at 14:20"],
    ["warning", "Battery at 20%"],
    ["error", "Lost the GPS signal"]
  ] as const) {
    await demo.getByRole("button", { name: `Show ${type}` }).click()
    const shown = page.getByRole("region", { name: "Notifications" }).getByRole("listitem").filter({ hasText: title })
    await expect(shown).toHaveAttribute("data-type", type)
    await expect(shown.locator(`[data-show=${type}]`)).toBeVisible()
    await shown.getByRole("button", { name: "Close" }).click()
    await expect(shown).toHaveCount(0)
  }

  story.when("a letter is archived and that is undone")
  await demo.getByRole("button", { name: "Archive Crew for Sunday" }).click()
  await expect(letters.getByRole("listitem")).toHaveCount(2)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(letters.getByRole("listitem").nth(1)).toContainText("Crew for Sunday")
  story.then("a report's toast changes to how it ended")
  const region = page.getByRole("region", { name: "Notifications" })
  const send = demo.getByRole("button", { name: "Send report" })
  await send.click()
  await expect(region.getByText("Sending the report…")).toBeVisible()
  await expect(region.getByText("The report was sent")).toBeVisible()
  await expect(region.getByText("Sending the report…")).toHaveCount(0)
  await send.click()
  await expect(region.getByText("The report wasn't sent")).toBeVisible()
})

test("toast: timers wait while the pointer or the focus is on them", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await page.clock.install()
  await galleryPage.goto("toast")
  const close = page.getByRole("button", { name: "Close", exact: true })
  story.when("the pointer rests on a toast")
  await demo.getByRole("button", { name: "Show info" }).click()
  await close.hover()
  await page.clock.runFor(8000)
  await expect(close).toBeVisible()
  await page.mouse.move(5, 5)
  await page.clock.runFor(8000)
  await expect(close).toHaveCount(0)
  story.when("the keyboard gets there: F6 to the toasts, then Tab")
  await demo.getByRole("button", { name: "Show info" }).click()
  await page.keyboard.press("F6")
  await page.keyboard.press("Tab")
  await page.clock.runFor(8000)
  await expect(close).toBeVisible()
  await close.press("Enter")
  await expect(close).toHaveCount(0)
})

test("anatomy: names stand beside their parts, and a choice picks one out", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("anatomy")
  const { demo } = galleryPage
  const label = demo.locator("[data-anatomy-part=label]")

  const besideLabel = async () => {
    const name = await demo.locator("[data-anatomy-for=label]").boundingBox()
    const part = await label.boundingBox()

    if (!name || !part) {
      return "missing"
    }

    if (Math.abs(name.y + name.height / 2 - part.y - part.height / 2) >= 2) {
      return "off centre"
    }

    if (name.x >= part.x + part.width) {
      return "after"
    }

    return name.x + name.width <= part.x ? "before" : "over"
  }

  await expect.poll(besideLabel).toBe("after")
  story.when("a part is chosen twice")
  const choose = demo.getByRole("button", { name: "label" })
  await choose.click()
  await expect(label).toHaveAttribute("data-active", "")
  await expect(demo.getByText("Names the control")).toBeVisible()
  await choose.click()
  await expect(label).not.toHaveAttribute("data-active")
  await expect(demo.getByText("Choose a part")).toBeVisible()

  story.then("a part drawn later gets its name, as when a box is checked")
  const name = demo.locator("[data-anatomy-for=indicator]")
  const control = demo.locator("[data-anatomy-part=control]")
  const markup = await control.innerHTML()
  await control.evaluate((el) => el.replaceChildren())
  await expect(name).toBeHidden()
  await control.evaluate((el, html) => el.insertAdjacentHTML("beforeend", html), markup)
  await expect(name).toBeVisible()

  story.then("a name whose side changes moves there")
  await demo.locator("[data-anatomy-for=label]").evaluate((el) => el.setAttribute("data-side", "start"))
  await expect.poll(besideLabel).toBe("before")
  await demo.locator("[data-anatomy-for=label]").evaluate((el) => el.setAttribute("data-side", "end"))
  await expect.poll(besideLabel).toBe("after")

  story.then("right to left, start and end change sides")
  await galleryPage.page.evaluate(() => {
    document.documentElement.dir = "rtl"
    const anatomy = document.querySelector("ui-anatomy")
    const parent = anatomy?.parentElement

    // Taken out and put back, it places them afresh.
    if (anatomy) {
      anatomy.remove()
      parent?.prepend(anatomy)
    }
  })
  await expect.poll(besideLabel).toBe("before")
})

test("sandbox: runs the edited files, shut off from this site", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("sandbox")
  const { demo, page } = galleryPage
  await page.evaluate(() => history.replaceState(null, "", "?invite=secret"))
  const frame = demo.frameLocator("iframe")
  const tab = (name: string | RegExp) => demo.getByRole("tab", { name })

  const edit = async (file: string, code: string) => {
    await tab("Code").click()
    await tab(file).click()
    await demo.getByRole("textbox", { name: file }).fill(code)
  }

  const log = demo.getByRole("log")
  await expect(demo.locator("iframe")).toHaveAttribute("sandbox", "allow-scripts")

  story.when("the horn is pressed in the preview")
  await tab("Preview").click()
  await frame.getByRole("button", { name: "Sound the horn" }).click()
  await expect(frame.getByText("Sounded 1 times")).toBeVisible()
  await tab(/^Console/).click()
  await expect(log).toContainText("Horn 1")
  await expect(tab("Console 2")).toBeVisible()

  story.when("the script is replaced")
  await edit(
    "script.js",
    `console.log("edited", "</script>")
dispatchEvent(new ErrorEvent("error", { message: "No boats" }))
try { parent.document.title; console.log("got out") } catch { console.log("kept in") }
try { localStorage.length; console.log("read storage") } catch { console.log("no storage") }
console.log("base " + document.baseURI, "from " + document.referrer)
parent.postMessage({ type: "console", level: "log", text: { toString: 1 } }, "*")
parent.postMessage({ type: "console", level: "<b>", text: "forged" }, "*")
parent.postMessage(null, "*")
console.log("<img src=x>")`
  )
  await tab(/^Console/).click()
  await expect(log).toContainText("edited </script>")
  await expect(log).toContainText("Error: No boats")
  await expect(log).not.toContainText("Horn")
  story.then("it can't reach this site, forge a line or write HTML")
  await expect(log).toContainText("kept in")
  await expect(log).toContainText("no storage")
  await expect(log).toContainText("<img src=x>")
  await expect(log).toContainText("base data:")
  await expect(log).not.toContainText("secret")
  await expect(log).not.toContainText(new URL(page.url()).origin)
  await expect(log).not.toContainText("forged")

  story.then("either quote and ./ name a file, and a script keeps how it loads")

  for (const how of ["defer", `type="module"`]) {
    const first = how === "defer" ? "" : "export const late = true\n"
    await edit("script.js", `${first}document.querySelector("#out").textContent = "Ran late"`)
    await edit(
      "index.html",
      `<link rel='stylesheet' href='./styles.css'><script src='./script.js' ${how}></script><p id="out">Waiting</p><a href="/elsewhere">Away</a>`
    )
    await tab("Preview").click()
    await expect(frame.getByText("Ran late")).toBeVisible()
    await expect(frame.locator("body")).toHaveCSS("text-align", "center")
  }

  story.then("a link is refused, and the console keeps the last 200 lines")
  await frame.getByRole("link", { name: "Away" }).click()
  await tab(/^Console/).click()
  await expect(log).toContainText("Warning: This sandbox has one page, so /elsewhere didn't open.")
  await edit("index.html", `<script>for (let i = 1; i <= 250; i++) console.log("line", i)</script>`)
  await tab(/^Console/).click()
  await expect(log).toContainText("line 250")
  await expect(tab("Console 200")).toBeVisible()
  await expect(log.getByText("line 50", { exact: true })).toHaveCount(0)
})

test("sandbox: goes on working after it's moved", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("sandbox")
  const { demo, page } = galleryPage
  await expect(demo.getByRole("tab", { name: "Console 1" })).toBeVisible()
  story.when("the page moves it elsewhere")
  await page.evaluate(() => {
    const sandbox = document.querySelector("ui-sandbox")
    const { parentElement } = sandbox ?? {}
    sandbox?.remove()

    if (sandbox) {
      parentElement?.append(sandbox)
    }
  })
  story.then("its page starts over, and so does the console")
  await expect(demo.locator("ui-sandbox-console").getByText("Fog signal ready")).toHaveCount(1)
  await demo.getByRole("tab", { name: "Preview" }).click()
  await expect(demo.locator("iframe")).toHaveCount(1)
  await demo.frameLocator("iframe").getByRole("button", { name: "Sound the horn" }).click()
  await demo.getByRole("tab", { name: /^Console/ }).click()
  story.then("the preview still reports")
  await expect(demo.getByRole("log").getByText("Horn 1")).toHaveCount(1)
})

test("type table: rows open together, and a disabled one stays shut", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("type-table")
  const { demo, page } = galleryPage
  await expect(demo.getByText("How close the map starts")).toBeVisible()
  await demo.getByRole("button", { name: /onMove/ }).click()
  await expect(demo.getByText("Runs when someone lets go")).toBeVisible()
  await expect(demo.getByText("How close the map starts")).toBeVisible()
  await demo.getByRole("button", { name: /zoom\?/ }).click()
  await expect(demo.getByText("How close the map starts")).toBeHidden()
  await demo.getByRole("button", { name: /tilt/ }).focus()
  await page.keyboard.press("Enter")
  story.then("tilt says nothing, and scale says it's deprecated")
  await expect(demo.getByText("Only on maps drawn in 3D.")).toBeHidden()
  await expect(demo.getByRole("button", { name: /scale\? \(deprecated\)/ })).toBeVisible()
})

test("code block: wraps, downloads and copies the code as written", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await allowClipboard(galleryPage.page)
  await galleryPage.goto("code-block")
  const { demo, page } = galleryPage
  await page.setViewportSize({ width: 390, height: 800 })
  const code = demo.getByRole("region", { name: "src/nextHighTide.ts" })
  const written = `import { retry } from "./retry.ts"\nimport { tidesFor } from "./tides.ts"\n\n// The tide`
  await expect(code.locator("[data-mark=highlighted]")).toHaveCount(4)
  story.when("the long line wraps")
  const overflow = () => code.evaluate((el) => el.scrollWidth - el.clientWidth)
  await expect.poll(overflow).toBeGreaterThan(0)
  await demo.getByRole("button", { name: "Wrap lines" }).click()
  await expect.poll(overflow).toBe(0)
  await expect(demo.getByRole("button", { name: "Wrap lines" })).toHaveAttribute("aria-pressed", "true")
  story.then("copying, selecting and downloading give the code without its numbers")
  await demo.getByRole("button", { name: "Copy" }).click()
  await expect(demo.getByText("Copied.")).toBeVisible()
  expect(await readClipboard(page)).toContain(written)

  const selected = await code.evaluate((el) => {
    getSelection()?.selectAllChildren(el)

    return String(getSelection())
  })

  expect(selected).toContain(written)
  const download = page.waitForEvent("download")
  await demo.getByRole("button", { name: "Download" }).click()
  expect((await download).suggestedFilename()).toBe("nextHighTide.ts")
})

test("code block: draws code and marks that come later", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("code-block")
  const block = galleryPage.demo.locator("ui-code-block").first()
  const lines = block.locator("[data-slot=code-block-line]")
  story.when("the page puts other code in it")
  await block.locator("code").evaluate((el) => {
    el.textContent = "const port = 1\nreturn port"
  })
  await expect(lines).toHaveCount(2)
  await expect(block.locator("[data-kind=keyword]")).toHaveText(["const", "return"])
  story.then("other lines can be marked, and the colours turned off")
  await block.evaluate((el) => el.setAttribute("highlighted", "2"))
  await expect(block.locator("[data-mark=highlighted]")).toHaveText("return port")
  await block.evaluate((el) => el.toggleAttribute("plain", true))
  await expect(block.locator("[data-slot=code-token]")).toHaveCount(0)
  await expect(lines).toHaveCount(2)
})

test("button: every variant, one upload at a time, nothing to delete", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("button")
  const { demo } = galleryPage
  const remove = demo.getByRole("button", { name: "Delete the last file" })

  for (const name of ["Solid", "Outline", "Secondary", "Ghost", "Danger", "Link", "Tiny", "Small", "Large"]) {
    await demo.getByRole("button", { name }).click()
    await expect(demo.getByText(`Pressed ${name.toLowerCase()}.`)).toBeVisible()
  }

  await expect(demo.getByRole("button", { name: "Disabled" })).toBeDisabled()
  await remove.click()
  await expect(demo.getByText("There's nothing to delete.")).toBeVisible()
  story.when("Upload is pressed twice")
  await demo.getByRole("button", { name: "Upload" }).click()
  await demo.getByRole("button", { name: "Uploading" }).click()
  await expect(demo.getByText("Already uploading.")).toBeVisible()
  story.then("one file is uploaded")
  await expect(demo.getByText("Uploaded file 1.")).toBeVisible()
  await remove.click()
  await expect(demo.getByText("Deleted file 1.")).toBeVisible()
})

test("button group: moves, refuses the same place, and goes back", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("button-group")
  const { demo, page } = galleryPage
  const back = demo.getByRole("button", { name: "Move back" })

  const travel = async () => {
    await demo.getByRole("button", { name: "More places" }).click()
    await page.getByRole("menuitem", { name: "Move to Travel" }).click()
  }

  await back.click()
  await expect(demo.getByText("Nothing to undo.")).toBeVisible()
  await demo.getByRole("button", { name: "Archive" }).click()
  await demo.getByRole("button", { name: "Report" }).click()
  await expect(demo.getByText("The letter is in Spam.")).toBeVisible()
  await demo.getByRole("button", { name: "Snooze" }).click()
  story.when("it goes to Travel twice")
  await travel()
  await expect(demo.getByText("The letter is in Travel.")).toBeVisible()
  await travel()
  await expect(demo.getByText("It's already there.")).toBeVisible()
  story.then("one step back undoes it")
  await back.click()
  await expect(demo.getByText("The letter is in Snoozed.")).toBeVisible()
})

test("clipboard: copies, and says so when the browser refuses", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await allowClipboard(galleryPage.page)
  await galleryPage.goto("clipboard")
  const { demo, page } = galleryPage
  const copy = demo.getByRole("button", { name: "Copy invite link" })
  const link = "https://example.com/crew/join/north-bay"
  const said = demo.locator("ui-clipboard").getByRole("status")
  story.when("the link is copied")
  await copy.click()
  await expect(said).toHaveText("Copied.")
  await expect(demo.getByText("Copied once.")).toBeVisible()
  expect(await readClipboard(page)).toBe(link)
  await expect(said).toHaveText("", { timeout: 6000 })
  story.when("the browser refuses")
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("refused"))
  })
  await copy.click()
  await expect(demo.getByText("Your browser didn't allow the copy")).toBeVisible()
  await expect(demo.getByText("Copied once.")).toBeVisible()
  story.then("the text is selected to copy by hand, and a click selects it too")
  const field = demo.getByRole("textbox", { name: "Invite link" })

  const selected = () =>
    field.evaluate((el: HTMLInputElement) => el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0))

  await expect(field).toBeFocused()
  await expect.poll(selected).toBe(link)
  await copy.focus()
  await field.click()
  await expect.poll(selected).toBe(link)
})

test("prose: styles the page's text and leaves a component in it alone", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("prose")
  const prose = galleryPage.demo.locator("[data-slot=prose]").first()

  const styles = await galleryPage.page
    .locator("link[href*='/prose.css']")
    .evaluate((link: HTMLLinkElement) => link.href)

  await galleryPage.page.addStyleTag({ url: styles.replace("prose.css", "code-block.css") })
  await prose.evaluate((el) => {
    el.innerHTML = `<pre id="plain">plain</pre><div data-slot="code-block"><pre id="own">own</pre></div>`
  })
  await expect(prose.locator("#plain")).toHaveCSS("padding", "16px")
  story.then("the code block keeps its own padding")
  await expect(prose.locator("#own")).toHaveCSS("padding", "12px")
  await expect(prose.locator("#own")).toHaveCSS("margin", "0px")
})

test("button: a press shows while it's held", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("button")
  const button = galleryPage.demo.getByRole("button", { name: "Solid" })
  await button.hover()
  await galleryPage.page.mouse.down()
  await expect(button).toHaveCSS("scale", "0.97")
  await galleryPage.page.mouse.up()
  await expect(button).toHaveCSS("scale", "none")
})
