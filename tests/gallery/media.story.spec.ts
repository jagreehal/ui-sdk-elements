import { createHash } from "node:crypto"
import type { Locator } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { dragAcross, running } from "../components/Pointer"
import { expect, test } from "../fixtures"

story.feature({
  title: "Gallery: pictures, players and dials",
  narrative: "Each demo's controls do what the component is for, by pointer and by key.",
  tags: ["gallery", "media"]
})

const call = (timer: Locator, method: "start" | "pause") =>
  timer.evaluate((el: HTMLElement & { api: Record<string, () => void> }, name) => el.api[name](), method)

test("angle slider: turns by key and pointer, wraps, and a page can refuse a turn", async ({
  galleryPage,
  page
}, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("angle-slider")
  const gradient = galleryPage.demo.getByRole("slider", { name: "Gradient angle" })
  const panels = galleryPage.demo.getByRole("slider", { name: "Solar panel heading" })

  story.when("the keys turn the gradient, past the top")
  await gradient.press("ArrowRight")
  await expect(gradient).toHaveAttribute("aria-valuenow", "46")
  await expect(galleryPage.demo.getByText("46°")).toBeVisible()
  await gradient.press("PageUp")
  await expect(gradient).toHaveAttribute("aria-valuenow", "56")
  await gradient.press("Home")
  await gradient.press("ArrowLeft")
  await expect(gradient).toHaveAttribute("aria-valuetext", "359°")

  story.when("a drag ends straight down, and a second finger lands during the next one")
  await dragAcross(gradient, [0.9, 0.5], [0.5, 0.9])
  await expect(gradient).toHaveAttribute("aria-valuenow", "180")
  await page.mouse.down()
  await gradient.dispatchEvent("pointerdown", { pointerId: 7, button: 0 })
  await gradient.dispatchEvent("pointerup", { pointerId: 7 })
  await expect(gradient).toHaveAttribute("data-dragging")
  await page.mouse.up()
  await expect(gradient).not.toHaveAttribute("data-dragging")

  story.then("the panels step by 15, and keep their heading when the page refuses north")
  await panels.press("ArrowRight")
  await expect(panels).toHaveAttribute("aria-valuetext", "S 195°")
  await panels.press("Home")
  await expect(galleryPage.demo.getByRole("status")).toContainText("gets no sun")
  await expect(panels).toHaveAttribute("aria-valuenow", "195")

  story.and("right to left, the left arrow turns it on")
  await page.evaluate(() => (document.documentElement.dir = "rtl"))
  await panels.press("ArrowLeft")
  await expect(panels).toHaveAttribute("aria-valuenow", "210")
})

test("circular slider: fills between its ends, and stops at both", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("circular-slider")
  const volume = galleryPage.demo.getByRole("slider", { name: "Volume" })
  const heating = galleryPage.demo.getByRole("slider", { name: "Heating" })
  const note = galleryPage.demo.getByRole("status")

  story.when("each is turned")
  await heating.press("ArrowUp")
  await expect(note).toHaveText("Heating is set to 21 °C.")
  await expect(heating).toHaveText("21 °C")
  await dragAcross(volume, [0.9, 0.5], [0.5, 0.95])
  await expect(volume).toHaveAttribute("aria-valuetext", "50%")
  await volume.press("End")
  await expect(note).toContainText("over the 80% limit")
  await expect(volume).toHaveAttribute("aria-valuenow", "50")

  story.then("neither a key nor a drag goes over the top")
  await heating.press("End")
  await heating.press("ArrowUp")
  await expect(heating).toHaveAttribute("aria-valuenow", "28")
  await dragAcross(heating, [0.1, 0.4], [0.6, 0.05])
  await expect(heating).toHaveAttribute("aria-valuenow", "28")
  await heating.press("Home")
  await heating.press("ArrowDown")
  await expect(heating).toHaveAttribute("aria-valuenow", "16")
})

