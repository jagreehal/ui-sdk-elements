import type { Locator } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { centerOf, drag, touch } from "../components/Pointer"
import { expect, test } from "../fixtures"

story.feature({
  title: "The gallery: data people move",
  narrative: "Each data component does what its page says, by pointer, by finger and by keyboard.",
  tags: ["gallery", "data"]
})

/** What the page hears from an element, by `detail.value`. */
const record = (element: Locator, type: string) =>
  element.evaluate((el, name) => {
    el.addEventListener(name, () => {
      el.dataset.heard = String(Number(el.dataset.heard ?? 0) + 1)
    })
  }, type)

test("gantt moves and resizes tasks by key, and refuses overlaps", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("gantt")
  const { demo } = galleryPage
  const task = (value: string) => demo.locator(`ui-gantt-task[value=${value}]`)
  const bar = (value: string) => task(value).locator("ui-gantt-bar > button")
  story.when("Design is moved a day later")
  await bar("design").press("ArrowRight")
  await expect(task("design")).toHaveAttribute("start", "2026-03-06")
  await expect(demo.getByText("Design runs 6 Mar to 21 Mar.")).toBeVisible()
  await expect(bar("design")).toHaveAccessibleName(/^Design, 6 ?[–-] ?21 Mar 2026$/)
  await bar("design").press("Shift+ArrowLeft")
  await expect(task("design")).toHaveAttribute("end", "2026-03-20")
  await expect(task("design").getByText("15 days")).toBeVisible()
  story.then("Build can't start before Design ends")
  await bar("build").press("ArrowLeft")
  await bar("build").press("ArrowLeft")
  await bar("build").press("ArrowLeft")
  await expect(demo.getByText("Build waits for Design, which ends on 20 Mar, so it stayed.")).toBeVisible()
  await expect(task("build")).toHaveAttribute("start", "2026-03-21")
  story.then("keys a task has no use for do nothing")
  await bar("copy").press("Delete")
  await bar("copy").press("ArrowDown")
  await expect(bar("copy")).toBeVisible()
  await expect(task("copy")).toHaveAttribute("start", "2026-04-01")
  story.then("the zoom changes a day's width, and a name brings its bar into view")
  await demo.getByRole("button", { name: "Day", exact: true }).click()
  await expect.poll(() => bar("launch").evaluate((el) => el.getBoundingClientRect().width)).toBe(7 * 28)
  await task("launch").locator("ui-gantt-name > button").click()
  await expect(bar("launch")).toBeInViewport({ ratio: 0.9 })
  await demo.getByRole("button", { name: "Quarter" }).click()
  await expect.poll(() => bar("launch").evaluate((el) => el.getBoundingClientRect().width)).toBe(28)
  await demo.getByRole("button", { name: "Month" }).click()
})

test("gantt drags: move, stretch, cancel, and a task that goes away", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("gantt")
  const { demo, page } = galleryPage
  const task = (value: string) => demo.locator(`ui-gantt-task[value=${value}]`)
  const bar = (value: string) => task(value).locator("ui-gantt-bar > button")
  story.when("a bar is dragged by three days of 8 pixels")
  await drag(page, await centerOf(bar("copy")), [24, 60])
  await page.mouse.up()
  await expect(task("copy")).toHaveAttribute("start", "2026-04-04")
  await expect(task("copy")).toHaveAttribute("end", "2026-04-21")
  story.then("its end can be stretched")
  await drag(page, await centerOf(task("copy").locator("[data-span-edge=end]")), [20, 0])
  await page.mouse.up()
  await expect(task("copy")).toHaveAttribute("start", "2026-04-04")
  await expect(task("copy")).toHaveAttribute("end", "2026-04-23")
  story.then("Escape puts it back")
  const before = await bar("copy").boundingBox()
  await drag(page, await centerOf(bar("copy")), [40, 0])
  await expect.poll(async () => (await bar("copy").boundingBox())!.x).toBeGreaterThan(before!.x)
  await page.keyboard.press("Escape")
  await page.mouse.up()
  await expect.poll(() => bar("copy").boundingBox()).toEqual(before)
  await expect(task("copy")).toHaveAttribute("start", "2026-04-04")
  story.when("a task is removed in the middle of its drag")
  await drag(page, await centerOf(bar("copy")), [40, 0])
  await task("copy").evaluate((el) => el.remove())
  await page.mouse.move(700, 500)
  await page.mouse.up()
  story.then("the drag ends, and the next one works")
  await expect(demo.getByText("Help pages runs 4 Apr to 23 Apr.")).toBeVisible()
  await expect(demo.locator("[data-dragging]")).toHaveCount(0)
  await drag(page, await centerOf(bar("design")), [-8, 0])
  await page.mouse.up()
  await expect(task("design")).toHaveAttribute("start", "2026-03-04")
  story.then("a task the page adds can be dragged too")
  await demo
    .locator("ui-gantt")
    .evaluate((el) =>
      el.insertAdjacentHTML(
        "beforeend",
        '<ui-gantt-task value="party" start="2026-03-10" end="2026-03-16">Party</ui-gantt-task>'
      )
    )
  await bar("party").press("ArrowRight")
  await expect(task("party")).toHaveAttribute("start", "2026-03-11")
})

