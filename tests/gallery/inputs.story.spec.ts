import { readFile } from "node:fs/promises"
import type { Locator } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { dragAcross } from "../components/Pointer"
import { expect, test } from "../fixtures"

story.feature({
  title: "Gallery inputs: fields, codes, tags, signatures and questions",
  narrative: "Each demo is used the way a person would use it, by keyboard and by pointer, including what it refuses.",
  tags: ["gallery", "inputs"]
})

const select = (field: Locator, start: number, end: number) =>
  field.evaluate(
    (node, range) => {
      if (node instanceof HTMLTextAreaElement) {
        node.setSelectionRange(range.start, range.end)
      }
    },
    { start, end }
  )

const paste = (field: Locator, text: string) =>
  field.evaluate((node, value) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData("text/plain", value)
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true })
    // Firefox leaves out the data an event is made with.
    node.dispatchEvent(Object.defineProperty(event, "clipboardData", { value: clipboardData }))
  }, text)

const file = (name: string, mimeType = "image/png", bytes = 2048) => ({ name, mimeType, buffer: Buffer.alloc(bytes) })

test("code editor: indents, undoes, refuses a long text and lets Tab out", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("the code editor")
  await galleryPage.goto("code-editor")
  const { demo, page } = galleryPage
  const editor = demo.getByRole("textbox", { name: "crossing.ts" })

  story.when("Tab and Shift+Tab are pressed with text selected")
  await editor.fill("one {\ntwo")
  await select(editor, 1, 8)
  await editor.press("Tab")
  story.then("the lines move and no selected text is lost, and undo takes it back")
  await expect(editor).toHaveValue("  one {\n  two")
  await editor.press("ControlOrMeta+z")
  await expect(editor).toHaveValue("one {\ntwo")
  await select(editor, 1, 8)
  await editor.press("Tab")
  await editor.press("Shift+Tab")
  await expect(editor).toHaveValue("one {\ntwo")
  await select(editor, 0, 3)
  await editor.press("Tab")
  await expect(editor).toHaveValue("  one {\ntwo")
  await editor.fill("  a\n  b")
  await select(editor, 0, 5)
  await editor.press("Shift+Tab")
  await expect(editor).toHaveValue("a\nb")
  await expect(editor).toHaveJSProperty("selectionEnd", 2)

  story.then("a private field isn't colored as a comment")
  await editor.fill("this.#items = []\n# note")
  await expect(demo.locator("[data-kind=comment]")).toHaveText(["# note"])

  story.then("Enter goes one level deeper after an opening bracket")
  await editor.fill("one {\ntwo")
  await select(editor, 5, 5)
  await editor.press("Enter")
  await page.keyboard.type("x")
  await expect(editor).toHaveValue("one {\n  x\ntwo")

  story.then("a 21st line is refused, and the text stays")
  const full = Array.from({ length: 20 }, () => "line").join("\n")
  await editor.fill(full)
  await expect(demo.getByRole("status")).toHaveText("20 of 20 lines.")
  await editor.press("Enter")
  await expect(demo.getByRole("status")).toContainText("was left out")
  await expect(editor).toHaveValue(full)

  story.then("Escape, then Tab, leaves the editor")
  await editor.press("Escape")
  await editor.press("Tab")
  await expect(demo.getByRole("button", { name: "Reset" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(editor).toHaveValue(/canCross/)
  await expect(demo.locator("pre")).toContainText("canCross")
})

test("editable: saves, tidies, refuses a blank name and cancels", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a name shown as text")
  await galleryPage.goto("editable")
  const { demo, page } = galleryPage
  const field = demo.getByRole("textbox", { name: "Name" })
  const text = (name: string) => demo.getByRole("button", { name: `Name: ${name}` })

  story.then("a blank name is refused, and focus goes back to the text")
  await text("Harbour kitchen").click()
  await expect(field).toBeFocused()
  await field.fill("  ")
  await field.press("Enter")
  await expect(demo.getByRole("status")).toHaveText("A name can't be blank, so it was kept.")
  await expect(text("Harbour kitchen")).toBeFocused()

  story.then("Save keeps the tidied text")
  await demo.getByRole("button", { name: "Edit Name" }).click()
  await field.fill(" Pier kitchen ")
  await demo.getByRole("button", { name: "Save Name" }).click()
  await expect(text("Pier kitchen")).toBeFocused()

  story.then("Cancel and Escape put the old text back")
  await demo.getByRole("button", { name: "Edit Name" }).click()
  await field.fill("Attic")
  await demo.getByRole("button", { name: "Cancel Name" }).click()
  await expect(text("Pier kitchen")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(field).toHaveValue("Pier kitchen")
  await field.fill("Attic")
  await field.press("Escape")
  await expect(text("Pier kitchen")).toBeFocused()

  story.then("leaving the field saves")
  await demo.getByRole("button", { name: "Edit Name" }).click()
  await field.fill("Boathouse")
  await field.press("Tab")
  await expect(text("Boathouse")).toBeVisible()
  await expect(field).toBeHidden()
})

test("tags input: adds, splits, refuses and removes by key and button", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three labels, with room for five")
  await galleryPage.goto("tags-input")
  const { demo, page } = galleryPage
  const field = demo.getByRole("textbox", { name: "Labels" })
  const tags = demo.locator("[data-slot=tags-input-tag]")

  story.then("a repeat stays in the field, with the reason")
  await field.fill("Bread")
  await field.press("Enter")
  await expect(demo.getByText("Bread is already in the list.")).toBeVisible()
  await expect(field).toHaveValue("Bread")

  story.then("a comma adds, and the sixth label doesn't fit")
  await field.fill("")
  await page.keyboard.type("oven,")
  await expect(field).toHaveValue("")
  await paste(field, "rye, dark")
  await expect(tags).toHaveText(["recipe", "bread", "slow", "oven", "rye"])
  await expect(demo.getByText("The list is full at 5.")).toBeVisible()
  await expect(field).toHaveValue("dark")

  story.then("editing refused tags adds nothing, even once there is room")
  await field.fill("bread, slow")
  await expect(field).toHaveValue("bread, slow")
  await demo.getByRole("button", { name: "Remove rye" }).click()
  await field.press("End")
  await page.keyboard.type("er")
  await expect(field).toHaveValue("bread, slower")
  await expect(tags).toHaveCount(4)

  story.then("a pasted column is split into labels")
  await field.fill("")
  await paste(field, "malt\nspelt\n")
  await expect(tags).toHaveText(["recipe", "bread", "slow", "oven", "malt"])
  await expect(field).toHaveValue("spelt")

  story.then("Backspace marks the last label, then removes it and marks the one before")
  await field.fill("")
  await field.press("Backspace")
  await expect(tags).toHaveCount(5)
  await expect(demo.getByText("malt is marked. Delete removes it.")).toBeVisible()
  await field.press("Backspace")
  await field.press("ArrowLeft")
  await field.press("Delete")
  await expect(tags).toHaveText(["recipe", "bread", "oven"])

  story.then("a button removes its label and focus stays in the field")
  await demo.getByRole("button", { name: "Remove bread" }).click()
  await expect(tags).toHaveText(["recipe", "oven"])
  await expect(field).toBeFocused()

  story.then("the page keeps the recipe label, which stays the marked one")
  await demo.getByRole("button", { name: "Clear Labels" }).click()
  await expect(demo.getByText("The recipe label stays")).toBeVisible()
  await field.press("ArrowLeft")
  await field.press("ArrowLeft")
  await field.press("Delete")
  await expect(demo.getByText("recipe is marked. Delete removes it.")).toBeVisible()
  await expect(tags).toHaveText(["recipe", "oven"])
})

test("signature pad: draws, undoes, downloads and locks", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("an empty pad")
  await galleryPage.goto("signature-pad")
  const { demo, page } = galleryPage
  const status = demo.getByRole("status")
  const pad = demo.getByRole("img", { name: /^Signature/ })
  const lines = pad.locator("path")
  await demo.getByRole("button", { name: "Accept" }).click()
  await expect(status).toHaveText("Sign or type your name first.")

  story.when("two strokes are drawn and one is undone")
  await dragAcross(pad, [0.2, 0.7], [0.5, 0.3])
  await expect(status).toHaveText("1 stroke.")
  await expect(pad).toHaveAccessibleName("Signature, signed")
  await dragAcross(pad, [0.5, 0.3], [0.6, 0.7])
  await expect(status).toHaveText("2 strokes.")
  await demo.getByRole("button", { name: "Undo the last stroke" }).click()
  await expect(lines).toHaveCount(1)

  story.then("both files hold the drawing")
  const svg = page.waitForEvent("download")
  await demo.getByRole("button", { name: "SVG" }).click()
  expect(await readFile(await (await svg).path(), "utf8")).toContain((await lines.getAttribute("d")) ?? "a path")
  const png = page.waitForEvent("download")
  await demo.getByRole("button", { name: "PNG" }).click()
  const bytes = await readFile(await (await png).path())
  expect(bytes.subarray(1, 4).toString()).toBe("PNG")
  expect(bytes.length).toBeGreaterThan(2000)

  story.then("clearing leaves focus on the pad")
  await demo.getByRole("button", { name: "Clear the signature" }).click()
  await expect(lines).toHaveCount(0)
  await expect(pad).toBeFocused()

  story.then("an accepted signature is final")
  await dragAcross(pad, [0.2, 0.7], [0.5, 0.3])
  await demo.getByRole("button", { name: "Accept" }).click()
  await expect(status).toHaveText("Accepted with your signature.")
  await demo.getByRole("button", { name: "Clear the signature" }).click()
  await expect(status).toContainText("the signature is final")
  await expect(lines).toHaveCount(1)
})