test("slider: one thumb, a range that keeps its distance, and one upright", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("slider")
  const slider = (name: string) => galleryPage.demo.getByRole("slider", { name })

  story.when("the arrow keys move each")
  await slider("Volume").press("ArrowRight")
  await expect(slider("Volume")).toHaveValue("76")
  await slider("Bass").press("ArrowUp")
  await expect(slider("Bass")).toHaveValue("41")
  await slider("Lowest price").press("End")

  story.then("the lowest price stops £20 short of the highest")
  await expect(galleryPage.demo.getByText("£60 – £80")).toBeVisible()

  story.and("the upright one fills from the bottom")
  await expect
    .poll(() =>
      galleryPage.demo.locator("ui-slider-indicator[data-orientation=vertical]").evaluate((fill) => {
        const track = fill.parentElement!.getBoundingClientRect()
        const box = fill.getBoundingClientRect()

        return [Math.round(track.bottom - box.bottom), Math.round((box.height / track.height) * 100)]
      })
    )
    .toEqual([0, 41])
})

test("timer: counts down, pauses, ends and starts over", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await page.clock.install()
  await galleryPage.goto("timer")
  const focus = galleryPage.demo.locator("#focus")
  const clock = focus.getByRole("timer")
  const note = galleryPage.demo.locator("#focus-note")
  const button = (name: string) => galleryPage.demo.getByRole("button", { name, exact: true }).first()

  story.given("three seconds, started and then paused")
  await button("3 sec").click()
  await expect(clock).toHaveAccessibleName("0 minutes 3 seconds")
  await button("Start").click()
  await page.clock.runFor(1200)
  await button("Pause").click()
  await expect(note).toHaveText("Paused.")
  await expect(clock).toHaveText("0002")

  story.then("time stands still, and a new length is refused")
  await button("5 min").click()
  await expect(note).toContainText("Reset the timer")
  await expect(button("3 sec")).toHaveAttribute("aria-pressed", "true")
  await page.clock.runFor(5000)
  await expect(clock).toHaveText("0002")

  story.when("it runs out")
  await button("Start").click()
  await page.clock.runFor(2500)
  await expect(note).toHaveText("Time's up. Take a break.")
  await expect(clock).toHaveText("0000")

  story.then("a new length shows, ready to start")
  await button("5 min").click()
  await expect(clock).toHaveText("0500")
  await expect(note).toContainText("Pick a length")

  story.and("reset puts a running round back")
  await button("Start").click()
  await page.clock.runFor(2000)
  await expect(clock).toHaveText("0458")
  await button("Reset").click()
  await expect(clock).toHaveText("0500")
})

test("timer: the stopwatch counts up, also over a late tick", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await page.clock.install()
  await galleryPage.goto("timer")
  const clock = galleryPage.demo.getByRole("timer").last()
  await galleryPage.demo.getByRole("button", { name: "Start" }).last().click()
  story.when("the tab sleeps for an hour, with one tick at the end")
  await page.clock.fastForward("01:00:05")
  story.then("the hour counts")
  await expect(clock).toHaveAccessibleName("1 hour 0 minutes 5 seconds")
})

test("carousel: pages by arrow, dot and keyboard", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("carousel")
  const { demo } = galleryPage
  const dot = (name: string) => demo.getByRole("tab", { name })
  const next = demo.getByRole("button", { name: "Next slide" })
  await expect(demo.getByRole("button", { name: "Previous slide" })).toBeDisabled()
  await next.click()
  await expect(dot("Slide 2")).toHaveAttribute("aria-selected", "true")
  await expect(demo.getByText("Saltmarsh")).toBeInViewport()
  await dot("Slide 5").click()
  await expect(dot("Slide 5")).toHaveAttribute("aria-selected", "true")
  await expect(next).toBeDisabled()
  await demo.locator("ui-carousel-viewport").focus()
  await page.keyboard.press("ArrowLeft")
  await expect(dot("Slide 4")).toHaveAttribute("aria-selected", "true")
  await demo.getByRole("button", { name: "Previous slide" }).click()
  await expect(dot("Slide 3")).toHaveAttribute("aria-selected", "true")
})

