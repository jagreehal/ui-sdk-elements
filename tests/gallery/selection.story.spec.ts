import type { Locator } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { expect, test } from "../fixtures"

story.feature({
  title: "The gallery: choosing options and dates",
  narrative: "Each selection and date component does what its page says, by pointer and by keyboard.",
  tags: ["gallery", "selection", "dates"]
})

const day = (within: Locator, date: string) => within.locator(`[data-value="${date}"]`)

test("autocomplete suggests, and keeps text that matches nothing", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a field with ten herbs to suggest")
  await galleryPage.goto("autocomplete")
  const { page, demo } = galleryPage
  const herb = demo.getByRole("combobox", { name: "Herb to plant" })
  const unknown = page.getByRole("status").filter({ hasText: "Not one we know" })
  story.when("“ch” is typed and the first suggestion is chosen by key")
  await herb.pressSequentially("ch")
  await expect(page.getByRole("option")).toHaveText(["Chervil", "Chives"])
  await herb.press("ArrowDown")
  await herb.press("Enter")
  await expect(herb).toHaveValue("Chervil")
  story.then("a herb nobody listed is still a fine answer")
  await herb.fill("Shiso")
  await expect(unknown).toBeVisible()
  await herb.press("Escape")
  await expect(unknown).toBeHidden()
  await expect(herb).toHaveValue("Shiso")
})

test("a parent checkbox ticks its group, and shows when only some are ticked", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("one topping of three")
  await galleryPage.goto("checkbox")
  const box = (name: string) => galleryPage.demo.getByRole("checkbox", { name })
  await expect(box("Every topping")).toHaveAttribute("aria-checked", "mixed")
  story.when("the parent is pressed")
  await box("Every topping").click()
  story.then("it ticks them all, then none")

  for (const name of ["Olives", "Peppers", "Mushrooms"]) {
    await expect(box(name)).toBeChecked()
  }

  await box("Every topping").click()
  await expect(box("Olives")).not.toBeChecked()
  await box("Peppers").press("Space")
  await expect(box("Peppers")).toBeChecked()
  await expect(box("Every topping")).toHaveAttribute("aria-checked", "mixed")
  story.then("a label ticks its box")
  await galleryPage.demo.getByText("I have no nut allergy").click()
  await expect(box("I have no nut allergy")).toBeChecked()
})

test("combobox filters, and stops at two reviewers", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("an author to choose and one reviewer chosen")
  await galleryPage.goto("combobox")
  const { page, demo } = galleryPage
  const author = demo.getByRole("combobox", { name: "Author" })
  const reviewers = demo.getByRole("combobox", { name: "Reviewers" })
  // One list may still be fading out when the other opens.
  const option = (list: string, name: string) => page.getByRole("listbox", { name: list }).getByRole("option", { name })

  story.when("the author is filtered, then chosen")
  await author.fill("zz")
  await expect(page.getByText("Nobody by that name.").filter({ visible: true })).toBeVisible()
  await author.fill("bra")
  await expect(option("Author", "Amara Diallo")).toBeHidden()
  await option("Author", "Bram Visser").click()
  await expect(author).toHaveValue("Bram Visser")
  await demo.getByRole("button", { name: "Show people" }).click()
  await option("Author", "Dario Conti").click()
  await expect(author).toHaveValue("Dario Conti")

  story.when("a second reviewer is added")
  await reviewers.fill("chi")
  await option("Reviewers", "Chiyo Tanabe").click()
  await expect(demo.getByRole("button", { name: "Remove Chiyo Tanabe" })).toBeVisible()
  story.then("a third can't be, until one is removed")
  await expect(option("Reviewers", "Amara Diallo")).toBeDisabled()
  await page.keyboard.press("Escape")
  await demo.getByRole("button", { name: "Remove Elin Berg" }).click()
  await expect(demo.getByRole("button", { name: "Remove Elin Berg" })).toHaveCount(0)
  await reviewers.focus()
  await reviewers.press("Backspace")
  await expect(demo.getByRole("button", { name: "Remove Chiyo Tanabe" })).toHaveCount(0)
})

