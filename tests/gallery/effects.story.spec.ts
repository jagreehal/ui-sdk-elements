import type { Locator } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { boxOf, running } from "../components/Pointer"
import { expect, test } from "../fixtures"

story.feature({
  title: "Effects and layout: what their controls do, and what holds still",
  narrative:
    "Decoration follows the pointer, the keyboard and the layout, stops when asked, and stays still for people who want less motion.",
  tags: ["gallery", "effects", "layout"]
})

/** Expects the highlight to lie over the item once it has settled. */
const covers = (group: Locator, name: string) =>
  expect
    .poll(async () => {
      const back = await boxOf(group.locator("[data-slot=motion-highlight-background][data-shown]"))
      const item = await boxOf(group.getByRole("button", { name }))

      return [back.x - item.x, back.y - item.y, back.width - item.width].every((gap) => Math.abs(gap) < 1)
    })
    .toBe(true)

test("animated-beam: joins its nodes, follows the layout, and the last source stays", async ({
  galleryPage
}, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("three sources that feed an assistant")
  await galleryPage.goto("animated-beam")
  const beams = demo.locator("ui-animated-beam").filter({ visible: true })
  const line = demo.locator("ui-animated-beam").last().locator("path").first()
  await expect(beams).toHaveCount(4)
  await expect(line).toHaveAttribute("d", /^M \d/)
  const wide = (await line.getAttribute("d")) ?? ""

  story.when("the page narrows, the line is drawn again")
  await page.setViewportSize({ width: 390, height: 800 })
  await expect(line).not.toHaveAttribute("d", wide)

  story.when("sources are disconnected")
  await demo.getByRole("button", { name: "Mail" }).click()
  await expect(beams).toHaveCount(3)
  await demo.getByRole("button", { name: "Calendar" }).click()
  await demo.getByRole("button", { name: "Files" }).click()
  story.then("the last one stays, and one can come back")
  await expect(demo.getByText("Files is the last source")).toBeVisible()
  await expect(beams).toHaveCount(2)
  await demo.getByRole("button", { name: "Mail" }).click()
  await expect(beams).toHaveCount(3)

  story.then("Pause holds the lights, and Play starts them")
  await demo.getByRole("button", { name: "Pause" }).click()
  await expect.poll(() => running(demo)).toBe(0)
  await demo.getByRole("button", { name: "Play" }).click()
  await expect.poll(() => running(demo)).toBeGreaterThan(0)

  story.then("a beam taken out and put back still follows its nodes")
  const narrow = (await line.getAttribute("d")) ?? ""
  await demo.evaluate((root) => {
    const beam = root.querySelector("ui-animated-beam:last-of-type")
    const parent = beam?.parentElement
    beam?.remove()

    if (beam) {
      parent?.append(beam)
    }
  })
  await page.setViewportSize({ width: 1100, height: 800 })
  await expect(line).not.toHaveAttribute("d", narrow)
})

test("animated-cursor: follows the pointer, marks controls and leaves", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("an area with its own cursor")
  await galleryPage.goto("animated-cursor")
  const area = demo.locator("ui-animated-cursor")
  const dot = demo.locator("[data-slot=animated-cursor-dot]")
  await expect(dot).toHaveCSS("opacity", "0")

  story.when("the pointer moves in")
  await area.hover({ position: { x: 40, y: 50 } })
  await expect(dot).toHaveCSS("opacity", "1")
  await expect(area).toHaveCSS("cursor", "none")
  story.then("the dot is centred on it")
  await expect
    .poll(async () => {
      const [outer, inner] = [await boxOf(area), await boxOf(dot)]

      return Math.hypot(inner.x + inner.width / 2 - outer.x - 40, inner.y + inner.height / 2 - outer.y - 50)
    })
    .toBeLessThan(2)

  story.then("it marks the button, whose press changes the label, and goes when the pointer does")
  await demo.getByRole("button", { name: "Save this series" }).click()
  await expect(area).toHaveAttribute("data-interactive")
  await expect(demo.getByRole("button", { pressed: true })).toBeVisible()
  await expect(demo.getByText("In your list")).toHaveCSS("opacity", "1")
  await page.mouse.move(0, 0)
  await expect(dot).toHaveCSS("opacity", "0")
  await expect(area).not.toHaveAttribute("data-interactive")
})

