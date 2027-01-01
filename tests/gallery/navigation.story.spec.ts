import { story } from "executable-stories-playwright"
import { centerOf } from "../components/Pointer"
import { expect, test } from "../fixtures"

story.feature({
  title: "The gallery: navigation",
  narrative: "Each navigation component does what its page says, by pointer and by keyboard.",
  tags: ["gallery", "navigation"]
})

test("bottom navigation opens sections, and its badge clears", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three unread alerts, and a profile that needs a sign-in")
  await galleryPage.goto("bottom-navigation")
  const { demo } = galleryPage
  await expect(demo.getByRole("tab", { name: "Profile" })).toBeDisabled()
  story.when("the alerts are opened")
  await demo.getByRole("tab", { name: "Alerts, 3 unread" }).click()
  await expect(demo.getByRole("tabpanel")).toContainText("Strong wind")
  story.then("they are read")
  await expect(demo.getByRole("tab", { name: "Alerts", exact: true })).toHaveText("Alerts")
  await demo.getByRole("tab", { name: "Search" }).click()
  await expect(demo.getByRole("tabpanel")).toContainText("Find a pier")
  story.then("signing in opens the profile")
  await demo.getByRole("tab", { name: "Home" }).click()
  await demo.getByRole("button", { name: "Sign in" }).click()
  await expect(demo.getByRole("tab", { name: "Home" })).toBeFocused()
  await demo.getByRole("tab", { name: "Profile" }).click()
  await expect(demo.getByRole("tabpanel")).toContainText("Four trips")
})

test("breadcrumb: the menu holds the levels between", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("breadcrumb")
  const { demo, page } = galleryPage
  await demo.getByRole("link", { name: "Birds" }).click()
  await expect(page).toHaveURL(/#birds$/)
  story.when("a level is chosen from the menu")
  await demo.getByRole("button", { name: "Show the levels between" }).click()
  await page.getByRole("menuitem", { name: "Coast" }).click()
  story.then("it opens")
  await expect(page).toHaveURL(/#coast$/)
})

test("dock grows near the pointer, and runs three apps at once", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("dock")
  const { demo, page } = galleryPage
  const app = (name: string) => demo.getByRole("button", { name })
  const width = (name: string) => app(name).evaluate((el) => el.getBoundingClientRect().width)
  story.when("the pointer rests on Photos")
  await app("Photos").hover()
  story.then("it grows most, and all shrink back once the pointer leaves")
  await expect.poll(() => width("Photos")).toBeGreaterThan(75)
  expect(await width("Files")).toBeLessThan(await width("Messages"))
  await page.mouse.move(0, 0)
  await expect.poll(() => width("Photos")).toBe(48)
  story.when("a fourth app is opened")
  await app("Messages").click()
  await app("Photos").click()
  await app("Maps").click()
  story.then("it is refused until one closes")
  await expect(demo.getByText("3 apps are open. Close one to open Maps.")).toBeVisible()
  await expect(app("Maps")).toHaveAttribute("aria-pressed", "false")
  await app("Files").click()
  await app("Maps").click()
  await expect(app("Maps")).toHaveAttribute("aria-pressed", "true")
  story.then("the arrow keys move along it")
  await app("Maps").press("ArrowRight")
  await expect(app("Calendar")).toBeFocused()
  await app("Calendar").press("Enter")
  await expect(demo.getByText("3 apps are open. Close one to open Calendar.")).toBeVisible()
})

test("dock grows the right buttons from right to left too", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("dock")
  const { demo, page } = galleryPage
  await page.evaluate(() => (document.documentElement.dir = "rtl"))
  const files = demo.getByRole("button", { name: "Files" })
  await files.hover()
  const width = () => files.evaluate((el) => el.getBoundingClientRect().width)
  await expect.poll(width).toBeGreaterThan(70)
})