test("listbox takes several, by pointer and key, across groups", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("Porto is chosen")
  await galleryPage.goto("listbox")
  const place = (name: string) => galleryPage.demo.getByRole("option", { name })
  await expect(place("Porto")).toHaveAttribute("aria-selected", "true")
  story.when("Tallinn is pressed and the arrows go on into the next group")
  await place("Tallinn").click()
  await place("Tallinn").press("ArrowDown")
  await expect(place("Graz")).toBeFocused()
  await place("Graz").press("Space")
  story.then("all three are chosen, and a press takes one back")
  await expect(galleryPage.demo.getByRole("option", { selected: true })).toHaveText(["Porto", "Tallinn", "Graz"])
  await place("Porto").click()
  await expect(place("Porto")).toHaveAttribute("aria-selected", "false")
})

test("radio group: the arrows move the choice", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("Courier is chosen")
  await galleryPage.goto("radio-group")
  const radio = (name: string) => galleryPage.demo.getByRole("radio", { name })
  await expect(radio("Courier")).toBeChecked()
  story.when("the down arrow is pressed")
  await radio("Courier").press("ArrowDown")
  story.then("Post is focused and chosen, and only Post")
  await expect(radio("Post")).toBeFocused()
  await expect(radio("Post")).toBeChecked()
  await expect(radio("Courier")).not.toBeChecked()
  await radio("Post").press("ArrowUp")
  await expect(radio("Courier")).toBeChecked()
  await galleryPage.demo.getByText("Collect from the shop").click()
  await expect(radio("Collect")).toBeChecked()
})

test("rating takes halves by key, and an average can't be changed", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("an average of 4.3 and no score yet")
  await galleryPage.goto("rating")
  const { demo } = galleryPage
  await expect(demo.getByRole("img", { name: "Rated 4.3 out of 5" })).toBeVisible()
  const rating = demo.getByRole("radiogroup", { name: "How was yours?" })
  const score = (name: string) => rating.getByRole("radio", { name, exact: true })
  story.when("the fourth star is pressed, then the left arrow")
  await score("4 stars").click()
  await expect(score("4 stars")).toBeChecked()
  await score("4 stars").press("ArrowLeft")
  story.then("the score is three and a half")
  await expect(score("3.5 stars")).toBeChecked()
})

test("segment group slides its highlight to the choice", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a View and an Order")
  await galleryPage.goto("segment-group")

  for (const [name, from, to] of [
    ["View", "List", "Grid"],
    ["Order", "Newest", "Oldest"]
  ] as const) {
    const group = galleryPage.demo.getByRole("radiogroup", { name })
    const target = group.getByRole("radio", { name: to })
    story.when(`${name} moves from ${from} to ${to}, by key`)
    await group.getByRole("radio", { name: from }).press("ArrowRight")
    await expect(target).toBeChecked()
    story.then("the highlight ends up on it")
    await expect
      .poll(async () => {
        const mark = await group.locator("ui-segmented-control-indicator").boundingBox()
        const item = await target.boundingBox()

        return Math.abs((mark?.x ?? 0) - (item?.x ?? 99)) < 1
      })
      .toBe(true)
  }

  await galleryPage.demo.getByRole("radio", { name: "Map" }).click()
  await expect(galleryPage.demo.getByRole("radio", { name: "Map" })).toBeChecked()
})

test("select chooses, and skips a full slot", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("no slot is chosen")
  await galleryPage.goto("select")
  const { page, demo } = galleryPage
  const trigger = demo.getByRole("combobox", { name: "Delivery slot" })
  await expect(trigger).toHaveText("Pick a slot")
  await trigger.click()
  await expect(page.getByRole("option", { name: "Monday evening" })).toBeDisabled()
  await page.getByRole("option", { name: "Monday morning" }).click()
  await expect(trigger).toHaveText("Monday morning")
  await expect(page.getByRole("listbox")).toBeHidden()
  story.when("the list is opened by key and the down arrow pressed")
  await trigger.press("ArrowDown")
  await expect(page.getByRole("option", { name: "Monday morning" })).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  story.then("the full slot was passed over, and focus is back on the button")
  await expect(trigger).toHaveText("Tuesday morning")
  await expect(trigger).toBeFocused()
})