test("animated-testimonials: buttons, wrapping, keys and play", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("testimonials that play by themselves")
  await galleryPage.goto("animated-testimonials")
  const active = demo.locator("ui-carousel-item[data-active]")
  const portraits = demo.locator("[data-slot=animated-testimonials-portrait]")
  await expect(active).toContainText("Ines Varela")
  await expect(active).toContainText("We moved the berth schedule over in an afternoon.")
  await expect(demo.getByRole("button", { name: "Pause testimonials" })).toBeVisible()

  story.when("someone picks the next one")
  await demo.getByRole("button", { name: "Next testimonial" }).click()
  await expect(active).toContainText("Tomasz Bielak")
  story.then("its portrait comes to the front, and it stops moving by itself")
  await expect(portraits.nth(1)).toHaveAttribute("data-current")
  await expect(portraits.nth(0)).not.toHaveAttribute("data-current")
  await expect(demo.getByRole("button", { name: "Play testimonials" })).toBeVisible()

  story.then("the arrow keys page from the quote, and the ends meet")
  await demo.locator("ui-carousel-viewport").focus()
  await page.keyboard.press("ArrowRight")
  await expect(active).toContainText("Adaeze Nwosu")
  await page.keyboard.press("ArrowLeft")
  await expect(active).toContainText("Tomasz Bielak")
  await demo.getByRole("button", { name: "Previous testimonial" }).click()
  await expect(active).toContainText("Ines Varela")
  await demo.getByRole("button", { name: "Previous testimonial" }).click()
  await expect(active).toContainText("Adaeze Nwosu")
  await expect(portraits.nth(2)).toHaveAttribute("data-current")

  story.then("Play moves it on")
  await demo.getByRole("button", { name: "Play testimonials" }).click()
  await expect(demo.getByRole("button", { name: "Pause testimonials" })).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(active).toContainText("Ines Varela", { timeout: 15_000 })

  story.then("a quote with markup of its own keeps it")
  const quote = demo.locator("[data-slot=animated-testimonials-quote]").first()
  await demo.locator("ui-animated-testimonials").evaluate((root) => {
    const parent = root.parentElement
    root.remove()
    root
      .querySelector("[data-slot=animated-testimonials-quote]")
      ?.replaceChildren("Read ", new Range().createContextualFragment("<a href='#all'>all of it</a>"))
    parent?.append(root)
  })
  await expect(quote.getByRole("link", { name: "all of it", includeHidden: true })).toHaveCount(1)
})

test("animated-tooltip: hover swings, focus shows, Escape hides, two reviewers at most", async ({
  galleryPage
}, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("four people who could review")
  await galleryPage.goto("animated-tooltip")
  const noor = demo.getByRole("button", { name: "Noor Haddad" })
  const tip = page.getByRole("tooltip").filter({ hasText: "Accessibility" })
  await expect(tip).toBeHidden()

  story.when("the pointer is at one side of a face, the name leans that way")
  await noor.hover({ position: { x: 4, y: 20 } })
  await expect(tip).toBeVisible()
  await expect(demo.getByRole("listitem").first()).toHaveAttribute("style", /--animated-tooltip-x: ?-0\.[789]/)
  await page.mouse.move(0, 0)
  await expect(tip).toBeHidden()
  await expect(demo.getByRole("listitem").first()).not.toHaveAttribute("style", /--animated-tooltip-x/)

  story.when("the keyboard gets there")
  await noor.focus()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Shift+Tab")
  await expect(noor).toBeFocused()
  await expect(tip).toBeVisible()
  await expect(noor).toHaveAccessibleDescription("Noor Haddad Accessibility")
  await page.keyboard.press("Escape")
  await expect(tip).toBeHidden()

  story.then("two can be asked, a third is refused, and one can be let off")
  await page.keyboard.press("Enter")
  await expect(demo.getByText("Asked Noor Haddad for a review.")).toBeVisible()
  await demo.getByRole("button", { name: "Leo Marsh" }).click()
  await demo.getByRole("button", { name: "Sofia Lindqvist" }).click()
  await expect(demo.getByText("so Sofia Lindqvist wasn't asked.")).toBeVisible()
  await demo.getByRole("button", { name: "Wanjiru Kamau" }).click()
  await expect(demo.getByRole("button", { pressed: true })).toHaveCount(2)
  await noor.click()
  await expect(demo.getByText("Noor Haddad is no longer a reviewer.")).toBeVisible()
})