test("limelight nav moves its light by click and by arrow key", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("limelight-nav")
  const { demo, page } = galleryPage
  const item = (name: string) => demo.getByRole("navigation", { name: "Main" }).getByRole("button", { name })

  for (const name of ["Search", "Alerts", "Profile", "Settings", "Home"]) {
    await item(name).click()
    await expect(item(name)).toHaveAttribute("aria-current", "page")
    await expect(demo.getByText(`The light is on ${name.toLowerCase()}.`)).toBeVisible()
  }

  await expect(demo.locator("[aria-current]")).toHaveCount(1)
  story.then("arrow keys move the focus, wrap, and follow the reading direction")
  await item("Home").press("ArrowLeft")
  await expect(item("Settings")).toBeFocused()
  await item("Settings").press("Home")
  await item("Home").press("End")
  await expect(item("Settings")).toBeFocused()
  await page.evaluate(() => (document.documentElement.dir = "rtl"))
  await item("Settings").press("ArrowRight")
  await expect(item("Profile")).toBeFocused()
  story.then("without a choice there is no light")
  await demo.locator("ui-limelight-nav").evaluate((el) => Object.assign(el, { value: null }))
  await expect(demo.locator("[aria-current]")).toHaveCount(0)
})

test("menu dock: a bar and a rail, each with its own keys", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("menu-dock")
  const { demo } = galleryPage
  const bar = demo.getByRole("navigation", { name: "Main" })
  const rail = demo.getByRole("navigation", { name: "Side pane" })

  for (const name of ["Tides", "Log", "Photos", "Crew"]) {
    await bar.getByRole("button", { name }).click()
    await expect(bar.getByRole("button", { name })).toHaveAttribute("aria-current", "page")
  }

  await rail.getByRole("button", { name: "Tides" }).press("ArrowDown")
  await rail.getByRole("button", { name: "Log" }).press("Enter")
  await expect(demo.getByText("Showing crew, with log beside it.")).toBeVisible()
  await rail.getByRole("button", { name: "Log" }).press("ArrowDown")
  await rail.getByRole("button", { name: "Routes" }).press("Space")
  await expect(demo.getByText("Showing crew, with routes beside it.")).toBeVisible()
  await rail.getByRole("button", { name: "Tides" }).click()
})