test.describe("a hostile drawing", () => {
  // WebKit logs a path it can't read.
  test.use({ allowedErrors: /Problem parsing d=/ })

  test("signature pad: one finger's stroke survives another, and a file takes path data only", async ({
    galleryPage
  }, testInfo) => {
    story.init(testInfo)
    story.given("a stroke being drawn")
    await galleryPage.goto("signature-pad")
    const { demo, page } = galleryPage
    const pad = demo.getByRole("img", { name: /^Signature/ })
    await pad.scrollIntoViewIfNeeded()
    const box = await pad.boundingBox()

    if (!box) {
      throw new Error("The pad isn't on the page")
    }

    await page.mouse.move(box.x + 40, box.y + 40)
    await page.mouse.down()
    await page.mouse.move(box.x + 90, box.y + 60, { steps: 4 })
    story.when("a second finger lands and lifts")
    await pad.dispatchEvent("pointerdown", { pointerId: 7, button: 0 })
    await pad.dispatchEvent("pointerup", { pointerId: 7 })
    await page.mouse.move(box.x + 140, box.y + 40, { steps: 4 })
    await page.mouse.up()
    story.then("all 8 moves are in the one path")
    await expect(demo.getByRole("status")).toHaveText("1 stroke.")
    await expect.poll(async () => (await pad.locator("path").getAttribute("d"))?.length).toBeGreaterThan(60)

    story.then("markup in a stored stroke doesn't reach the SVG file")

    await demo.locator("ui-signature-pad").evaluate((el) => {
      Object.assign(el, { value: ["M1 2 L3.5 -4", '"/><script>x</script>'] })
    })
    const download = page.waitForEvent("download")
    await demo.getByRole("button", { name: "SVG" }).click()
    const svg = await readFile(await (await download).path(), "utf8")

    expect(svg).toContain('<path d="M1 2 L3.5 -4"/>')
    expect(svg).not.toContain("<script")
  })
})