test("kanban moves cards by key and by drag, and keeps a full column full", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("kanban")
  const { demo, page } = galleryPage
  const column = (name: string) => demo.getByRole("list", { name })
  const handle = (name: string) => demo.getByRole("button", { name: `Move ${name}` })
  story.when("a card is picked up, moved a column over and dropped by key")
  await handle("Write the docs").focus()
  await page.keyboard.press("Space")
  await expect(handle("Write the docs")).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  await expect(column("In progress").getByText("Write the docs")).toBeVisible()
  await expect(handle("Write the docs")).toBeFocused()
  await expect(demo.getByText("3 of 3")).toBeVisible()
  story.then("the full column refuses a fourth, dragged by its text")
  const text = demo.getByText("Set up CI", { exact: true })
  const from = await centerOf(text)
  const to = await centerOf(demo.getByText("Draw wireframes"))
  await drag(page, from, [to.x - from.x, to.y - from.y])
  await page.mouse.up()
  await expect(demo.getByText("In progress is full, so Set up CI stayed in Backlog.")).toBeVisible()
  await expect(column("Backlog").getByRole("listitem")).toHaveText(["Set up CI", "Build the library", "Add sign-in"])
  story.then("another column takes it")
  const done = await centerOf(demo.getByText("Talk to customers"))
  await drag(page, from, [done.x - from.x, done.y - from.y])
  await page.mouse.up()
  await expect(column("Done").getByRole("listitem")).toHaveCount(2)
  await expect(demo.getByText("Set up CI is in Done.")).toBeVisible()
  story.then("Escape puts a card back")
  await handle("Add sign-in").focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowUp")
  await expect(column("Backlog").getByRole("listitem").first()).toHaveText("Add sign-in")
  await page.keyboard.press("Escape")
  await expect(column("Backlog").getByRole("listitem")).toHaveText(["Build the library", "Add sign-in"])
  story.then("a card the page adds can move too")
  await column("Backlog").evaluate((el) =>
    el.insertAdjacentHTML(
      "beforeend",
      '<ui-kanban-item value="new"><ui-kanban-handle><button aria-label="Move New card">::</button></ui-kanban-handle>New card</ui-kanban-item>'
    )
  )
  await handle("New card").focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Space")
  await expect(column("Backlog").getByRole("listitem")).toHaveText([/Build/, /New card/, /Add sign-in/])
})

test("list reorders across groups, but shipped rows stay", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("list")
  const { demo, page } = galleryPage
  const group = (name: string) => demo.getByRole("list", { name })
  const text = (name: string) => demo.getByText(name, { exact: true })
  story.when("a row is dragged up a group")
  const from = await centerOf(text("Custom themes"))
  const to = await centerOf(text("Export to CSV"))
  await drag(page, from, [to.x - from.x, to.y - from.y])
  await page.mouse.up()
  await expect(group("Next").getByRole("listitem")).toHaveCount(3)
  await expect(group("Next").getByText("Custom themes")).toBeVisible()
  story.then("a shipped one is refused")
  const shipped = await centerOf(text("Passkey sign-in"))
  const later = await centerOf(text("Offline mode"))
  await drag(page, shipped, [later.x - shipped.x, later.y - shipped.y])
  await page.mouse.up()
  await expect(demo.getByText("Passkey sign-in has shipped, so it can't move to Later.")).toBeVisible()
  await expect(group("Shipped").getByRole("listitem")).toHaveCount(1)
  story.then("the keys reorder within a group")
  await demo.getByRole("button", { name: "Move Faster search" }).focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Space")
  await expect(group("Later").getByRole("listitem")).toHaveText(["Offline mode", "Faster search"])
  await expect(demo.getByText("Faster search is number 2 in Later.")).toBeVisible()
})