test("comparison: follows a press, a drag and the arrow keys", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("comparison")
  const { demo } = galleryPage
  const frame = demo.locator("[data-slot=comparison]")
  const slider = demo.getByRole("slider")
  await dragAcross(frame, [0.25, 0.3], [0.25, 0.3])
  await expect(demo.getByText("25% day, 75% night")).toBeVisible()
  await dragAcross(frame, [0.25, 0.3], [0.75, 0.6])
  await expect(demo.getByText("75% day, 25% night")).toBeVisible()
  await slider.press("ArrowRight")
  await expect(demo.getByText("76% day, 24% night")).toBeVisible()
  await slider.press("Home")
  await expect(demo.getByText("0% day, 100% night")).toBeVisible()
  await demo.getByRole("button", { name: "Day" }).click()
  await expect(slider).toHaveValue("100")
  await demo.getByRole("button", { name: "Night" }).click()
  await expect(slider).toHaveValue("0")

  story.then("both pictures fill the frame, wherever the divider is")
  await slider.press("PageUp")
  await expect
    .poll(() =>
      frame.evaluate((el) =>
        [...el.querySelectorAll("img")].map((image) => Math.round(image.clientWidth - el.clientWidth))
      )
    )
    .toEqual([0, 0])
})

test("credit card: turns over, and shortens a name that won't fit", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("credit-card")
  const card = galleryPage.demo.getByRole("button")
  await expect(card).toHaveAccessibleName(/0000 1234 5678 9010/)
  await card.press("Enter")
  await expect(card).toHaveAttribute("aria-pressed", "true")
  story.then("screen readers get only the side that shows")
  await expect(card).toHaveAccessibleName(/^Security code 000/)
  story.when("a long name is typed")
  await galleryPage.demo.getByRole("textbox", { name: "Name on card" }).fill("Maria del Carmen Ortega")
  story.then("the card turns back, to where the name is")
  await expect(card).toHaveAttribute("aria-pressed", "false")
  await expect(card).toHaveAccessibleName(/MARIA D C ORTEGA/)
  await expect(galleryPage.demo.getByText(/room for 21 letters/)).toBeVisible()
})

test("cursor: moves people about until it's paused", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await page.clock.install()
  await galleryPage.goto("cursor")
  const priya = galleryPage.demo.locator("[data-slot=cursor]").filter({ hasText: "Priya" })
  await expect(priya).toHaveAttribute("style", /--x: 12/)
  await page.clock.runFor(1600)
  await expect(priya).toHaveAttribute("style", /--x: 30/)
  await galleryPage.demo.getByRole("button", { name: "Pause" }).click()
  await page.clock.runFor(3200)
  await expect(priya).toHaveAttribute("style", /--x: 30/)
  await galleryPage.demo.getByRole("button", { name: "Play" }).click()
  await page.clock.runFor(1600)
  await expect(priya).toHaveAttribute("style", /--x: 52/)

  story.then("it starts still for people who ask for less motion")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await galleryPage.goto("cursor")
  await expect(galleryPage.demo.getByRole("button", { name: "Play" })).toBeVisible()
})