test("link overlay: the card is one link, and its buttons keep their clicks", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("link-overlay")
  const { demo, page } = galleryPage
  story.when("the buttons are pressed")
  const add = demo.getByRole("button", { name: "Add to basket" })
  await add.click()
  await add.click()
  await add.click()
  await expect(demo.getByText("Only 2 in stock, and you have both.")).toBeVisible()
  const save = demo.getByRole("button", { name: "Save Walnut lamp" })
  await save.click()
  await expect(save).toHaveAttribute("aria-pressed", "true")
  await save.click()
  await expect(demo.getByText("Removed from saved.")).toBeVisible()
  story.then("the link isn't followed, but a press anywhere else follows it")
  await expect(page).not.toHaveURL(/#/)
  const lamp = await centerOf(demo.locator("[data-slot=card] > svg"))
  await page.mouse.click(lamp.x, lamp.y)
  await expect(page).toHaveURL(/#walnut-lamp$/)
})

test("navigation menu opens panels, and Escape closes them", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("navigation-menu")
  const { demo, page } = galleryPage
  const visit = demo.getByRole("button", { name: "Visit" })
  await visit.click()
  await expect(demo.getByRole("link", { name: "Tickets" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(demo.getByRole("link", { name: "Tickets" })).toBeHidden()
  await demo.getByRole("button", { name: "Gardens" }).click()
  await demo.getByRole("link", { name: "Orchard" }).click()
  await expect(page).toHaveURL(/#orchard$/)
  await expect(demo.getByRole("link", { name: "Shop" })).toHaveAttribute("aria-current", "page")
})

test("pagination: both sets of buttons turn the same pages", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("pagination")
  const { demo } = galleryPage
  const numbers = demo.getByRole("navigation", { name: "Orders", exact: true })
  const arrows = demo.getByRole("navigation", { name: "Orders, arrows only" })
  const shown = demo.getByRole("status").first()
  await arrows.getByRole("button", { name: "Next page" }).click()
  await expect(shown).toHaveText("Orders 41 to 60 of 236")
  await expect(numbers.locator("[aria-current=page]")).toHaveText("3")
  await numbers.getByRole("button", { name: "12" }).click()
  await expect(shown).toHaveText("Orders 221 to 236 of 236")
  await expect(arrows.getByRole("button", { name: "Next page" })).toHaveAttribute("data-disabled", "")
  await numbers.getByRole("button", { name: "Previous page" }).click()
  await expect(shown).toHaveText("Orders 201 to 220 of 236")
  await arrows.getByRole("button", { name: "Previous page" }).click()
  await numbers.getByRole("button", { name: "Next page" }).click()
  await expect(shown).toHaveText("Orders 201 to 220 of 236")
})

test("sidebar opens pages and sections, and folds to icons", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("sidebar")
  const { demo, page } = galleryPage
  const trigger = demo.getByRole("button", { name: "Sidebar", exact: true })
  const section = (name: string) => demo.getByRole("button", { name, exact: true })
  const panel = demo.getByRole("complementary", { name: "Garden" })
  const width = () => panel.evaluate((el) => el.getBoundingClientRect().width)
  story.when("pages and sections are opened")
  await demo.getByRole("link", { name: "Resting" }).click()
  await expect(demo.getByText("Resting at Hill Street.")).toBeVisible()
  await section("Beds").click()
  await expect(demo.getByRole("link", { name: "Resting" })).toBeHidden()
  await section("Shed").click()
  await section("Guides").click()
  await demo.getByRole("link", { name: "Pests" }).click()
  await demo.getByRole("link", { name: "Seeds" }).click()
  await demo.getByRole("button", { name: "Garden: Hill Street" }).click()
  await page.getByRole("menuitem", { name: "Canal Side" }).click()
  await expect(demo.getByText("Seeds at Canal Side.")).toBeVisible()
  story.when("it is folded by its button and by key")
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await trigger.click()
  await expect(trigger).toHaveAttribute("aria-expanded", "false")
  await expect.poll(width).toBe(49)
  await expect(section("Shed")).toHaveAttribute("aria-expanded", "false")
  await page.keyboard.press("Control+b")
  await expect.poll(width).toBe(240)
  await expect(demo.getByRole("link", { name: "Seeds" })).toBeVisible()
  story.then("folded, an icon has a tooltip")
  await trigger.click()
  await expect.poll(width).toBe(49)
  await demo.getByRole("link", { name: "Settings" }).hover()
  await expect(page.getByRole("tooltip", { name: "Settings" })).toBeVisible()
  story.then("and a section's icon opens the sidebar at it")
  await section("Beds").click()
  await expect.poll(width).toBe(240)
  await expect(demo.getByRole("link", { name: "Resting" })).toBeVisible()
  await demo.getByRole("link", { name: "Messages" }).hover()
  await expect(page.getByRole("tooltip")).toHaveCount(0)
})

test("sidebar on a phone is a sheet, and Escape closes what's open in it first", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a phone, and a sheet that also holds a combobox")
  const { demo, page } = galleryPage
  await page.setViewportSize({ width: 390, height: 800 })
  await galleryPage.goto("sidebar")
  const trigger = demo.locator("ui-sidebar-trigger > button")
  const sheet = demo.getByRole("dialog", { name: "Garden" })
  await expect(demo.getByRole("link", { name: "Messages" })).toBeHidden()
  await page.locator("[data-slot=sidebar-header]").evaluate((header) =>
    header.insertAdjacentHTML(
      "beforeend",
      `<ui-combobox><ui-combobox-input><input aria-label="Find a bed"></ui-combobox-input>
       <ui-combobox-content hidden><ui-combobox-item value="kale">Kale</ui-combobox-item></ui-combobox-content></ui-combobox>`
    )
  )
  await page.waitForFunction(() => customElements.get("ui-combobox"))
  story.when("it opens")
  await trigger.click()
  await expect(sheet).toBeVisible()
  story.then("the focus is in it, and the page behind is out of reach")
  await expect(sheet.getByRole("button", { name: "Close the sidebar" })).toBeFocused()
  await expect(demo.locator("ui-sidebar-main")).toHaveAttribute("inert", "")
  story.then("Escape closes a menu first, then a combobox, and only then the sheet")
  await sheet.getByRole("button", { name: /^Garden:/ }).click()
  await expect(page.getByRole("menu")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu")).toBeHidden()
  await expect(sheet).toBeVisible()
  await sheet.getByRole("combobox", { name: "Find a bed" }).press("ArrowDown")
  await expect(page.getByRole("option", { name: "Kale" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("option", { name: "Kale" })).toBeHidden()
  await expect(sheet).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  await expect(trigger).toBeFocused()
  story.then("a page, the close button and a press outside put it away too")
  await trigger.click()
  await sheet.getByRole("link", { name: "Settings" }).click()
  await expect(sheet).toBeHidden()
  await expect(demo.getByText("Settings at Hill Street.")).toBeVisible()
  await trigger.click()
  await sheet.getByRole("button", { name: "Close the sidebar" }).click()
  await expect(sheet).toBeHidden()
  await trigger.click()
  await expect(sheet).toBeVisible()
  const frame = (await demo.locator("ui-sidebar").boundingBox())!
  await page.mouse.click(frame.x + frame.width - 10, frame.y + 200)
  await expect(sheet).toBeHidden()
})

test("sidebar tells the page whether it's open, on a phone too", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await page.setViewportSize({ width: 390, height: 800 })
  await galleryPage.goto("sidebar")
  const sheet = demo.getByRole("dialog", { name: "Garden" })
  const isOpen = () => demo.locator("ui-sidebar").evaluate((el: HTMLElement & { open: boolean }) => el.open)
  expect(await isOpen()).toBe(false)
  await demo.locator("ui-sidebar-trigger > button").click()
  await expect(sheet).toBeVisible()
  expect(await isOpen()).toBe(true)
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  expect(await isOpen()).toBe(false)
  story.then("on a wide screen it's the side panel's answer again")
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect.poll(isOpen).toBe(true)
})

test("skip nav shows on focus, and jumps past the menu", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("skip-nav")
  const { demo, page } = galleryPage
  const link = demo.getByRole("link", { name: "Skip to content" })
  const width = () => link.evaluate((el) => el.getBoundingClientRect().width)
  expect(await width()).toBe(1)
  await page.getByRole("link", { name: "All components" }).focus()
  await page.keyboard.press("Tab")
  await expect(link).toBeFocused()
  expect(await width()).toBeGreaterThan(60)
  await page.keyboard.press("Enter")
  await expect(demo.locator("#skip-content")).toBeFocused()
})

test("steps: no going on without a crossing, and a booking stays as it is", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("steps")
  const { demo } = galleryPage
  const button = (name: string | RegExp) => demo.getByRole("button", { name, exact: true })
  const ferry = demo.locator("#ferry")
  const next = ferry.locator("ui-stepper-next > button")
  const fewer = button("One person fewer")
  const more = button("One person more")
  story.when("nothing is picked")
  await next.click()
  await expect(demo.getByText("First pick a crossing.")).toBeVisible()
  await expect(button("11:40")).toBeVisible()
  story.when("a crossing is")

  for (const time of ["08:15", "17:05", "11:40"]) {
    await button(time).click()
  }

  await expect(demo.getByText("The 11:40 boat has room.")).toBeVisible()
  await next.click()
  await fewer.click()
  await fewer.click()
  await expect(demo.getByText("Someone has to go.")).toBeVisible()

  for (let people = 1; people <= 6; people += 1) {
    await more.click()
  }

  await expect(demo.getByText("Six people at most in one booking.")).toBeVisible()
  await next.click()
  await ferry.locator("ui-stepper-previous > button").click()
  await expect(demo.getByText("6 people")).toBeVisible()
  await next.click()
  await button("Pay $84").click()
  story.then("the booking can't be walked back into")
  await ferry.locator("ui-stepper-item[value=crossing] button").click()
  await expect(demo.getByText("Booked. See you at the pier before 11:40.")).toBeVisible()
  await button("Book another").click()
  await expect(button("11:40")).toHaveAttribute("aria-pressed", "false")
  await expect(demo.getByText("Pick a crossing to go on.")).toBeVisible()
  story.then("the steps down the side show their own content")
  const day = demo.getByLabel("Your day")
  await day.locator("ui-stepper-item[value=swim] button").click()
  await expect(demo.getByText("The bay is shallow until noon.")).toBeVisible()
  await day.locator("ui-stepper-item[value=pack] button").click()
  await expect(demo.getByText("A jumper, a flask and a towel.")).toBeVisible()
})

test("tabs: a refused tab, and a set down the side", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("tabs")
  const { demo } = galleryPage
  const tab = (name: string) => demo.getByRole("tab", { name })
  await tab("Traffic").click()
  await expect(demo.getByText("1,204 visits since Monday")).toBeVisible()
  await expect(tab("Billing")).toBeDisabled()
  await demo.getByRole("button", { name: "Become the owner" }).click()
  await tab("Billing").click()
  await expect(demo.getByText("The Team plan renews")).toBeVisible()
  await demo.getByRole("button", { name: "Give it away" }).click()
  await expect(tab("Overview")).toHaveAttribute("aria-selected", "true")
  await tab("Week").press("ArrowDown")
  await expect(demo.getByText("4,870 visits this month")).toBeVisible()
  await tab("Week").click()
  await expect(demo.getByText("1,204 visits this week")).toBeVisible()
})