test("map zooms, pans and opens popups that Escape closes last", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("map")
  const { demo, page } = galleryPage
  const surface = demo.getByRole("region", { name: "Map of Port Ellery" })
  const marker = (name: string) => demo.getByRole("button", { name, exact: true })
  const popup = demo.getByRole("group")
  const zoom = () => surface.evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--map-zoom")))
  story.when("a walk is planned")

  for (const name of ["Tide Bakery", "Old Library", "Ferry Steps"]) {
    await marker(name).click()
    await popup.getByRole("button", { name: "Add to the walk" }).click()
  }

  await expect(demo.getByText("Walk: Tide Bakery, Old Library, Ferry Steps.")).toBeVisible()
  await marker("Glasshouse").click()
  await popup.getByRole("button", { name: "Add to the walk" }).click()
  await expect(demo.getByText("A walk has 3 stops at most. Take one off to add Glasshouse.")).toBeVisible()
  await marker("Lighthouse").click()
  await popup.getByRole("button", { name: "Add to the walk" }).click()
  await expect(demo.getByText("Lighthouse is closed, so it wasn't added.")).toBeVisible()
  await popup.getByRole("button", { name: "Close" }).click()
  await expect(popup).toHaveCount(0)
  await expect(marker("Lighthouse")).toBeFocused()
  story.then("Escape closes a menu and a combobox in a popup before the popup")
  await marker("Tide Bakery").click()
  await popup.getByRole("button", { name: "Take off the walk" }).click()
  await popup.evaluate((el) =>
    el.insertAdjacentHTML(
      "beforeend",
      `<ui-menu><ui-menu-trigger><button>More</button></ui-menu-trigger><ui-menu-content hidden><ui-menu-item value="share">Share</ui-menu-item></ui-menu-content></ui-menu>
       <ui-combobox><ui-combobox-input><input aria-label="Loaf"></ui-combobox-input>
       <ui-combobox-content hidden><ui-combobox-item value="rye">Rye</ui-combobox-item></ui-combobox-content></ui-combobox>`
    )
  )
  await page.waitForFunction(() => customElements.get("ui-combobox") && customElements.get("ui-menu"))
  await popup.getByRole("button", { name: "More" }).click()
  await expect(page.getByRole("menuitem", { name: "Share" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menuitem", { name: "Share" })).toBeHidden()
  await expect(popup).toBeVisible()
  await popup.getByRole("combobox", { name: "Loaf" }).press("ArrowDown")
  await expect(page.getByRole("option", { name: "Rye" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("option", { name: "Rye" })).toBeHidden()
  await expect(popup).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(popup).toHaveCount(0)
  await expect(marker("Tide Bakery")).toBeFocused()
  story.when("the buttons and keys zoom")
  await expect(demo.getByRole("button", { name: "Zoom out" })).toHaveAttribute("aria-disabled", "true")
  await demo.getByRole("button", { name: "Zoom in" }).click()
  await expect.poll(zoom).toBe(1.5)
  await surface.focus()
  await page.keyboard.press("0")
  await expect.poll(zoom).toBe(1)

  for (let press = 0; press < 5; press += 1) {
    await demo.getByRole("button", { name: "Zoom in" }).click()
  }

  await expect.poll(zoom).toBe(6)
  await expect(demo.getByRole("button", { name: "Zoom in" })).toHaveAttribute("aria-disabled", "true")
  await demo.getByRole("button", { name: "Zoom out" }).click()
  story.then("arrow keys and a drag pan, and never past the edge")
  await surface.focus()
  const x = () => surface.evaluate((el) => Number.parseFloat(getComputedStyle(el).getPropertyValue("--map-x")))
  const before = await x()
  await page.keyboard.press("ArrowRight")
  await expect.poll(x).toBeLessThan(before)
  const center = await centerOf(surface)
  const panned = await x()
  await drag(page, { x: center.x, y: center.y - 80 }, [60, 0])
  await page.mouse.up()
  await expect.poll(x).toBeCloseTo(panned + 60, 0)
  await page.keyboard.press("0")
  await expect.poll(x).toBe(0)
  story.then("a plain wheel is the page's, and a pinch zooms")
  await surface.hover()
  await page.keyboard.down("Control")
  await page.mouse.wheel(0, -200)
  await page.keyboard.up("Control")
  await expect.poll(zoom).toBeGreaterThan(1)
  const zoomed = await zoom()
  await page.mouse.wheel(0, 120)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  expect(await zoom()).toBe(zoomed)
})

test("map: a press on the drawing closes the popup", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("map")
  const { demo, page } = galleryPage
  await demo.getByRole("button", { name: "Old Library" }).click()
  await expect(demo.getByText("Reading room")).toBeVisible()
  const box = (await demo.getByRole("region", { name: "Map of Port Ellery" }).boundingBox())!
  await page.mouse.click(box.x + 60, box.y + 60)
  await expect(demo.getByText("Reading room")).toBeHidden()
})

test("pin list moves rows between its sections, three pins at most", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("pin-list")
  const { demo } = galleryPage
  const pin = (name: string) => demo.getByRole("button", { name: `Pin ${name}` })
  const pinned = demo.getByRole("list", { name: "Pinned" })
  await pin("Photos").click()
  await expect(pinned.getByRole("listitem")).toHaveText([/Inbox/, /Planner/, /Photos/])
  await expect(pin("Photos")).toHaveAttribute("aria-pressed", "true")
  await expect(pin("Photos")).toBeFocused()
  await pin("Files").click()
  await expect(demo.getByText("3 are pinned already. Unpin one to make room for Files.")).toBeVisible()
  await expect(pinned.getByRole("listitem")).toHaveCount(3)
  await pin("Inbox").press("Enter")
  await expect(pin("Inbox")).toBeFocused()
  await expect(demo.getByText("Inbox unpinned.")).toBeVisible()
  story.then("a row goes back to its own place")
  await expect(demo.getByRole("list", { name: "Everything else" }).getByRole("listitem")).toHaveText([
    /Inbox/,
    /Files/,
    /Handbook/
  ])
  await pin("Handbook").click()
  await demo.getByRole("button", { name: "Unpin all" }).click()
  await expect(pinned).toBeHidden()
  await expect(demo.getByRole("button", { name: "Unpin all" })).toBeDisabled()
  await pin("Planner").click()
  await expect(pinned.getByRole("listitem")).toHaveCount(1)
})

test("table sorts by amount, up, down and back", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("table")
  const { demo } = galleryPage
  const first = demo.locator("tbody tr").first()
  const amount = demo.getByRole("columnheader", { name: "Amount" })

  for (const [order, id] of [
    ["ascending", "A-1044"],
    ["descending", "A-1043"],
    ["none", "A-1042"]
  ] as const) {
    await amount.getByRole("button").click()
    await expect(amount).toHaveAttribute("aria-sort", order)
    await expect(first).toContainText(id)
  }
})

test("ticker writes each currency its own way, and the feed can pause", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await page.clock.install()
  await galleryPage.goto("ticker")
  const ticker = (symbol: string) => demo.locator(`ui-ticker[symbol=${symbol}]`)
  await expect(ticker("FJRD")).toHaveText(/^FJRD 1\.204,90\s€ \+0,75\s%$/)
  await expect(ticker("MESA")).toHaveText("MESA ₹1,02,845.75 -1.50%")
  await expect(ticker("NAMI")).toHaveText("NAMI ¥150 +0.20%")
  await expect(ticker("QUAY")).toContainText("$0.0824 0.00%")
  story.when("prices come in")
  await page.clock.runFor(2000)
  await expect(ticker("KELP")).toContainText("$69.84 +2.11%")
  story.then("they stop while paused")
  await demo.getByRole("button", { name: "Pause" }).click()
  await page.clock.runFor(6000)
  await expect(ticker("KELP")).toContainText("$69.84 +2.11%")
  await demo.getByRole("button", { name: "Resume" }).click()
  await page.clock.runFor(2000)
  await expect(ticker("KELP")).toContainText("$69.56 +1.70%")
})