test("image cropper: saves the circle, turned and mirrored, never too small", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("image-cropper")
  const { demo } = galleryPage
  const save = demo.getByRole("button", { name: "Save" })
  const picture = () => demo.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  await expect(demo.getByRole("slider", { name: "Zoom" })).toBeEnabled()
  await save.click()
  await expect(demo.getByRole("img", { name: "Your picture" })).toBeVisible()

  story.then("the middle of what's saved is the middle of the circle, whichever way the picture is turned")

  const middle = () =>
    demo
      .locator("canvas")
      .evaluate((canvas: HTMLCanvasElement) => [...canvas.getContext("2d")!.getImageData(128, 128, 1, 1).data])

  const upright = await middle()
  expect(upright[3]).toBe(255)
  const saved = [await picture()]

  for (const name of ["Turn clockwise", "Mirror"]) {
    await demo.getByRole("button", { name }).click()
    await save.click()
    expect(saved).not.toContain(await picture())
    expect(await middle()).toEqual(upright)
    saved.push(await picture())
  }

  story.when("it's zoomed all the way in")
  await demo.getByRole("slider", { name: "Zoom" }).press("End")
  await save.click()
  story.then("it stops at 160 pixels")
  await expect(demo.getByText("Saved 160 pixels as your picture.")).toBeVisible()
})

test("image zoom: opens, closes by press and Escape, and gives focus back", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("image-zoom")
  const trigger = galleryPage.demo.getByRole("button", { name: /^Enlarge/ })
  const dialog = page.getByRole("dialog", { name: "Map of the red tram line" })
  await trigger.click()
  await expect(dialog).toBeVisible()
  story.then("it fills the page")
  await expect
    .poll(() => dialog.evaluate((el) => [innerWidth - el.clientWidth, innerHeight - el.clientHeight]))
    .toEqual([0, 0])
  await page.mouse.click(60, 60)
  await expect(dialog).toBeHidden()
  await trigger.press("Enter")
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("marquee: holds still when paused, hovered or focused, and turns", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("marquee")
  const { demo } = galleryPage
  const marquee = demo.getByRole("region", { name: "Customers" })

  const press = async (name: string) => {
    await demo.getByRole("button", { name }).click()
    await page.mouse.move(0, 0)
  }

  const left = () =>
    marquee
      .getByText("Halyard")
      .first()
      .evaluate((el) => el.getBoundingClientRect().left)

  await expect.poll(() => running(marquee)).toBe(2)
  await marquee.hover()
  await expect.poll(() => running(marquee)).toBe(0)
  await press("Paused")
  await expect.poll(() => running(marquee)).toBe(0)
  await press("Paused")
  await expect.poll(() => running(marquee)).toBe(2)

  story.when("it runs forward, then in reverse")
  const before = await left()
  await expect.poll(left).toBeLessThan(before - 5)
  await press("Reverse")
  const reversed = await left()
  await expect.poll(left).toBeGreaterThan(reversed + 5)

  story.then("a link added to it joins the loop, and leaving it puts the loop back")
  const set = marquee.locator("> [data-slot=marquee-set]:not([data-copy])")
  await set.evaluate((el) => el.insertAdjacentHTML("beforeend", '<a id="probe" href="#">Probe</a>'))
  await expect(marquee.locator("[inert]").getByText("Probe")).toHaveCount(1)
  await expect(page.locator("#probe")).toHaveCount(1)
  await set.getByText("Probe").focus()
  await expect.poll(() => running(marquee)).toBe(0)
  await marquee.evaluate((el) => (el.scrollLeft = 100))
  await set.getByText("Probe").blur()
  await expect.poll(() => marquee.evaluate((el) => el.scrollLeft)).toBe(0)

  story.and("moving it in the page leaves one copy")
  await marquee.evaluate((el) => el.parentElement!.append(el))
  await expect(marquee.locator("[inert]")).toHaveCount(1)
  await press("Vertical")
  await expect(marquee).toHaveCSS("flex-direction", "column")
  await expect.poll(() => running(marquee)).toBe(2)
})