test("card-3d: tilts, levels, lifts for the keyboard, and two seats at most", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("a card on its stage")
  await galleryPage.goto("card-3d")
  const body = demo.locator("[data-slot=card-3d-body]")
  const layer = demo.locator("[data-slot=card-3d-item]").first()
  const flat = "matrix(1, 0, 0, 1, 0, 0)"
  await expect(body).toHaveCSS("transform", flat)
  story.when("the pointer is near a corner, it tilts and its layers rise")
  await body.hover({ position: { x: 20, y: 20 } })
  await expect(body).toHaveCSS("transform", /^matrix3d/)
  await expect(layer).toHaveCSS("transform", /^matrix3d.*, 40, 1\)$/)
  await page.mouse.move(0, 0)
  await expect(body).toHaveCSS("transform", flat)

  story.when("the keyboard is on it, only the layers rise")
  await demo.getByRole("button", { name: "Reserve a seat" }).focus()
  await page.keyboard.press("Enter")
  await expect(demo.getByText("1 seat reserved.")).toBeVisible()
  await expect(layer).toHaveCSS("transform", /^matrix3d/)
  await expect(body).toHaveCSS("transform", flat)
  await page.keyboard.press("Enter")
  await page.keyboard.press("Enter")
  await expect(demo.getByText("2 seats each, so that's your lot.")).toBeVisible()
  await demo.getByRole("button", { name: "Cancel" }).click()
  await expect(demo.getByText("No seats reserved yet.")).toBeVisible()
})

test("hello-effect: the button comes once the word is written, and writes it again", async ({
  galleryPage
}, testInfo) => {
  const { demo } = galleryPage
  story.init(testInfo)
  story.given("the pen is writing")
  await galleryPage.goto("hello-effect")
  const waiting = demo.locator("[inert]")
  const word = demo.getByRole("img", { name: "hello" })
  await expect(waiting).toHaveCount(1)
  story.then("the message comes when it lifts")
  await expect(waiting).toHaveCount(0, { timeout: 10_000 })
  await demo.getByRole("button", { name: "Write it again" }).click()
  await expect(waiting).toHaveCount(1)
  await expect.poll(() => running(word)).toBe(1)
  await expect(waiting).toHaveCount(0, { timeout: 10_000 })
})

test("marquee-3d: four columns fill the box, and the button stops them", async ({ galleryPage }, testInfo) => {
  const { demo } = galleryPage
  story.init(testInfo)
  story.given("a wall of twelve tiles")
  await galleryPage.goto("marquee-3d")
  const wall = demo.locator("ui-marquee-3d")
  await expect.poll(() => running(wall)).toBe(4)
  const [frame, pause] = [await boxOf(wall), await boxOf(demo.getByRole("button", { name: "Pause" }))]
  expect(pause.y + pause.height).toBeLessThanOrEqual(frame.y + frame.height + 1)
  story.when("it is paused")
  await demo.getByRole("button", { name: "Pause" }).click()
  await expect.poll(() => running(wall)).toBe(0)
  story.then("tiles cover the box at the start, the middle and the end of the loop")

  const uncovered = await wall.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    element.style.pointerEvents = "auto"

    for (const cover of element.parentElement?.querySelectorAll<HTMLElement>(":scope > :not(ui-marquee-3d)") ?? []) {
      cover.style.display = "none"
    }

    const missed: Array<string> = []

    for (const time of [0, 20_000, 39_999]) {
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.currentTime = time
      }

      for (const across of [0.2, 0.5, 0.8]) {
        for (const down of [0.2, 0.5, 0.8]) {
          const hit = document.elementFromPoint(x + width * across, y + height * down)

          // Between two tiles the column itself is hit.
          if (!hit?.closest("[data-slot=marquee-3d-wall] > div")) {
            missed.push(`${time}ms at ${across}, ${down}`)
          }
        }
      }
    }

    return missed
  })

  expect(uncovered).toEqual([])
  story.then("Play starts them again")
  await galleryPage.goto("marquee-3d")
  await demo.getByRole("button", { name: "Pause" }).click()
  await demo.getByRole("button", { name: "Play" }).click()
  await expect.poll(() => running(wall)).toBe(4)

  story.then("a tile added later joins its column")
  const late = wall.locator("[data-late]")
  await wall.evaluate((element) => {
    const tile = document.createElement("div")
    tile.dataset.late = ""
    element.append(tile)
  })
  await expect(wall.locator("[data-slot=marquee-3d-wall] > div:first-child > [data-late]")).toHaveCount(4)
  await expect(late).toHaveCount(4)
  await expect(wall.locator("[data-slot=marquee-3d-wall] > div")).toHaveCount(4)
})