test("kanban and list: a finger on the handle moves an item, and one on its text scrolls", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("kanban")
  const { demo, page } = galleryPage
  const finger = await touch(page)
  const handle = demo.getByRole("button", { name: "Move Set up CI" })
  const done = demo.getByRole("list", { name: "Done" })
  const from = await centerOf(handle)
  const to = await centerOf(demo.getByText("Talk to customers"))
  story.when("a card is pulled over by its handle")
  await finger.drag(from, [to.x - from.x, to.y - from.y])
  await expect(done.getByText("Set up CI")).toBeVisible()
  await finger.lift()
  await expect(demo.getByText("Set up CI is in Done.")).toBeVisible()
  story.then("nothing is left of the drag")
  await expect(page.locator("[data-drag-preview], [data-moving]")).toHaveCount(0)
  story.then("a finger on a card's text leaves it")
  await finger.drag(await centerOf(demo.getByText("Add sign-in")), [300, 0])
  await finger.lift()
  await expect(demo.getByRole("list", { name: "Backlog" }).getByText("Add sign-in")).toBeVisible()
  story.then("a list's row moves by its handle too")
  await galleryPage.goto("list")
  const row = await centerOf(demo.getByRole("button", { name: "Move Offline mode" }))
  const first = await centerOf(demo.getByRole("button", { name: "Move Invite links that expire" }))
  await finger.drag(row, [first.x - row.x, first.y - row.y - 10])
  await finger.lift()
  await expect(demo.getByText("Offline mode is number 1 in Next.")).toBeVisible()
})