test("pixel image: arrives in pieces, replays, and so does the next picture", async ({
  galleryPage,
  page
}, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("pixel-image")
  const { demo } = galleryPage
  const frame = demo.locator("ui-pixel-image")
  const pieces = frame.locator("[data-slot=pixel-image-pieces] img")

  const settled = async (name: string) => {
    await expect(pieces).toHaveCount(0)
    await expect(demo.getByRole("img", { name })).toHaveCSS("opacity", "1")
  }

  await settled("A sailing boat in a harbour at sunset")
  await demo.getByRole("button", { name: "Replay" }).click()
  await expect(pieces).toHaveCount(24)
  await expect.poll(() => running(frame)).toBeGreaterThan(0)
  await settled("A sailing boat in a harbour at sunset")
  await demo.getByRole("button", { name: "Another picture" }).click()
  await expect(pieces).toHaveCount(24)
  await settled("A sailing boat in a harbour at night")

  story.then("under reduced motion it's just there")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await demo.getByRole("button", { name: "Another picture" }).click()
  await settled("A sailing boat in a harbour at sunset")
  await expect(demo.getByRole("button", { name: "Replay" })).toBeHidden()
})

test("QR code: draws the standard's code, and says when the text is too long", async ({
  galleryPage,
  page
}, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("qr-code")
  const { demo } = galleryPage
  const button = (name: string) => demo.getByRole("button", { name, exact: true })
  const link = demo.getByRole("textbox", { name: "Link" })
  const code = demo.getByRole("img", { name: /^QR code for/ })

  story.given("a code a phone has read back as this link")
  const path = (await code.locator("path").getAttribute("d")) ?? ""
  expect(createHash("sha256").update(path).digest("hex")).toBe(
    "da82cd1cfdefe127692432e2c06f1a169f1fb20c03d7d9e8833893de9c9d86bb"
  )
  await link.fill("https://example.com/café?q=1")
  await expect(demo.getByRole("img", { name: "QR code for https://example.com/café?q=1" })).toBeVisible()

  story.when("a logo covers the middle")
  await button("Logo").click()
  await expect(button("H")).toHaveAttribute("aria-pressed", "true")
  await button("L").click()
  await expect(demo.getByText("With a logo in the middle, the code needs level H.")).toBeVisible()
  await expect(button("H")).toHaveAttribute("aria-pressed", "true")
  await button("Logo").click()
  await button("L").click()
  await expect(button("L")).toHaveAttribute("aria-pressed", "true")

  for (const type of ["PNG", "SVG"]) {
    const download = page.waitForEvent("download")
    await button(`Download ${type}`).click()
    expect((await download).suggestedFilename()).toBe(`qr-code.${type.toLowerCase()}`)
  }

  story.then("text past what the level holds has no code, and nothing to download")
  await link.fill("a".repeat(272))
  await expect(demo.getByText("That's 1 too many. Level L holds 271 bytes.")).toBeVisible()
  await expect(code).toHaveCount(0)
  await expect(demo.getByText("No code")).toBeVisible()
  await expect(button("Download PNG")).toBeDisabled()
  await link.fill("")
  await expect(demo.getByText("Type a link to see its code.")).toBeVisible()
})