test("table of contents marks what's on screen, and scrolls its own box", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("toc")
  const { demo, page } = galleryPage
  const link = (name: string) => demo.getByRole("navigation", { name: "On this page" }).getByRole("link", { name })
  const box = demo.getByRole("region", { name: "Recipe" })
  await expect(link("Wake the starter")).toHaveAttribute("aria-current", "location")
  story.when("a heading further down is chosen")

  for (const name of ["Mix the dough", "Fold, don't knead", "Let it rest", "Bake it", "Keep it"]) {
    await link(name).click()
    await expect(demo.getByRole("heading", { name })).toBeFocused()
    await expect(link(name)).toHaveAttribute("data-active", "")
  }

  story.then("the recipe scrolls to it, and the page stays where it is")
  await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBeGreaterThan(200)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await expect(page).not.toHaveURL(/#/)
  await box.evaluate((el) => el.scrollTo(0, 0))
  await expect(link("Wake the starter")).toHaveAttribute("aria-current", "location")
  story.then("the arrow keys move along the links")
  await link("Wake the starter").press("ArrowUp")
  await expect(link("Keep it")).toBeFocused()
  await link("Keep it").press("Home")
  await link("Wake the starter").press("ArrowDown")
  await expect(link("Mix the dough")).toBeFocused()
})