test("kanban: Escape in a dialog puts the card back before it closes the dialog", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("kanban")
  const { demo, page } = galleryPage
  const board = page.locator("ui-kanban")
  await board.evaluate((el) => {
    el.insertAdjacentHTML(
      "beforebegin",
      `<ui-dialog><ui-dialog-trigger><button>Open the board</button></ui-dialog-trigger>
       <ui-dialog-content aria-label="Board" hidden></ui-dialog-content></ui-dialog>`
    )
    document.querySelector("ui-dialog-content")?.append(el)
  })
  await page.waitForFunction(() => customElements.get("ui-dialog"))
  await demo.getByRole("button", { name: "Open the board" }).click()
  const dialog = page.getByRole("dialog", { name: "Board" })
  await expect(dialog).toBeVisible()
  const backlog = dialog.getByRole("list", { name: "Backlog" }).getByRole("listitem")
  const names = ["Write the docs", "Set up CI", "Build the library", "Add sign-in"]
  await dialog.getByRole("button", { name: "Move Write the docs" }).focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowDown")
  await expect(backlog.first()).toHaveText("Set up CI")
  await page.keyboard.press("Escape")
  await expect(backlog).toHaveText(names)
  await expect(dialog).toBeVisible()
  await drag(page, await centerOf(dialog.getByText("Set up CI")), [0, 120])
  await expect(backlog.nth(1)).not.toHaveText("Set up CI")
  await page.keyboard.press("Escape")
  await page.mouse.up()
  await expect(backlog).toHaveText(names)
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})

test("kanban keeps up with a page that changes in the middle of a move", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("kanban")
  const { demo, page } = galleryPage
  const board = demo.locator("ui-kanban")
  const backlog = demo.getByRole("list", { name: "Backlog" })
  const handle = (name: string) => demo.getByRole("button", { name: `Move ${name}` })

  const value = () =>
    board.evaluate((el: HTMLElement & { api: { getValue(): Record<string, Array<string>> } }) => el.api.getValue())

  story.given("a page that writes nothing in the board when a card moves")

  await page.evaluate(() => {
    document.addEventListener(
      "valuechange",
      (event) => {
        event.stopPropagation()
      },
      { capture: true }
    )
  })

  story.when("a card arrives while another is held, which is then dropped")
  await handle("Write the docs").focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowDown")
  await backlog.evaluate((el) =>
    el.insertAdjacentHTML(
      "beforeend",
      '<ui-kanban-item value="new"><ui-kanban-handle><button aria-label="Move New card">::</button></ui-kanban-handle>New card</ui-kanban-item>'
    )
  )
  await expect(handle("New card")).toHaveAttribute("aria-pressed", "false")
  await page.keyboard.press("Space")
  await expect(backlog.getByRole("listitem").nth(1)).toHaveText("Write the docs")
  story.then("the board knows it")
  await expect.poll(value).toMatchObject({ backlog: ["ci", "docs", "library", "auth", "new"] })
  story.when("the board leaves the page in the middle of a drag, and comes back")
  await drag(page, await centerOf(demo.getByText("Set up CI", { exact: true })), [0, 90])
  await expect(backlog.getByRole("listitem").first()).not.toHaveText("Set up CI")
  await board.evaluate(async (el) => {
    const { parentElement, nextSibling } = el
    el.remove()
    await new Promise(requestAnimationFrame)
    parentElement?.insertBefore(el, nextSibling)
  })
  await page.mouse.up()
  story.then("the card is where it was, and nothing is left of the drag")
  await expect(backlog.getByRole("listitem").first()).toHaveText("Set up CI")
  await expect(page.locator("[data-drag-preview], [data-moving]")).toHaveCount(0)
})