test("video player: plays, seeks, captions and mutes, by button and by key", async ({
  browserName,
  galleryPage
}, testInfo) => {
  test.skip(browserName === "webkit" && process.platform === "linux", "WebKit on Linux records no video")
  story.init(testInfo)
  await galleryPage.goto("video-player")
  const { demo } = galleryPage
  const video = demo.locator("video")
  const seek = demo.getByRole("slider", { name: "Seek" })
  const volume = demo.getByRole("slider", { name: "Volume" })
  const button = (name: string) => demo.getByRole("button", { name, exact: true })
  const now = () => video.evaluate((el: HTMLVideoElement) => el.currentTime)

  story.given("the clip the page draws and records, whose length the player works out")
  await expect(demo.locator("ui-video-player-duration")).toHaveText(/0:0[4-6]/, { timeout: 20_000 })

  story.when("it's played and paused")
  await button("Play").click()
  await expect.poll(now).toBeGreaterThan(0.3)
  await button("Pause").click()
  await expect(button("Play")).toBeVisible()

  story.then("the seek bar and the letters move it")
  await seek.press("Home")
  await expect.poll(now).toBe(0)
  await seek.press("End")
  await expect.poll(now).toBeGreaterThan(4)
  await seek.press("j")
  await expect.poll(now).toBe(0)
  await video.press(" ")
  await expect(button("Pause")).toBeVisible()
  await video.click()
  await expect(button("Play")).toBeVisible()

  story.and("captions turn on and off")
  const captions = button("Captions")
  await expect(captions).toHaveAttribute("aria-pressed", "false")
  await captions.click()
  await expect(captions).toHaveAttribute("aria-pressed", "true")
  await captions.press("c")
  await expect(captions).toHaveAttribute("aria-pressed", "false")

  story.and("mute and volume follow each other")
  await button("Mute").click()
  await expect(button("Unmute")).toBeVisible()
  await expect(volume).toHaveValue("0")
  await volume.press("m")
  await expect(volume).toHaveValue("1")
  await volume.press("ArrowLeft")
  await expect(volume).toHaveAttribute("aria-valuetext", "95%")
  await volume.press("Home")
  await expect(button("Unmute")).toBeVisible()
  await button("Unmute").click()
  await expect(volume).toHaveValue("0.5")

  story.and("the controls follow the video when something else moves it")
  await video.evaluate((el: HTMLVideoElement) => {
    el.currentTime = 2
  })
  await expect(demo.locator("ui-video-player-time")).toHaveText("0:02")

  story.and("a live stream has no length")
  await video.evaluate((el: HTMLVideoElement) => {
    el.removeAttribute("data-recorded")
    Object.defineProperty(el, "duration", { value: Number.POSITIVE_INFINITY })
    el.dispatchEvent(new Event("durationchange"))
  })
  await expect(demo.getByText("--:--")).toBeVisible()
  await expect(seek).toBeDisabled()

  story.and("a file that can't play says so")
  await video.evaluate((el: HTMLVideoElement) => {
    el.src = "data:video/mp4,nothing"
  })
  await expect(demo.getByRole("alert")).toHaveText("This file couldn't be played.")
})

test("dials: one with no range yet rests at its start", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("circular-slider")
  const heating = galleryPage.demo.getByRole("slider", { name: "Heating" })
  const turn = () => heating.evaluate((el) => el.style.getPropertyValue("--angle"))
  story.when("its limits are the same number, as before a total loads")
  await heating.evaluate((el) => el.setAttribute("max", "16"))
  await expect(heating).toHaveAttribute("aria-valuenow", "16")
  await expect.poll(turn).toBe("0deg")

  story.then("a dial that goes round does the same")
  await galleryPage.goto("angle-slider")
  const angle = galleryPage.demo.getByRole("slider").first()
  await angle.evaluate((el) => el.setAttribute("max", "0"))
  await expect(angle).toHaveAttribute("aria-valuenow", "0")
  await expect(angle).toHaveAttribute("aria-valuemax", "0")
})

test("dials: a lower limit brings the value down, and disabling one ends its drag", async ({
  galleryPage,
  page
}, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("circular-slider")
  const heating = galleryPage.demo.getByRole("slider", { name: "Heating" })
  story.when("the limit drops below the value")
  await heating.press("End")
  await heating.evaluate((el) => el.setAttribute("max", "24"))
  await expect(heating).toHaveAttribute("aria-valuenow", "24")
  await expect(heating).toHaveText("24 °C")

  story.when("it's disabled during a drag")
  const box = (await heating.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2)
  await page.mouse.down()
  await expect(heating).toHaveAttribute("aria-valuenow", "18")
  await heating.evaluate((el) => el.setAttribute("disabled", ""))
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.9, { steps: 4 })
  await page.mouse.up()
  story.then("it stops turning")
  await expect(heating).not.toHaveAttribute("data-dragging")
  await expect(heating).toHaveAttribute("aria-valuenow", "18")
})