test("motion-highlight: rests on the choice, follows pointer and keyboard", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("a range with a choice, and settings with none")
  await galleryPage.goto("motion-highlight")
  const range = demo.getByRole("group", { name: "Range" })
  const settings = demo.getByRole("group", { name: "Settings" })
  const shown = settings.locator("[data-shown]")
  await covers(range, "Week")
  await expect(shown).toHaveCount(0)

  story.when("another range is chosen")
  await range.getByRole("button", { name: "All time" }).click()
  await covers(range, "All time")
  story.when("the pointer passes over a setting")
  await settings.getByRole("button", { name: "Billing" }).hover()
  await covers(settings, "Billing")
  await page.mouse.move(0, 0)
  await expect(shown).toHaveCount(0)

  story.when("Tab moves through the settings")
  await range.getByRole("button", { name: "All time" }).focus()
  await page.keyboard.press("Tab")
  await covers(settings, "Profile")

  const changes = await settings.evaluateHandle((group) => {
    const seen = { count: 0 }
    const back = group.querySelector("[data-slot=motion-highlight-background]")

    if (back) {
      new MutationObserver((records) => {
        seen.count += records.length
      }).observe(back, { attributeFilter: ["data-shown"] })
    }

    return seen
  })

  await page.keyboard.press("Tab")
  await covers(settings, "Security")
  story.then("it slides from one to the next without hiding")
  expect(await changes.evaluate(({ count }) => count)).toBe(0)

  story.then("it comes back to the choice when the pointer and the focus leave")
  await page.keyboard.press("Enter")
  await expect(settings.getByRole("button", { name: "Security" })).toHaveAttribute("aria-pressed", "true")
  await settings.getByRole("button", { name: "Alerts" }).hover()
  await covers(settings, "Alerts")
  await page.mouse.move(0, 0)
  await covers(settings, "Security")

  story.then("it keeps to its item when the layout changes")
  await page.setViewportSize({ width: 390, height: 800 })
  await covers(settings, "Security")

  story.then("it's still there once the page draws its items again")
  await settings.evaluate((group) => {
    group.innerHTML = `<button data-motion-item>Profile</button><button data-motion-item aria-pressed="true">Billing</button>`
  })
  await covers(settings, "Billing")
})

test("pin-3d: focus shows the pin, and the card is one link", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("a card with a pin")
  await galleryPage.goto("pin-3d")
  const card = demo.locator("[data-slot=pin-3d-card]")
  const link = demo.getByRole("link", { name: "View the walk" })
  await expect(card).toHaveCSS("transform", "none")
  story.when("Tab reaches it")
  await page.getByRole("link", { name: "All components" }).focus()
  await page.keyboard.press("Tab")
  await expect(link).toBeFocused()
  story.then("it leans back, the pin shows, and Enter follows the link")
  await expect(card).toHaveCSS("transform", /^matrix3d/)
  await expect(demo.locator("[data-slot=pin-3d-pin]")).toHaveCSS("opacity", "1")
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/#coast-path$/)
})