test("label: names its control when the control loads last", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.page.route(/checkbox[^/]*\.js/, async (route) => {
    await galleryPage.page.waitForFunction(() => customElements.get("ui-label") !== undefined)
    await route.continue()
  })
  await galleryPage.goto("label")
  const gift = galleryPage.demo.getByRole("checkbox", { name: "This is a gift" })
  await expect(gift).toBeVisible()
  await galleryPage.demo.getByText("This is a gift").click()
  await expect(gift).toBeChecked()
})

test("signature pad: takes a typed name instead", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("someone who can't draw")
  await galleryPage.goto("signature-pad")
  const { demo } = galleryPage
  await demo.getByRole("textbox").fill("Harbour desk")
  await demo.getByRole("button", { name: "Accept" }).click()
  story.then("their name is accepted")
  await expect(demo.getByRole("status")).toHaveText("Accepted by Harbour desk.")
})

test("questionnaire: asks, checks and hands over the answers", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three questions, one on show")
  await galleryPage.goto("questionnaire")
  const { demo, page } = galleryPage
  const next = demo.getByRole("button", { name: "Next" })
  await expect(demo.getByRole("group")).toHaveCount(1)

  story.then("a required question asks for an answer")
  await expect(demo.getByRole("button", { name: "Skip" })).toBeHidden()
  await next.click()
  await expect(demo.getByRole("alert")).toHaveText("Choose an answer to go on.")
  await expect(demo.getByRole("group")).toHaveAccessibleDescription(/write your own\. Choose an answer/)
  await demo.getByRole("radio", { name: "Hiking" }).check()
  await expect(demo.getByRole("alert")).toBeHidden()

  story.then("typing takes the choice's place")
  await demo.getByRole("textbox").fill("Sailing")
  await expect(demo.getByRole("radio", { name: "Hiking" })).not.toBeChecked()
  await demo.getByRole("textbox").press("Enter")

  story.then("focus is on the new question, so its letters work at once")
  await expect(demo).toContainText("Question 2 of 3")
  await page.keyboard.press("a")
  await page.keyboard.press("c")
  await expect(demo.getByRole("checkbox", { name: "Transfers" })).toBeChecked()
  await page.keyboard.press("Enter")
  await expect(demo).toContainText("Question 3 of 3")

  story.then("Previous keeps the answers, and Skip empties one")
  await demo.getByRole("button", { name: "Previous" }).click()
  await expect(demo.getByRole("checkbox", { name: "A local guide" })).toBeChecked()
  await demo.getByRole("button", { name: "Skip" }).click()
  await demo.getByRole("button", { name: "Send answers" }).click()
  await expect(demo.getByRole("alert")).toHaveText("Type an answer to go on.")
  await demo.getByRole("textbox").fill("Harbour desk")
  await demo.getByRole("button", { name: "Send answers" }).click()
  await expect(demo.getByRole("definition")).toHaveText(["Sailing", "Skipped", "Harbour desk"])

  story.then("starting again empties every answer")
  await demo.getByRole("button", { name: "Start again" }).click()
  await expect(demo).toContainText("Question 1 of 3")
  await expect(demo.getByRole("textbox")).toHaveValue("")
})