test("a switch turns from its label and by key, unless disabled", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("three settings")
  await galleryPage.goto("switch")
  const { demo } = galleryPage
  const flight = demo.getByRole("switch", { name: "Flight mode" })
  const hotspot = demo.getByRole("switch", { name: "Hotspot" })
  await demo.getByText("Flight mode").click()
  await expect(flight).toBeChecked()
  await expect(hotspot).toBeChecked()
  await hotspot.press("Space")
  await expect(hotspot).not.toBeChecked()
  story.then("the one with no SIM stays off")
  await demo.getByText("Mobile data").click({ force: true })
  await expect(demo.getByRole("switch", { name: "Mobile data" })).toBeDisabled()
  await expect(demo.getByRole("switch", { name: "Mobile data" })).not.toBeChecked()
})

test("toggles stay pressed, each on its own", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("one recipe is kept")
  await galleryPage.goto("toggle")
  const recipe = (name: string) => galleryPage.demo.getByRole("button", { name })
  await recipe("Plum tart").press("Space")
  await recipe("Rye bread").click()

  for (const name of ["Lentil soup", "Plum tart", "Rye bread"]) {
    await expect(recipe(name)).toHaveAttribute("aria-pressed", "true")
  }

  await recipe("Lentil soup").click()
  story.then("a second press lets it go")
  await expect(recipe("Lentil soup")).toHaveAttribute("aria-pressed", "false")
})

test("toggle group takes several styles but always one alignment", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("Bold and Left are pressed")
  await galleryPage.goto("toggle-group")
  const toggle = (name: string) => galleryPage.demo.getByRole("button", { name })
  await toggle("Bold").press("ArrowRight")
  await expect(toggle("Italic")).toBeFocused()
  await toggle("Italic").press("Space")
  await toggle("Underline").click()

  for (const name of ["Bold", "Italic", "Underline"]) {
    await expect(toggle(name)).toHaveAttribute("aria-pressed", "true")
  }

  story.when("Right is pressed twice")
  await toggle("Center").click()
  await toggle("Right").click()
  await toggle("Right").click()
  story.then("it stays, and Left gave way")
  await expect(toggle("Right")).toHaveAttribute("aria-pressed", "true")
  await expect(toggle("Left")).toHaveAttribute("aria-pressed", "false")
  await expect(toggle("Center")).toHaveAttribute("aria-pressed", "false")
})

test("calendar refuses booked days and long stays", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a visit on 18 March, and three booked days")
  await galleryPage.goto("calendar")
  const visit = galleryPage.demo.locator("ui-calendar").first()
  await day(visit, "2026-03-20").click()
  await expect(day(visit, "2026-03-20")).toHaveAttribute("aria-selected", "true")
  await expect(day(visit, "2026-03-24")).toBeDisabled()
  await day(visit, "2026-03-24").dispatchEvent("click")
  await expect(day(visit, "2026-03-24")).toHaveAttribute("aria-selected", "false")
  await day(visit, "2026-03-20").press("ArrowLeft")
  await galleryPage.page.keyboard.press("Enter")
  await expect(day(visit, "2026-03-19")).toHaveAttribute("aria-selected", "true")

  story.when("the months are turned by menu and by arrow")
  await visit.getByRole("combobox").first().selectOption({ label: "June" })
  await expect(day(visit, "2026-06-10")).toBeVisible()
  await visit.getByRole("combobox").last().selectOption("2027")
  await expect(day(visit, "2027-06-10")).toBeVisible()
  await visit.getByRole("button", { name: "Previous month" }).click()
  await expect(day(visit, "2027-05-13")).toBeVisible()
  await visit.getByRole("button", { name: "Next month" }).click()
  await expect(day(visit, "2027-06-10")).toBeVisible()

  story.when("a stay is started on 3 March")
  const stay = galleryPage.demo.locator("ui-calendar").last()
  await day(stay, "2026-03-03").click()
  story.then("the 28th is too far to end it, and the 10th is as long as it gets")
  await day(stay, "2026-03-28").dispatchEvent("click")
  await expect(day(stay, "2026-03-28")).toHaveAttribute("aria-selected", "false")
  await day(stay, "2026-03-10").click()
  await expect(stay.locator("[data-selected]")).toHaveCount(8)
  await stay.getByRole("button", { name: "Next month" }).click()
  await expect(stay.getByRole("heading", { name: "April 2026" })).toBeVisible()
  await stay.getByRole("button", { name: "Previous month" }).click()
  await expect(stay.getByRole("heading", { name: "March 2026" })).toBeVisible()
})