test("gantt by finger, and no event for a task that ends up where it was", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("gantt")
  const { demo, page } = galleryPage
  const finger = await touch(page)
  const gantt = demo.locator("ui-gantt")
  const task = demo.locator("ui-gantt-task[value=copy]")
  const bar = task.locator("ui-gantt-bar > button")
  await record(gantt, "taskchange")
  story.when("a bar is dragged there and back, or by less than half a day")
  const at = await centerOf(bar)
  await drag(page, at, [40, 0])
  await page.mouse.move(at.x, at.y, { steps: 4 })
  await page.mouse.up()
  await drag(page, at, [3, 0])
  await page.mouse.up()
  await expect(demo.locator("[data-dragging]")).toHaveCount(0)
  story.then("the page hears nothing")
  await expect(gantt).not.toHaveAttribute("data-heard")
  story.then("a finger moves it and pulls its end, once each")
  await finger.drag(at, [24, 0])
  await finger.lift()
  await expect(task).toHaveAttribute("start", "2026-04-04")
  await finger.drag(await centerOf(task.locator("[data-span-edge=end]")), [20, 0])
  await finger.lift()
  await expect(task).toHaveAttribute("end", "2026-04-23")
  await expect(gantt).toHaveAttribute("data-heard", "2")
  story.then("a touch the browser takes back puts it back")
  await finger.send("touchStart", [await centerOf(bar)])
  const start = await centerOf(bar)
  await finger.send("touchMove", [{ x: start.x + 40, y: start.y }])
  await expect(bar).toHaveAttribute("data-dragging", "")
  await bar.evaluate((el) => {
    el.addEventListener("pointermove", (event) => {
      if (event instanceof PointerEvent) {
        el.dispatchEvent(new PointerEvent("pointercancel", { pointerId: event.pointerId, bubbles: true }))
      }
    })
  })
  await finger.send("touchMove", [{ x: start.x + 48, y: start.y }])
  await expect(demo.locator("[data-dragging]")).toHaveCount(0)
  await finger.lift()
  await expect(task).toHaveAttribute("start", "2026-04-04")
})

test("gantt follows a page that renames a task, changes its status or copies the chart", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("gantt")
  const { demo } = galleryPage
  const task = demo.locator("ui-gantt-task[value=design]")
  await expect(task.getByRole("button", { name: /^Design ?, done,/ })).toBeVisible()
  story.when("the status changes")
  await task.evaluate((el) => el.setAttribute("status", "active"))
  story.then("its name says so")
  await expect(task.getByRole("button", { name: /^Design ?, active,/ })).toBeVisible()
  story.when("the page writes a new name")
  await task.evaluate((el) => (el.textContent = "Sketches"))
  await expect(task.locator("ui-gantt-bar > button")).toHaveAccessibleName(/^Sketches, 5/)
  await expect(task.getByRole("button", { name: /^Sketches ?, active, 16 days/ })).toBeVisible()
  story.when("the chart is copied, as a router's cache does")
  await demo.locator("ui-gantt").evaluate((el) => el.replaceWith(el.cloneNode(true)))
  await expect(demo.locator("[data-slot=gantt-month]")).toHaveCount(4)
})