test("field: explains a taken or untidy name", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a new project's fields")
  await galleryPage.goto("field")
  const { demo, page } = galleryPage
  const name = demo.getByRole("textbox", { name: "Name" })
  await name.fill("atlas")
  await expect(name).toHaveAttribute("aria-invalid", "true")
  await expect(name).toHaveAccessibleDescription(/atlas is taken\. Try atlas-2/)
  await name.fill("My App")
  await expect(demo.getByText("Use small letters")).toBeVisible()
  await name.fill("atlas-2")
  await expect(name).not.toHaveAttribute("aria-invalid", "true")
  await expect(demo.getByText("Use small letters")).toBeHidden()
  story.then("labels name the select and toggle the switch")
  await demo.getByRole("combobox", { name: "Region" }).click()
  await page.getByRole("option", { name: "Osaka" }).click()
  await expect(demo.getByRole("combobox", { name: "Region" })).toHaveText("Osaka")
  await demo.getByText("Daily backups").click()
  await expect(demo.getByRole("switch", { name: "Daily backups" })).not.toBeChecked()
})

test("input and label: names, errors and presses reach the control", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("fields with a hint, an error and a disabled state")
  await galleryPage.goto("input")
  const { demo } = galleryPage
  await demo.getByRole("textbox", { name: "Handle" }).fill("nightowl")
  await expect(demo.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(/Finish the address/)
  await expect(demo.getByRole("textbox", { name: "Workspace" })).toBeDisabled()
  story.when("labels are pressed")
  await galleryPage.goto("label")
  await demo.getByText("This is a gift").click()
  await demo.getByText("Gift note").click()
  story.then("one toggles its checkbox and the other focuses its field")
  await expect(demo.getByRole("checkbox", { name: "This is a gift" })).toBeChecked()
  await expect(demo.getByRole("textbox", { name: "Gift note" })).toBeFocused()
})