test("date input steps a part, marks a date out of range, and types in the reader's order", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  story.given("a contract that starts on 16 March and has to start by 2 April")
  await galleryPage.goto("date-input")
  const { page, demo } = galleryPage
  const starts = demo.getByRole("group", { name: "Contract starts" })
  await starts.getByRole("spinbutton", { name: "day" }).press("ArrowUp")
  await expect(starts).toHaveJSProperty("value", "2026-03-17")
  await expect(starts).not.toHaveAttribute("data-invalid")
  story.when("the month moves on to April 17")
  await starts.getByRole("spinbutton", { name: "month" }).press("ArrowUp")
  story.then("the field says it's invalid")
  await expect(starts).toHaveAttribute("data-invalid")
  story.when("a German date and time is typed, day first")
  const reminder = demo.getByRole("group", { name: "Reminder, in German" })
  await reminder.getByRole("spinbutton").first().click()
  await page.keyboard.type("050420260930")
  await expect(reminder).toHaveJSProperty("value", "2026-04-05T09:30")
})

test("date picker picks, closes, and takes a typed date", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("today is 14 October 2026, and nothing is due before it")
  await galleryPage.goto("date-picker")
  const { page, demo } = galleryPage
  const due = demo.getByRole("textbox", { name: "Due date" })
  const buttons = demo.locator("button[aria-haspopup=dialog]")
  const month = page.getByRole("dialog", { name: "Due date" })
  await buttons.first().click()
  await expect(day(month, "2026-10-14")).toBeFocused()
  await expect(day(month, "2026-10-12")).toBeDisabled()
  await day(month, "2026-10-16").click()
  story.then("the field shows the day, the month closes and focus is back on the button")
  await expect(due).toHaveValue("16/10/2026")
  await expect(month).toBeHidden()
  await expect(buttons.first()).toBeFocused()

  for (const [preset, value] of [
    ["Tomorrow", "15/10/2026"],
    ["In a week", "21/10/2026"]
  ] as const) {
    await buttons.first().click()
    await month.getByRole("button", { name: preset }).click()
    await expect(due).toHaveValue(value)
    await expect(month).toBeHidden()
  }

  story.when("a birthday is typed")
  const born = demo.getByRole("textbox", { name: "Date of birth" })
  await born.fill("3 June 1990")
  await born.press("Enter")
  await expect(born).toHaveValue("03/06/1990")
  story.then("the month menus start there, and Escape closes them")
  await buttons.last().click()
  const birthMonth = page.getByRole("dialog", { name: "Date of birth" })
  await expect(day(birthMonth, "1990-06-03")).toBeFocused()
  await birthMonth.getByRole("combobox").last().selectOption("1984")
  await expect(day(birthMonth, "1984-06-03")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(birthMonth).toBeHidden()
  await expect(born).toHaveValue("03/06/1990")
})