test("map by finger: one pans, two zoom, and a hidden map keeps its place", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("map")
  const { demo, page } = galleryPage
  const finger = await touch(page)
  const surface = demo.getByRole("region", { name: "Map of Port Ellery" })

  const read = (name: string) =>
    surface.evaluate((el, property) => Number.parseFloat(getComputedStyle(el).getPropertyValue(property)), name)

  const { x, y } = await centerOf(surface)
  story.when("two fingers part")
  await finger.send("touchStart", [{ x: x - 40, y: y - 90 }])
  await finger.send("touchStart", [
    { x: x - 40, y: y - 90 },
    { x: x + 40, y: y - 90 }
  ])
  await finger.send("touchMove", [
    { x: x - 80, y: y - 90 },
    { x: x + 80, y: y - 90 }
  ])
  await expect.poll(() => read("--map-zoom")).toBeCloseTo(2, 1)
  await finger.lift()
  story.then("one finger pans it, and the page doesn't scroll")
  const before = await read("--map-x")
  await finger.drag({ x, y: y - 90 }, [-50, -30])
  await finger.lift()
  await expect.poll(() => read("--map-x")).toBeCloseTo(before - 50, 0)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  story.when("the map is hidden, as in a tab, and shown again")
  const map = demo.locator("ui-map")
  await map.evaluate(async (el) => {
    const resized = () =>
      new Promise((done) => {
        new ResizeObserver((_entries, observer) => {
          // Once for what it is, and once for what it becomes.
          if ((el.clientWidth === 0) === (el.style.display === "none")) {
            observer.disconnect()
            requestAnimationFrame(done)
          }
        }).observe(el)
      })

    el.style.display = "none"
    await resized()
    el.style.display = ""
    await resized()
  })
  story.then("it shows the same place")
  await expect.poll(() => read("--map-x")).toBeCloseTo(before - 50, 0)
})

test("map: Escape in a field elsewhere leaves the focus there", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("map")
  const { demo, page } = galleryPage
  await demo
    .locator("ui-map")
    .evaluate((el) => el.insertAdjacentHTML("afterend", '<input aria-label="Search the town" />'))
  await demo.getByRole("button", { name: "Old Library" }).click()
  await expect(demo.getByText("Reading room")).toBeVisible()
  const field = demo.getByRole("textbox", { name: "Search the town" })
  await field.focus()
  await page.keyboard.press("Escape")
  await expect(demo.getByText("Reading room")).toBeHidden()
  await expect(field).toBeFocused()
})

test("pin list takes rows the page adds, and forgets those it removes", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("pin-list")
  const { demo } = galleryPage
  const pin = (name: string) => demo.getByRole("button", { name: `Pin ${name}` })
  const pinned = demo.getByRole("list", { name: "Pinned" }).getByRole("listitem")
  const rest = demo.getByRole("list", { name: "Everything else" }).getByRole("listitem")
  await demo.locator("ui-pin-list").evaluate((el) => {
    el.querySelector("[value=files]")?.remove()
    el.querySelector("ui-pin-list-group:not([pinned])")?.insertAdjacentHTML(
      "afterbegin",
      '<ui-pin-list-item value="wiki"><span data-slot="pin-list-text">Wiki</span> <ui-pin-list-toggle><button aria-label="Pin Wiki">P</button></ui-pin-list-toggle></ui-pin-list-item>'
    )
  })
  await expect(pin("Wiki")).toHaveAttribute("aria-pressed", "false")
  await pin("Inbox").click()
  await expect(rest).toHaveText([/Wiki/, /Inbox/, /Photos/, /Handbook/])
  await pin("Wiki").click()
  await expect(pinned).toHaveText([/Planner/, /Wiki/])
})

test("ticker slides in a new price only, and waits for one", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("ticker")
  const { demo, page } = galleryPage

  await demo.evaluate((el) => {
    el.insertAdjacentHTML(
      "beforeend",
      `<ui-ticker symbol="PIER" price="12" change="1" currency="">Loading</ui-ticker>
       <ui-ticker symbol="WAIT" price="">Loading</ui-ticker>`
    )
  })

  const pier = page.locator("ui-ticker[symbol=PIER]")
  await expect(pier).toHaveText("PIER $12.00 +1.00%")
  await expect(page.locator("ui-ticker[symbol=WAIT]")).toHaveText("Loading")
  story.when("the change changes, but not the price")

  const slides = await pier.evaluate(async (el) => {
    const price = () => el.querySelector("[data-slot=ticker-price]")?.getAnimations() ?? []
    await Promise.all(price().map(({ finished }) => finished))
    el.setAttribute("change", "2")
    const same = price().length
    el.setAttribute("price", "13")

    return [same, price().length]
  })

  story.then("only the new price slides in")
  await expect(pier).toHaveText("PIER $13.00 +2.00%")
  expect(slides).toEqual([0, 1])
})