test("input group: clears, focuses from its text and sends", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three groups")
  await galleryPage.goto("input-group")
  const { demo } = galleryPage
  const search = demo.getByRole("textbox", { name: "Search birds" })
  await search.fill("lin")
  await demo.getByRole("button", { name: "Clear search" }).click()
  await expect(search).toHaveValue("")
  await expect(search).toBeFocused()
  await demo.getByText("https://").click()
  await expect(demo.getByRole("textbox", { name: "Website" })).toBeFocused()
  story.then("an empty sighting is refused and a written one is sent")
  const send = demo.getByRole("button", { name: "Send" })
  await send.click()
  await expect(demo.getByRole("status")).toHaveText("Write a sighting first.")
  await demo.getByRole("textbox", { name: "Sighting" }).fill("Two avocets")
  await expect(demo.getByText("69 left")).toBeVisible()
  await send.click()
  await expect(demo.getByRole("status")).toHaveText("Sent: Two avocets")
  await expect(demo.getByRole("textbox", { name: "Sighting" })).toHaveValue("")
  await expect(demo.getByText("80 left")).toBeVisible()
})

test("number input: buttons, keys and typing stop at the bounds", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("one candle of at most six")
  await galleryPage.goto("number-input")
  const { demo } = galleryPage
  const count = demo.getByLabel("Candles")
  const less = demo.getByRole("button", { name: "Decrease" })
  await expect(less).toBeDisabled()
  await demo.getByRole("button", { name: "Increase" }).click()
  await expect(count).toHaveValue("2")
  await less.click()
  await expect(count).toHaveValue("1")
  await count.fill("20")
  await count.press("Enter")
  await expect(count).toHaveValue("6")
  await count.press("ArrowDown")
  await expect(count).toHaveValue("5")
})

test("password input: shows, checks the length and clears once saved", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a new password field")
  await galleryPage.goto("password-input")
  const { demo } = galleryPage
  const password = demo.getByRole("textbox", { name: "New password" })
  const eye = demo.getByRole("button", { name: "Show password" })
  const save = demo.getByRole("button", { name: "Save password" })
  await save.click()
  await expect(demo.getByText("Type a password first.")).toBeVisible()
  await password.pressSequentially("harbour")
  await expect(demo.getByText("That's under 8 characters.")).toBeVisible()
  await password.pressSequentially("42")
  await expect(password).toHaveAttribute("type", "password")
  await eye.click()
  await expect(password).toHaveAttribute("type", "text")
  await save.click()
  story.then("the saved password is gone from the page")
  await expect(demo.getByRole("status")).toHaveText("Password changed.")
  await expect(password).toHaveValue("")
  await expect(password).toHaveAttribute("type", "password")
})