test("float: reads the count and removes a member", async ({ galleryPage }, testInfo) => {
  const { demo } = galleryPage
  story.init(testInfo)
  story.given("a bell with a count, and three members")
  await galleryPage.goto("float")
  await demo.getByRole("button", { name: "Notifications, 12 unread" }).click()
  await expect(demo.getByRole("button", { name: "Notifications, 0 unread" })).toBeVisible()
  await expect(demo.getByText("9+")).toBeHidden()
  story.when("two leave, the focus goes to the note that says so")
  await demo.getByRole("button", { name: "Remove Freya" }).click()
  await expect(demo.getByText("Freya left the project.")).toBeFocused()
  await demo.getByRole("button", { name: "Remove Mateo" }).click()
  await expect(demo.getByRole("listitem")).toHaveCount(2)
  story.then("right to left, a float hangs off the other corner")
  await galleryPage.goto("float")
  await demo.evaluate((root) => root.setAttribute("dir", "rtl"))

  const [remove, member] = [
    demo.getByRole("button", { name: "Remove Freya" }),
    demo.getByText("Freya", { exact: true })
  ]

  await expect
    .poll(async () => {
      const [corner, box] = [await boxOf(remove), await boxOf(member)]

      return Math.abs(corner.x + corner.width / 2 - box.x)
    })
    .toBeLessThan(1)
})

test("frame: one form for both panels", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("a billing form with no address")
  await galleryPage.goto("frame")
  const email = demo.getByLabel("Send invoices to")
  await demo.getByRole("button", { name: "Save" }).click()
  await expect(demo.getByText("Not saved yet.")).toBeVisible()
  story.when("it has one, Save says where the invoices go")
  await email.fill("accounts@example.com")
  await page.keyboard.press("Enter")
  await expect(demo.getByText("Monthly invoices go to accounts@example.com.")).toBeVisible()
  await demo.getByRole("switch", { name: "Pay yearly" }).click()
  await demo.getByRole("button", { name: "Save" }).click()
  await expect(demo.getByText("Yearly invoices go to accounts@example.com.")).toBeVisible()
})

test("item: its button and its link", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("a digest in a list of items")
  await galleryPage.goto("item")
  await demo.getByRole("button", { name: "Pause" }).click()
  await expect(demo.getByText("Paused until you resume it.")).toBeVisible()
  await demo.getByRole("button", { name: "Resume" }).click()
  await expect(demo.getByText("Five long reads")).toBeVisible()
  story.then("the whole row is the link")
  await demo.getByRole("link", { name: "Your studio is verified" }).click()
  await expect(page).toHaveURL(/#verified$/)
})

test("direction: the arrow keys turn with the page", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("the same tabs in Arabic and in English")
  await galleryPage.goto("direction")
  await demo.getByRole("tab", { name: "كتب" }).click()
  await page.keyboard.press("ArrowLeft")
  await expect(demo.getByRole("tab", { name: "أفلام" })).toBeFocused()
  story.then("left goes on in one and back in the other")
  await demo.getByRole("tab", { name: "Films" }).click()
  await page.keyboard.press("ArrowLeft")
  await expect(demo.getByRole("tab", { name: "Books" })).toBeFocused()
  const [start, end] = [demo.getByRole("tab", { name: "كتب" }), demo.getByRole("tab", { name: "خرائط" })]
  expect((await boxOf(start)).x).toBeGreaterThan((await boxOf(end)).x)
})

test("resizable: drags, steps by key, keeps the minimum and shuts", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("chapters beside an outline over a draft")
  await galleryPage.goto("resizable")
  const handle = demo.getByRole("separator", { name: "Resize chapters" })
  const outline = demo.getByRole("separator", { name: "Resize outline" })
  const chapters = demo.locator("ui-resizable-panel").first()
  await handle.focus()
  await page.keyboard.press("ArrowRight")
  await expect(handle).toHaveAttribute("aria-valuenow", "45")
  await page.keyboard.press("End")
  await expect(handle).toHaveAttribute("aria-valuenow", "70")

  story.when("the line is dragged back")
  const box = await boxOf(handle)
  await page.mouse.move(box.x, box.y + 40)
  await page.mouse.down()
  await page.mouse.move(box.x - 100, box.y + 40, { steps: 5 })
  await page.mouse.up()
  await expect(handle).toHaveAttribute("aria-valuenow", /^(4|5)\d/)

  story.then("the button shuts the chapters and opens them")
  await demo.getByRole("button", { name: "Hide chapters" }).click()
  await expect(handle).toHaveAttribute("aria-valuenow", "0")
  await expect.poll(async () => (await boxOf(chapters)).width).toBeLessThan(2)
  await demo.getByRole("button", { name: "Show chapters" }).click()
  await expect.poll(async () => (await boxOf(chapters)).width).toBeGreaterThan(100)
  await expect(demo.getByRole("button", { name: "Hide chapters" })).toBeVisible()
  await outline.focus()
  await page.keyboard.press("ArrowUp")
  await expect(outline).toHaveAttribute("aria-valuenow", "35")
})