test("mini calendar picks and pages by pointer and key, and a page can refuse a day", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  story.given("Thursday 12 March is chosen")
  await galleryPage.goto("mini-calendar")
  const { page, demo } = galleryPage
  const on = (name: string) => demo.getByRole("button", { name, exact: true })
  const friday = on("Friday, March 13, 2026")
  const sunday = on("Sunday, March 15, 2026")
  await expect(on("Thursday, March 12, 2026")).toHaveAttribute("aria-pressed", "true")
  await friday.click()
  await expect(friday).toHaveAttribute("aria-pressed", "true")

  story.when("the keys reach Sunday, and Enter asks for it")
  await friday.press("ArrowRight")
  await page.keyboard.press("ArrowRight")
  await expect(sunday).toBeFocused()
  await page.keyboard.press("Enter")
  story.then("the page refuses it, and Friday stays")
  await expect(demo.getByRole("status")).toContainText("No van on Sundays")
  await expect(sunday).toHaveAttribute("aria-pressed", "false")
  await expect(friday).toHaveAttribute("aria-pressed", "true")

  story.when("the arrow goes past the strip's last day")
  await page.keyboard.press("End")
  await expect(on("Monday, March 16, 2026")).toBeFocused()
  await page.keyboard.press("ArrowRight")
  story.then("the next page shows, with focus on its first day")
  await expect(on("Tuesday, March 17, 2026")).toBeFocused()
  await expect(friday).toHaveCount(0)
  await page.keyboard.press("PageUp")
  await expect(on("Thursday, March 12, 2026")).toBeFocused()

  await on("Earlier days").click()
  await expect(on("Wednesday, March 11, 2026")).toHaveAttribute("aria-current", "date")
  await on("Later days").click()
  await on("Later days").click()
  await expect(on("Tuesday, March 17, 2026")).toBeVisible()
  story.then("one day in the strip is always a tab stop")
  await expect(demo.locator('ui-mini-calendar-days button[tabindex="0"]')).toHaveCount(1)

  story.when("a script chooses a day that isn't showing")
  await demo.locator("ui-mini-calendar").evaluate((el) => el.setAttribute("value", "2026-04-02"))
  story.then("its page shows")
  await expect(on("Thursday, April 2, 2026")).toHaveAttribute("aria-pressed", "true")

  story.when("the page reads right to left")
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"))
  await on("Thursday, April 2, 2026").press("ArrowLeft")
  story.then("the left arrow goes forward")
  await expect(on("Friday, April 3, 2026")).toBeFocused()
})

test("relative time ticks, stands still on a moment, and switches to 24 hours", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("it is 09:00:58 in London")
  const { page, demo } = galleryPage
  await page.clock.install({ time: new Date("2026-03-11T09:00:58Z") })
  await galleryPage.goto("relative-time")

  const row = (list: number, city: string) =>
    demo.getByRole("list").nth(list).getByRole("listitem").filter({ hasText: city })

  await page.clock.pauseAt(new Date("2026-03-11T09:30:00Z"))
  await page.clock.runFor(1000)
  await expect(row(0, "London")).toContainText("09:30:01 AM")
  await expect(row(0, "Tokyo")).toContainText("06:30:01 PM")
  story.when("a minute passes")
  await page.clock.runFor(60_000)
  story.then("the clocks move on together and the launch call doesn't")
  await expect(row(0, "London")).toContainText("09:31:01 AM")
  await expect(row(1, "London")).toContainText("Thu, Sep 17 04:30 PM")
  await expect(row(1, "Tokyo")).toContainText("Fri, Sep 18")
  story.when("24-hour clock is pressed")
  await demo.getByRole("button", { name: "24-hour clock" }).click()
  await expect(row(1, "London")).toContainText("16:30")
  await expect(demo).not.toContainText("PM")
  await demo.getByRole("button", { name: "24-hour clock" }).click()
  await expect(row(1, "London")).toContainText("04:30 PM")

  story.when("a clock leaves the page and comes back")
  await demo
    .locator("ui-relative-time")
    .first()
    .evaluate((clock) => {
      const { parentElement } = clock
      clock.remove()
      parentElement?.prepend(clock)
    })
  await page.clock.runFor(1000)
  story.then("it still ticks")
  await expect(row(0, "London")).toContainText("09:31:02 AM")
})

test("mini calendar and relative time: an empty value is no value", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a chosen day")
  await galleryPage.goto("mini-calendar")
  const { demo } = galleryPage
  story.when("the page clears it with an empty attribute")
  await demo.locator("ui-mini-calendar").evaluate((el) => el.setAttribute("value", ""))
  story.then("no day is chosen, and nothing throws")
  await expect(demo.getByRole("button", { pressed: true })).toHaveCount(0)

  story.when("a clock is given a time that isn't one")
  await galleryPage.goto("relative-time")
  const call = demo.locator("ui-relative-time").last()
  await call.evaluate((el) => el.setAttribute("value", ""))
  story.then("it keeps what it showed")
  await expect(call).toContainText("Thu, Sep 17 04:30 PM")
})