test("input OTP: refuses letters and a wrong code, then opens", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a door code, with reduced motion")
  await galleryPage.page.emulateMedia({ reducedMotion: "reduce" })
  await galleryPage.goto("input-otp")
  const { demo, page } = galleryPage
  const code = demo.getByRole("textbox", { name: "Door code" })
  await code.focus()
  await expect
    .poll(() => demo.locator("[data-fake-caret]").evaluate((el) => getComputedStyle(el, "::after").animationName))
    .toBe("none")
  await page.keyboard.type("12ab3456")
  await expect(code).toHaveValue("123456")
  await expect(demo.getByText("Wrong code.")).toBeVisible()
  await code.press("Backspace")
  await expect(demo.getByText("Wrong code.")).toBeHidden()
  await code.fill("246810")
  await expect(demo.getByText("The door is open.")).toBeVisible()
})

test("file upload: takes files, and says why it refused type, size and count", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("room for three receipts")
  await galleryPage.goto("file-upload")
  const { demo, page } = galleryPage
  const files = demo.locator("[data-slot=file-input-item]")

  const add = async (...picked: Array<ReturnType<typeof file>>) => {
    const chooser = page.waitForEvent("filechooser")
    await demo.getByRole("button", { name: "Browse files" }).click()
    await (await chooser).setFiles(picked)
  }

  await add(file("lunch.png"), file("notes.txt", "text/plain"), file("poster.png", "image/png", 1024 * 1024 + 1))
  await expect(files).toHaveText([/lunch\.png/])
  await expect(demo.getByText("notes.txt isn't a PNG, JPG or PDF.")).toBeVisible()
  await expect(demo.getByText("poster.png is over 1 MB.")).toBeVisible()
  await add(file("taxi.png"), file("hotel.png"), file("museum.png"))
  await expect(files).toHaveCount(3)
  await expect(demo.getByText("museum.png would make more than 3.")).toBeVisible()
  await expect(demo.getByText("notes.txt isn't")).toBeHidden()
  await demo.getByRole("button", { name: "Remove taxi.png" }).click()
  await expect(files).toHaveText([/lunch\.png/, /hotel\.png/])
  await expect(demo.getByText("2 of 3 added.")).toBeVisible()
  story.then("a long file name doesn't widen the page on a phone")
  await page.setViewportSize({ width: 390, height: 800 })
  await add(file(`${"harbour-cafe-receipt-".repeat(5)}december.png`))
  await expect(files).toHaveCount(3)
  await expect.poll(() => galleryPage.sidewaysScroll()).toBe(0)
})

test("textarea: grows, and asks for more before it sends", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("an empty report")
  await galleryPage.goto("textarea")
  const { demo } = galleryPage
  const report = demo.getByRole("textbox", { name: "What went wrong?" })
  const send = demo.getByRole("button", { name: "Send report" })
  const height = () => report.evaluate((el) => el.clientHeight)
  const before = await height()
  await send.click()
  await expect(demo.getByText("Say what happened.")).toBeVisible()
  await report.pressSequentially("The map\n\n\n\n\n\n\n")
  await report.press("End")
  await expect.poll(height).toBeGreaterThan(before)
  await report.pressSequentially("went blank at noon")
  await send.click()
  await expect(demo.getByRole("status")).toHaveText("Sent. Thank you.")
  await expect(report).toHaveValue("")
})

test("color picker: every part edits the one color", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a blue brand color")
  await galleryPage.goto("color-picker")
  const { demo, page } = galleryPage
  const text = demo.getByRole("textbox", { name: "Color" })
  await demo.getByRole("option").first().click()
  await expect(text).toHaveValue("#ef4444")
  await expect(demo.getByRole("option").first()).toHaveAttribute("aria-selected", "true")
  await text.fill("rebeccapurple")
  await text.press("Enter")
  await expect(text).toHaveValue("#663399")
  const area = await demo.locator("[data-slot=color-picker-area]").boundingBox()

  if (!area) {
    throw new Error("The area isn't on the page")
  }

  await page.mouse.click(area.x + 12, area.y + 12)
  await expect(text).toHaveValue(/^#e.d.f.$|^#e.e.e.$|^#e.e.f.$/)
  await demo.getByRole("slider", { name: "Alpha" }).press("Home")
  await expect(text).toHaveValue(/00$/)
})