test("scroll-area: scrolls by key, and its scrollbars drag", async ({ galleryPage }, testInfo) => {
  const { demo, page } = galleryPage
  story.init(testInfo)
  story.given("a timetable longer than its box")
  await galleryPage.goto("scroll-area")
  const buses = demo.getByRole("region", { name: "Line 9 buses" })
  const paints = demo.getByRole("region", { name: "Paints" })
  const top = () => buses.evaluate((node) => node.scrollTop)
  await buses.focus()
  await page.keyboard.press("End")
  await expect.poll(top).toBeGreaterThan(200)
  await page.keyboard.press("Home")
  await expect.poll(top).toBe(0)

  story.when("its thumb is dragged")
  await buses.hover()
  await expect(demo.locator("ui-scroll-area-scrollbar").first()).toHaveCSS("opacity", "1")
  const down = await boxOf(demo.locator("ui-scroll-area-thumb").first())
  await page.mouse.move(down.x + down.width / 2, down.y + 10)
  await page.mouse.down()
  await page.mouse.move(down.x + down.width / 2, down.y + 60, { steps: 4 })
  await page.mouse.up()
  await expect.poll(top).toBeGreaterThan(80)

  story.then("the row across drags too")
  const across = await boxOf(demo.locator("ui-scroll-area-thumb").last())
  expect(across.height).toBeGreaterThan(4)
  await page.mouse.move(across.x + 20, across.y + across.height / 2)
  await page.mouse.down()
  await page.mouse.move(across.x + 90, across.y + across.height / 2, { steps: 4 })
  await page.mouse.up()
  await expect.poll(() => paints.evaluate((node) => node.scrollLeft)).toBeGreaterThan(80)
})

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } })

  test("nothing moves by itself, and nothing follows the pointer", async ({ galleryPage }, testInfo) => {
    const { demo } = galleryPage
    story.init(testInfo)
    story.given("someone who asked for less motion")

    for (const name of ["animated-beam", "marquee-3d", "pin-3d", "animated-testimonials", "hello-effect"]) {
      await galleryPage.goto(name)
      await expect.poll(() => running(demo), { message: name }).toBe(0)
    }

    story.then("the word is there at once, with its message")
    await expect(demo.getByRole("button", { name: "Write it again" })).toBeVisible()
    await expect(demo.locator("[inert]")).toHaveCount(0)

    story.then("testimonials wait for Play")
    await galleryPage.goto("animated-testimonials")
    await demo.getByRole("button", { name: "Play testimonials" }).click()
    await expect(demo.getByRole("button", { name: "Pause testimonials" })).toBeVisible()

    story.then("the highlight jumps, the card stays flat, and the system's pointer stays")
    await galleryPage.goto("motion-highlight")
    await expect(demo.locator("[data-shown]")).toHaveCSS("transition-property", "none")
    await galleryPage.goto("card-3d")
    await demo.locator("[data-slot=card-3d-body]").hover({ position: { x: 20, y: 20 } })
    await expect(demo.locator("ui-card-3d")).toHaveAttribute("style", /--card-3d-x/)
    await expect(demo.locator("[data-slot=card-3d-body]")).toHaveCSS("transform", "none")
    await galleryPage.goto("animated-cursor")
    await demo.locator("ui-animated-cursor").hover({ position: { x: 40, y: 50 } })
    await expect(demo.locator("ui-animated-cursor")).toHaveAttribute("data-active")
    await expect(demo.locator("ui-animated-cursor")).not.toHaveCSS("cursor", "none")
    await expect(demo.locator("[data-slot=animated-cursor-dot]")).toHaveCSS("opacity", "0")
  })
})
