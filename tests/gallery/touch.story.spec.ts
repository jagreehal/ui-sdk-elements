import { story } from "executable-stories-playwright"
import { expect, test } from "../fixtures"
import { boxOf } from "../components/Pointer"

story.feature({
  title: "The gallery under a finger",
  narrative:
    "On a touch screen a field keeps the page at its own zoom, small controls are easy to hit, and a press shows.",
  tags: ["gallery", "touch"]
})

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } })

for (const name of ["input", "chat", "tags-input", "date-input", "code-editor", "token-input", "native-select"]) {
  test(`${name}: its fields are 16px, so the page keeps its zoom`, async ({ galleryPage }, testInfo) => {
    story.init(testInfo)
    await galleryPage.goto(name)
    const fields = galleryPage.demo.locator("input, textarea, select, ui-token-input-editor")
    await expect(fields.first()).toBeVisible()

    for (const field of await fields.all()) {
      await expect(field).toHaveCSS("font-size", "16px")
    }
  })
}

test("code editor: the colored copy keeps to the text on a touch screen", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("code-editor")
  await expect(galleryPage.demo.locator("[data-slot=code-editor-copy]")).toHaveCSS("font-size", "16px")
})

for (const [name, control] of [
  ["list", "[data-slot=list-handle]"],
  ["trace", "[data-slot=collapsible-trigger]"],
  ["checkbox", "ui-checkbox"]
]) {
  test(`${name}: a tap just outside a small control still hits it`, async ({ galleryPage }, testInfo) => {
    story.init(testInfo)
    await galleryPage.goto(name)
    const target = galleryPage.demo.locator(control).first()
    await target.scrollIntoViewIfNeeded()
    const box = await boxOf(target)

    const hit = await target.evaluate((el, point) => el.contains(document.elementFromPoint(point.x, point.y)), {
      x: box.x + box.width / 2,
      y: box.y - 3
    })

    expect(hit).toBe(true)
  })
}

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

test("command: a shortcut opens the palette at once", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("command")
  await galleryPage.page.keyboard.press("ControlOrMeta+j")
  await expect(galleryPage.page.locator("ui-dialog-content")).toHaveCSS("transition-property", "none")
  await expect(galleryPage.page.locator("ui-dialog-backdrop")).toHaveCSS("transition-property", "none")
})

test("questionnaire: an error leaves Next where it is", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("questionnaire")
  const next = galleryPage.demo.getByRole("button", { name: "Next" })
  const before = await boxOf(next)
  await next.click()
  await expect(galleryPage.demo.locator("ui-questionnaire-error")).toBeVisible()
  expect(await boxOf(next)).toEqual(before)
})

test("pagination: Next stays under the pointer from page to page", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.page.setViewportSize({ width: 1100, height: 900 })
  await galleryPage.goto("pagination")
  const next = galleryPage.demo.getByRole("button", { name: "Next page" }).first()
  const before = await boxOf(next)

  for (let page = 3; page <= 12; page++) {
    await next.click()
    await expect(galleryPage.demo.locator("output")).toContainText(`Orders ${page * 20 - 19} `)
    expect((await boxOf(next)).x).toBeCloseTo(before.x, 0)
  }
})

for (const [name, submit] of [
  ["textarea", "Send report"],
  ["password-input", "Save password"]
] as const) {
  test(`${name}: an error leaves the submit button where it is`, async ({ galleryPage }, testInfo) => {
    story.init(testInfo)
    await galleryPage.goto(name)
    const button = galleryPage.demo.getByRole("button", { name: submit })
    const before = await boxOf(button)
    await button.click()
    await expect(galleryPage.demo.locator("ui-field-error:visible")).toBeVisible()
    expect(await boxOf(button)).toEqual(before)
  })
}

for (const [name, part] of [
  ["animated-tooltip", "ui-tooltip-content"],
  ["tabs", "ui-tabs-panel:nth-of-type(2)"],
  ["questionnaire", "ui-questionnaire-question:nth-of-type(2)"]
] as const) {
  test(`${name}: closed parts stay closed before the script runs`, async ({ browser, baseURL }, testInfo) => {
    story.init(testInfo)
    const context = await browser.newContext({ baseURL: baseURL ?? "" })
    const page = await context.newPage()
    await page.route(/loader/, () => {})
    await page.goto(`gallery/${name}.html`, { waitUntil: "commit" })
    await expect(page.locator(part).first()).toBeAttached()
    await expect(page.locator(part).first()).toBeHidden()
    await context.close()
  })
}