test("token input: mentions each team once, and Backspace removes one", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a message being written")
  await galleryPage.goto("token-input")
  const { demo } = galleryPage
  const message = demo.getByRole("textbox", { name: "Message" })
  const tokens = demo.locator("[data-slot=token-input-host]")
  const kitchen = demo.getByRole("button", { name: "Mention Kitchen" })
  await kitchen.click()
  await expect(tokens).toHaveText([/Kitchen/])
  await expect(kitchen).toBeDisabled()
  await demo.getByRole("button", { name: "Mention Front desk" }).click()
  await expect(tokens).toHaveCount(2)
  story.when("Backspace is pressed after the last token")
  await message.press("End")
  await message.press("Backspace")
  await message.press("Backspace")
  await expect(tokens).toHaveText([/Kitchen/])
  await expect(demo.getByRole("button", { name: "Mention Front desk" })).toBeEnabled()
})

test("code editor: takes its value attribute, and a cancelled reset keeps the text", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  story.given("an editor in a form, with its text in the value attribute")
  await galleryPage.goto("code-editor")
  const { demo } = galleryPage
  await demo.evaluate((el) => {
    el.innerHTML = `<form><ui-code-editor value="let a"><textarea aria-label="Code">old</textarea></ui-code-editor><button type="reset">Undo all</button></form>`
  })
  const editor = demo.getByRole("textbox", { name: "Code" })
  await expect(editor).toHaveValue("let a")

  story.when("the page cancels a reset")
  await editor.fill("let b")
  await demo.locator("form").evaluate((form) => {
    form.addEventListener("reset", (event) => event.preventDefault(), { once: true })
  })
  await demo.getByRole("button", { name: "Undo all" }).click()
  story.then("the text stays, and the next reset puts the first text back")
  await expect(editor).toHaveValue("let b")
  await expect(demo.locator("pre")).toHaveText("let b")
  await demo.getByRole("button", { name: "Undo all" }).click()
  await expect(editor).toHaveValue("old")
  await expect(demo.locator("pre")).toHaveText("old")
})

test("editable: a form reset puts the first text back", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a renamed kitchen in a form")
  await galleryPage.goto("editable")
  const { demo } = galleryPage
  await demo.locator("ui-editable").evaluate((el) => {
    const form = document.createElement("form")
    el.replaceWith(form)
    form.append(el)
  })
  await demo.getByRole("button", { name: "Edit Name" }).click()
  await demo.getByRole("textbox", { name: "Name" }).fill("Pier kitchen")
  await demo.getByRole("textbox", { name: "Name" }).press("Enter")
  await expect(demo.getByRole("button", { name: "Name: Pier kitchen" })).toBeVisible()
  story.when("the form is reset")
  await demo.locator("form").evaluate((form: HTMLFormElement) => form.reset())
  story.then("the text shown and the text the form would send agree")
  await expect(demo.getByRole("button", { name: "Name: Harbour kitchen" })).toBeVisible()
  await expect(demo.locator("input[name=name]")).toHaveValue("Harbour kitchen")
})