test("timer: a page can start the next round when one ends", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await page.clock.install()
  await galleryPage.goto("timer")
  const focus = galleryPage.demo.locator("#focus")
  story.given("three seconds of focus, then a five minute break")
  await focus.evaluate((el) => {
    el.setAttribute("countdown", "3")
    el.addEventListener("statuschange", (event) => {
      if (event instanceof CustomEvent && event.detail.value === "finished") {
        el.setAttribute("countdown", "300")
        el.querySelector<HTMLElement>("ui-timer-toggle button")?.click()
      }
    })
  })
  await galleryPage.demo.getByRole("button", { name: "Start" }).first().click()
  await page.clock.runFor(3000)
  await page.clock.runFor(2000)
  story.then("the break is running")
  await expect(focus).toHaveAttribute("data-status", "running")
  await expect(focus.getByRole("timer")).toHaveText("0458")
})

test("marquee: the loop has no gap or overlap, also once an item is added", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("marquee")
  const marquee = galleryPage.demo.getByRole("region", { name: "Customers" })

  const gap = () =>
    marquee.evaluate((el) => {
      const [set, copy] = [...el.children].map((child) => child.getBoundingClientRect())

      return Math.round(copy.left - set.right - Number.parseFloat(getComputedStyle(el).columnGap))
    })

  await expect.poll(() => running(marquee)).toBe(2)
  await expect.poll(gap).toBe(0)
  story.when("an item joins a loop well under way")
  await marquee.evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.currentTime = 9000
    }

    el.firstElementChild?.insertAdjacentHTML("beforeend", "<span data-slot='marquee-item'>Probe</span>")
  })
  await expect(marquee.getByText("Probe")).toHaveCount(2)
  await expect.poll(() => running(marquee)).toBe(2)
  await expect.poll(gap).toBe(0)
})

test("pixel image: hidden halfway or given another <img>, it still settles", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("pixel-image")
  const frame = galleryPage.demo.locator("ui-pixel-image")
  const pieces = frame.locator("[data-slot=pixel-image-pieces] img")
  await galleryPage.demo.getByRole("button", { name: "Replay" }).click()
  await expect(pieces).toHaveCount(24)
  story.when("less motion is asked for while it arrives")
  await galleryPage.page.emulateMedia({ reducedMotion: "reduce" })
  story.then("the picture is just there")
  await expect(pieces).toHaveCount(0)
  await expect(frame).not.toHaveAttribute("data-revealing")

  story.when("the page swaps the <img> itself")
  await galleryPage.page.emulateMedia({ reducedMotion: "no-preference" })
  await frame.evaluate((el) => {
    const old = el.querySelector("img")
    const next = document.createElement("img")
    next.alt = "Another boat"
    next.src = old?.src ?? ""
    old?.replaceWith(next)
  })
  await expect(pieces).toHaveCount(24)
  await expect(pieces).toHaveCount(0)
})

test("QR code: keeps a value set before its script loads", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a page without the QR script yet")
  await galleryPage.goto("marquee")
  await galleryPage.demo.evaluate((demo) => {
    demo.append(Object.assign(document.createElement("ui-qr-code"), { value: "https://example.com/late", level: "H" }))
  })
  story.then("the code shows once the script has loaded")
  await expect(galleryPage.demo.getByRole("img", { name: "QR code for https://example.com/late" })).toBeVisible()
  await expect(galleryPage.demo.locator("ui-qr-code")).toHaveAttribute("level", "H")
})