for (const [scroller, style] of [
  ["the window", ""],
  ["the window, with overflow on the body", "body { overflow-y: auto }"],
  ["the body itself", "html { height: 100%; overflow: hidden } body { height: 100vh; overflow-y: auto }"]
] as const) {
  test(`table of contents scrolls ${scroller}`, async ({ galleryPage }, testInfo) => {
    story.init(testInfo)
    story.given(`a page where ${scroller} scrolls`)
    const { demo, page } = galleryPage
    await galleryPage.goto("toc")
    const heading = demo.getByRole("heading", { name: "Bake it" })
    await page.addStyleTag({
      content: `${style} [aria-label=Recipe] { height: auto !important } .gallery::after { content: ""; display: block; height: 100rem }`
    })
    const link = demo.getByRole("link", { name: "Bake it" })
    await link.click()
    story.then("the heading comes to the top, below its margin, and is marked")
    await expect.poll(() => heading.evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(16)
    await expect(link).toHaveAttribute("aria-current", "location")
  })
}

test("menu dock: arrow keys pass a disabled item", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("menu-dock")
  const bar = galleryPage.demo.getByRole("navigation", { name: "Main" })
  await bar.getByRole("button", { name: "Log" }).evaluate((el) => el.toggleAttribute("disabled", true))
  await bar.getByRole("button", { name: "Tides" }).press("ArrowRight")
  await expect(bar.getByRole("button", { name: "Photos" })).toBeFocused()
  await bar.getByRole("button", { name: "Photos" }).press("ArrowLeft")
  await expect(bar.getByRole("button", { name: "Tides" })).toBeFocused()
})

test("table of contents works with a percent sign in a link", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("toc")
  const { demo } = galleryPage
  await demo.getByRole("heading", { name: "Bake it" }).evaluate((el) => (el.id = "bake-100%"))
  await demo.getByRole("link", { name: "Bake it" }).evaluate((el) => el.setAttribute("href", "#bake-100%"))
  await demo.getByRole("link", { name: "Bake it" }).click()
  await expect(demo.getByRole("heading", { name: "Bake it" })).toBeFocused()
  await expect(demo.getByRole("link", { name: "Bake it" })).toHaveAttribute("data-active", "")
})

test("sidebar leaves Ctrl+B to an editor, where it makes text bold", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("sidebar")
  const { demo } = galleryPage
  await demo
    .locator("ui-sidebar-main")
    .evaluate((el) =>
      el.insertAdjacentHTML("beforeend", '<p contenteditable aria-label="Notes" role="textbox">Kale</p>')
    )
  await demo.getByRole("textbox", { name: "Notes" }).press("Control+b")
  const trigger = demo.getByRole("button", { name: "Sidebar", exact: true })
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await trigger.press("Control+b")
  await expect(trigger).toHaveAttribute("aria-expanded", "false")
})