test("tags input: leaves the browser's keys alone, and a held Backspace stops at the text", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  story.given("three labels and an empty field")
  await galleryPage.goto("tags-input")
  const { demo, page } = galleryPage
  const field = demo.getByRole("textbox", { name: "Labels" })
  const tags = demo.locator("[data-slot=tags-input-tag]")

  story.then("Alt and the left arrow stay the browser's")

  const taken = await field.evaluate(
    (el) => !el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, cancelable: true }))
  )

  expect(taken).toBe(false)

  story.when("Backspace is held past the end of the text")
  await field.fill("ab")

  for (const _press of [1, 2, 3, 4, 5]) {
    await page.keyboard.down("Backspace")
  }

  await page.keyboard.up("Backspace")
  await expect(field).toHaveValue("")
  await expect(tags).toHaveCount(3)
  await expect(demo.locator("[data-marked]")).toHaveCount(0)

  story.when("the page takes the marked label away")
  await field.press("Backspace")
  await expect(demo.getByText("slow is marked.")).toBeVisible()
  await demo.locator("ui-tags-input").evaluate((el) => Object.assign(el, { value: ["recipe", "bread"] }))
  story.then("nothing is marked any more")
  await expect(demo.getByText("slow is marked.")).toBeHidden()
  await field.press("Backspace")
  await expect(demo.getByText("bread is marked.")).toBeVisible()
})

test("signature pad: a stroke survives a new label, and a moved pad still draws", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a stroke being drawn")
  await galleryPage.goto("signature-pad")
  const { demo, page } = galleryPage
  const pad = demo.getByRole("img")
  const root = demo.locator("ui-signature-pad")
  await pad.scrollIntoViewIfNeeded()
  const box = await pad.boundingBox()

  if (!box) {
    throw new Error("The pad isn't on the page")
  }

  await page.mouse.move(box.x + 40, box.y + 40)
  await page.mouse.down()
  await page.mouse.move(box.x + 90, box.y + 60, { steps: 4 })
  story.when("the label changes")
  await root.evaluate((el) => el.setAttribute("label", "Your signature"))
  await expect(pad).toHaveAccessibleName("Your signature, empty")
  story.then("the line is still on show")
  await expect(pad.locator("path")).toHaveCount(1)

  story.when("the pad moves in the page and the pen lifts")
  await root.evaluate((el) => el.parentElement?.prepend(el))
  await page.mouse.up()
  await expect(demo.getByRole("status")).toHaveText("1 stroke.")
  story.then("the next stroke draws")
  await dragAcross(pad, [0.5, 0.3], [0.6, 0.7])
  await expect(demo.getByRole("status")).toHaveText("2 strokes.")
})

test("questionnaire: a held Enter moves one question, and questions can come and go", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  story.given("the optional second question")
  await galleryPage.goto("questionnaire")
  const { demo, page } = galleryPage
  await demo
    .locator("fieldset")
    .first()
    .evaluate((el) => {
      el.insertAdjacentHTML("beforeend", '<button type="button">Help</button>')
      el.lastElementChild?.addEventListener("click", () => (document.title = "Helped"))
    })
  await demo.getByRole("radio", { name: "Beach" }).check()
  story.then("Enter on a button in the question presses the button")
  await demo.getByRole("button", { name: "Help" }).press("Enter")
  await expect(page).toHaveTitle("Helped")
  await expect(demo).toContainText("Question 1 of 3")

  story.when("Enter is held on the answer")
  await demo.getByRole("radio", { name: "Beach" }).focus()
  await page.keyboard.down("Enter")
  await page.keyboard.down("Enter")
  await page.keyboard.down("Enter")
  await page.keyboard.up("Enter")
  story.then("it goes on by one question")
  await expect(demo).toContainText("Question 2 of 3")

  story.when("the question becomes required")
  const extras = demo.locator("ui-questionnaire-question[value=Extras]")
  await extras.evaluate((el) => el.setAttribute("required", ""))
  await expect(demo.getByRole("button", { name: "Skip" })).toBeHidden()
  await extras.evaluate((el) => el.removeAttribute("required"))
  await expect(demo.getByRole("button", { name: "Skip" })).toBeVisible()

  story.when("the question before it is taken away")
  await demo.locator("ui-questionnaire-question[value=Trip]").evaluate((el) => el.remove())
  story.then("the same question stays on show")
  await expect(demo).toContainText("Question 1 of 2")
  await expect(demo.getByRole("group", { name: "What should we arrange?" })).toBeVisible()
})