test("video player: leaves a menu its keys, and recovers when a recording is replaced", async ({
  browserName,
  galleryPage
}, testInfo) => {
  test.skip(browserName === "webkit" && process.platform === "linux", "WebKit on Linux records no video")
  story.init(testInfo)
  await galleryPage.goto("video-player")
  const { demo } = galleryPage
  const player = demo.locator("ui-video-player")
  await expect(demo.locator("ui-video-player-duration")).toHaveText(/0:0[4-6]/, { timeout: 20_000 })
  const volume = demo.getByRole("slider", { name: "Volume" })

  story.when("a menu in the bar takes the down arrow")
  await player.evaluate((el) => {
    const item = document.createElement("div")
    item.tabIndex = 0
    item.role = "menuitem"
    item.textContent = "Speed"
    item.addEventListener("keydown", (event) => event.preventDefault())
    el.querySelector("[data-slot=video-player-bar]")?.append(item)
  })
  await demo.getByRole("menuitem").press("ArrowDown")
  await expect(volume).toHaveValue("1")

  story.when("a file fails while the player works out a recording's length")
  await demo.locator("video").evaluate((el: HTMLVideoElement) => {
    Object.defineProperty(el, "duration", { value: Number.POSITIVE_INFINITY, configurable: true })
    el.dispatchEvent(new Event("durationchange"))
    Reflect.deleteProperty(el, "duration")
    el.src = "data:video/mp4,nothing"
  })
  story.then("it says so")
  await expect(demo.getByRole("alert")).toHaveText("This file couldn't be played.")
})

test("timer: a pause from the page counts only while it runs", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)
  await page.clock.install()
  await galleryPage.goto("timer")
  const [countdown, stopwatch] = [galleryPage.demo.locator("#focus"), galleryPage.demo.locator("ui-timer").last()]

  story.given("a countdown and a stopwatch nobody started")
  await call(countdown, "pause")
  await call(stopwatch, "pause")
  await expect(countdown).toHaveAttribute("data-status", "idle")
  await expect(countdown.getByRole("timer")).toHaveText("2500")
  await expect(stopwatch.getByRole("timer")).toHaveAccessibleName("0 hours 0 minutes 0 seconds")
  story.when("a paused stopwatch is paused again later")
  await call(stopwatch, "start")
  await page.clock.runFor(2000)
  await call(stopwatch, "pause")
  await page.clock.runFor(5000)
  await call(stopwatch, "pause")
  await expect(stopwatch.getByRole("timer")).toHaveAccessibleName("0 hours 0 minutes 2 seconds")
})

test("audio player: says when a recording fails while its length is worked out", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  await galleryPage.goto("audio-player")
  const { demo } = galleryPage
  await expect(demo.getByRole("slider", { name: "Seek" })).toBeEnabled()
  await demo.locator("audio").evaluate((el: HTMLAudioElement) => {
    el.toggleAttribute("data-recorded", true)
    Object.defineProperty(el, "duration", { value: Number.POSITIVE_INFINITY, configurable: true })
    el.dispatchEvent(new Event("durationchange"))
    Reflect.deleteProperty(el, "duration")
    el.src = "data:audio/wav;base64,AAAA"
  })
  await expect(demo.getByRole("alert")).toHaveText("This file couldn't be played.")
})

test("elements another copy has defined are left to it", async ({ galleryPage, page }, testInfo) => {
  story.init(testInfo)

  const names = [
    "animated-beam",
    "animated-cursor",
    "animated-testimonials",
    "animated-tooltip",
    "card-3d",
    "marquee-3d",
    "motion-highlight"
  ]

  for (const name of names) {
    let met = 0

    await page.route(new RegExp(`/(entries|assets)/${name}[-.]`), async (route) => {
      met++
      await page.evaluate((tag) => {
        if (!customElements.get(tag)) {
          customElements.define(tag, class extends HTMLElement {})
        }
      }, `ui-${name}`)
      await route.continue()
    })

    const loaded = page.waitForResponse(new RegExp(`/(components|assets)/${name}[-.]`))
    await galleryPage.goto(name)
    await loaded
    await page.waitForLoadState("networkidle")
    expect(met).toBeGreaterThan(0)
  }
})
