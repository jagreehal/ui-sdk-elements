import type { Locator, Page } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { expect, test } from "../fixtures"

story.feature({
  title: "The gallery: sound, speech and microphones",
  narrative: "Players, recognizers and microphones do what their page says, and say why when the browser refuses.",
  tags: ["gallery", "ai", "voice"]
})

type Stub = { refuse?: string; names?: Array<string>; granted?: boolean }

/** Stands in for the browser's microphones: no test ever opens a real one. */
const stubMicrophones = (page: Page, options: Stub) =>
  page.addInitScript(({ granted = false, names = [], refuse }: Stub) => {
    const media = Object.assign(new EventTarget(), {
      granted,
      names,
      refuse,
      tally: (what: string) => {
        const { dataset } = document.documentElement
        dataset[what] = String(Number(dataset[what] ?? 0) + 1)
      },
      enumerateDevices: async () =>
        media.names.map((label, index) => ({
          kind: "audioinput",
          deviceId: media.granted ? `mic-${index}` : "",
          label: media.granted ? label : ""
        })),
      getUserMedia: async () => {
        media.tally("asked")

        if (media.refuse !== undefined) {
          throw new DOMException("no", media.refuse)
        }

        media.granted = true

        return { getTracks: () => [{ stop: () => media.tally("stopped") }] }
      }
    })

    Object.defineProperty(navigator, "mediaDevices", { value: media })
  }, options)

/** How often the page asked for the microphone, or closed it again. */
const count = async (page: Page, what: "asked" | "stopped") =>
  Number(await page.locator("html").getAttribute(`data-${what}`))

const microphones = ["Desk Microphone (046d:0ab7)", "Headset"]

const button = (demo: Locator, name: string | RegExp) => demo.getByRole("button", { name })

/** Stands in for the browser's recognizer: the test says what was heard. */
const hears = (page: Page, phrases: Array<string>, error = "") =>
  page.addInitScript(
    ({ phrases, error }) => {
      class Recognizer extends EventTarget {
        start() {
          document.documentElement.dataset.microphone = "on"
          setTimeout(() => {
            if (error) {
              this.dispatchEvent(Object.assign(new Event("error"), { error }))
              this.stop()

              return
            }

            for (const transcript of phrases) {
              const results = [Object.assign([{ transcript }], { isFinal: true })]
              this.dispatchEvent(Object.assign(new Event("result"), { resultIndex: 0, results }))
            }
          }, 50)
        }
        stop() {
          document.documentElement.dataset.microphone = "off"
          this.dispatchEvent(new Event("end"))
        }
        abort() {
          this.stop()
        }
      }

      Object.assign(globalThis, { SpeechRecognition: Recognizer, webkitSpeechRecognition: Recognizer })
    },
    { phrases, error }
  )

test("audio-player plays, seeks and changes the volume, by pointer and by key", async ({
  browserName,
  galleryPage
}, testInfo) => {
  test.skip(browserName === "firefox" && process.platform === "linux", "Firefox plays nothing without a sound card")
  story.init(testInfo)
  story.given("a tune of sixteen seconds")
  await galleryPage.goto("audio-player")
  const { demo } = galleryPage
  const audio = demo.locator("audio")
  const time = () => audio.evaluate((el: HTMLAudioElement) => el.currentTime)
  const volume = () => audio.evaluate((el: HTMLAudioElement) => (el.muted ? 0 : Math.round(el.volume * 100)))
  const seek = demo.getByRole("slider", { name: "Seek" })
  const loudness = demo.getByRole("slider", { name: "Volume" })
  await expect(seek).toHaveAttribute("aria-valuetext", "0:00 of 0:16")
  story.when("it plays and pauses")
  await demo.getByRole("button", { name: "Play" }).click()
  await expect.poll(time).toBeGreaterThan(0)
  await demo.getByRole("button", { name: "Pause" }).click()
  await expect(demo.getByRole("button", { name: "Play" })).toBeVisible()
  story.then("the buttons skip, and stop at both ends")
  await seek.press("Home")
  await expect.poll(time).toBe(0)
  await demo.getByRole("button", { name: "Forward 10 seconds" }).click()
  await expect.poll(time).toBe(10)
  await demo.getByRole("button", { name: "Forward 10 seconds" }).click()
  await expect.poll(time).toBe(16.5)
  await demo.getByRole("button", { name: "Back 10 seconds" }).click()
  await expect.poll(time).toBe(6.5)
  story.then("the seek bar takes keys and the pointer")
  await seek.press("ArrowLeft")
  await expect.poll(time).toBe(1.5)
  await seek.press("Shift+ArrowRight")
  await expect.poll(time).toBe(11.5)
  await seek.press("End")
  await expect(seek).toHaveAttribute("aria-valuetext", "0:16 of 0:16")
  await seek.click()
  await expect.poll(time).toBeGreaterThan(7)
  await expect.poll(time).toBeLessThan(9.5)
  story.then("the volume bar does too, and muting comes back to where it was")
  await loudness.press("ArrowDown")
  await expect.poll(volume).toBe(95)
  await demo.getByRole("button", { name: "Mute" }).click()
  await expect(loudness).toHaveAttribute("aria-valuetext", "0%")
  await demo.getByRole("button", { name: "Unmute" }).click()
  await expect.poll(volume).toBe(95)
  await loudness.press("Home")
  await demo.getByRole("button", { name: "Unmute" }).click()
  await expect.poll(volume).toBe(50)
  story.then("letters work from any control")
  await seek.press("Home")
  await seek.press("l")
  await expect.poll(time).toBe(10)
  await seek.press("j")
  await expect.poll(time).toBe(0)
  await seek.press("m")
  await expect.poll(volume).toBe(0)
  await seek.press("k")
  await expect(demo.getByRole("button", { name: "Pause" })).toBeVisible()
  await seek.press("Control+k")
  await expect(demo.getByRole("button", { name: "Pause" })).toBeVisible()
})

test("audio-player says when a file can't be played", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a player")
  await galleryPage.goto("audio-player")
  const { demo } = galleryPage
  await expect(demo.getByRole("slider", { name: "Seek" })).toBeEnabled()
  story.when("its file can't be decoded")
  await demo.locator("audio").evaluate((el: HTMLAudioElement) => (el.src = "data:audio/wav;base64,AAAA"))
  story.then("it says so, and there's nothing to seek")
  await expect(demo.getByRole("alert")).toHaveText("This file couldn't be played.")
  await expect(demo.getByRole("slider", { name: "Seek" })).toBeDisabled()
})

test("audio-player leaves the keys to a field inside it", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a player with a field for a comment")
  await galleryPage.goto("audio-player")
  const { demo } = galleryPage
  await demo.locator("ui-audio-player").evaluate((el) => {
    el.insertAdjacentHTML("beforeend", '<textarea aria-label="Comment"></textarea>')
  })
  const comment = demo.getByRole("textbox", { name: "Comment" })
  story.when("someone types the player's letters")
  await comment.pressSequentially("milk jug")
  story.then("they are text")
  await expect(comment).toHaveValue("milk jug")
  await expect(demo.getByRole("button", { name: "Mute" })).toBeVisible()
})

test("mic-selector asks only when pressed, then lists and picks", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("two microphones the browser keeps to itself")
  const { page, demo } = galleryPage
  await stubMicrophones(page, { names: microphones })
  await galleryPage.goto("mic-selector")
  const trigger = demo.locator("ui-popover-trigger button")
  await expect(trigger).toHaveText("Choose a microphone")
  await trigger.click()
  await expect(page.getByText("Your browser hides the names")).toBeVisible()
  expect(await count(page, "asked")).toBe(0)
  story.when("access is allowed")
  await page.getByRole("button", { name: "Allow microphone" }).click()
  const options = page.getByRole("option")
  await expect(options).toHaveCount(2)
  await expect(options.first()).toContainText("(046d:0ab7)")
  story.then("the microphone was closed at once, and focus is in the search")
  expect(await count(page, "stopped")).toBe(1)
  const search = page.getByRole("combobox", { name: "Search microphones" })
  await expect(search).toBeFocused()
  await search.fill("head")
  await expect(options).toHaveCount(1)
  await search.fill("nothing")
  await expect(page.getByText("No microphone matches.", { exact: true })).toBeVisible()
  await search.fill("desk")
  await search.press("Enter")
  await expect(trigger).toHaveText("Desk Microphone")
  await expect(trigger).toBeFocused()
  await expect(demo.getByText("A recording would use Desk Microphone (046d:0ab7).")).toBeVisible()
  story.then("the choice is marked, and a click makes another")
  await trigger.click()
  await expect(page.locator("ui-command-item[aria-current=true]")).toContainText("Desk Microphone")
  await options.filter({ hasText: "Headset" }).click()
  await expect(trigger).toHaveText("Headset")
})

test("mic-selector explains a refusal, and can ask again", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a person who says no")
  const { page, demo } = galleryPage
  await stubMicrophones(page, { names: microphones, refuse: "NotAllowedError" })
  await galleryPage.goto("mic-selector")
  await demo.locator("ui-popover-trigger button").click()
  story.when("the page asks")
  await page.getByRole("button", { name: "Allow microphone" }).click()
  story.then("it says what to do, and asks again only when pressed")
  await expect(page.getByText("This page isn't allowed to use the microphone.")).toBeVisible()
  expect(await count(page, "asked")).toBe(1)
  await page.getByRole("button", { name: "Try again" }).click()
  await expect.poll(() => count(page, "asked")).toBe(2)
})

test("mic-selector follows microphones as they come and go", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("one microphone, already allowed")
  const { page, demo } = galleryPage
  await stubMicrophones(page, { names: ["Headset"], granted: true })
  await galleryPage.goto("mic-selector")
  await demo.locator("ui-popover-trigger button").click()
  const options = page.getByRole("option")
  await expect(options).toHaveText(["Headset"])

  const plug = (names: Array<string>) =>
    page.evaluate((next) => {
      Object.assign(navigator.mediaDevices, { names: next })
      navigator.mediaDevices.dispatchEvent(new Event("devicechange"))
    }, names)

  story.when("another is plugged in, and both are pulled out")
  await plug(["Headset", "Desk Microphone"])
  await expect(options).toHaveCount(2)
  await plug([])
  story.then("it says none was found, and the list comes back with one")
  await expect(page.getByText("No microphone was found.")).toBeVisible()
  await plug(["Headset"])
  await expect(options).toHaveText(["Headset"])
  expect(await count(page, "asked")).toBe(0)
})

test("mic-selector keeps waiting, and keeps its placeholder", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a browser that's still asking")
  const { page, demo } = galleryPage
  await stubMicrophones(page, { names: ["Headset"] })
  await galleryPage.goto("mic-selector")
  const trigger = demo.locator("ui-popover-trigger button")
  await page.evaluate(() => {
    const { mediaDevices } = navigator
    const answer = mediaDevices.getUserMedia.bind(mediaDevices)

    mediaDevices.getUserMedia = async () => {
      await new Promise((resolve) => {
        document.addEventListener("answered", resolve, { once: true })
      })

      return answer({ audio: true })
    }
  })
  await trigger.click()
  await page.getByRole("button", { name: "Allow microphone" }).click()
  story.when("a microphone comes or goes meanwhile")
  await page.evaluate(async () => {
    navigator.mediaDevices.dispatchEvent(new Event("devicechange"))
    await new Promise(requestAnimationFrame)
  })
  story.then("it's still waiting, not out of microphones")
  await expect(page.getByText("Your browser is asking")).toBeVisible()
  await page.evaluate(() => document.dispatchEvent(new Event("answered")))
  await page.getByRole("option", { name: "Headset" }).click()
  await expect(trigger).toHaveText("Headset")
  story.when("the selector leaves the page, comes back, and the microphone is pulled out")
  await demo.locator("ui-mic-selector").evaluate(async (el) => {
    const { parentElement } = el
    el.remove()
    await new Promise(requestAnimationFrame)
    parentElement?.prepend(el)
  })
  await expect(trigger).toHaveText("Headset")
  await page.evaluate(() => {
    Object.assign(navigator.mediaDevices, { names: [] })
    navigator.mediaDevices.dispatchEvent(new Event("devicechange"))
  })
  story.then("it asks for a choice again")
  await expect(trigger).toHaveText("Choose a microphone")
})

test("mic-selector says when the browser has no microphones to list", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  story.given("a browser without media devices")
  const { page, demo } = galleryPage
  await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, "mediaDevices"))
  await galleryPage.goto("mic-selector")
  story.when("the list is opened")
  await demo.locator("ui-popover-trigger button").click()
  story.then("it says so, with nothing to press")
  await expect(page.getByText("This browser can't list microphones.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Allow microphone" })).toHaveCount(0)
})

test("speech input types what it hears, up to the limit", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  const long = "a very long story ".repeat(7).trim()
  await hears(page, ["see you at noon", long])
  await galleryPage.goto("speech-input")
  await button(demo, "Start voice input").click()
  await expect(demo.getByRole("textbox")).toHaveValue("see you at noon")
  await expect(demo.getByRole("status")).toHaveText(`"${long}" wasn't added. It takes 120 characters.`)
  await button(demo, "Stop voice input").click()
  await expect(button(demo, "Start voice input")).toBeVisible()

  story.then("it lets go of the microphone when it leaves the page")
  await button(demo, "Start voice input").click()
  await expect(page.locator("html")).toHaveAttribute("data-microphone", "on")
  await demo.locator("ui-speech-input").evaluate((el) => el.remove())
  await expect(page.locator("html")).toHaveAttribute("data-microphone", "off")
})

test("speech input explains a refusal, and a browser without recognition", async ({
  context,
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await hears(page, [], "not-allowed")
  await galleryPage.goto("speech-input")
  await button(demo, "Start voice input").click()
  await expect(demo.getByRole("status")).toContainText("This page isn't allowed to use the microphone")
  await expect(button(demo, "Start voice input")).toBeEnabled()

  await context.addInitScript(() =>
    Object.assign(globalThis, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined })
  )
  await page.addInitScript(() =>
    Object.assign(globalThis, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined })
  )
  await galleryPage.goto("speech-input")
  await expect(demo.getByRole("status")).toContainText("This browser can't turn speech into text")
  await expect(button(demo, "Start voice input")).toBeDisabled()
})

test("speech input forgets an old problem when it listens again", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await hears(page, [], "network")
  await galleryPage.goto("speech-input")
  await button(demo, "Start voice input").click()
  await expect(demo.getByRole("status")).toContainText("needs a connection")
  story.when("the connection is back")
  await page.evaluate(() => {
    class Quiet extends EventTarget {
      start() {
        document.documentElement.dataset.microphone = "on"
      }
      abort() {
        document.documentElement.dataset.microphone = "off"
      }
    }

    Object.assign(globalThis, { SpeechRecognition: Quiet })
  })
  await button(demo, "Start voice input").click()
  await expect(button(demo, "Stop voice input")).toBeVisible()
  await expect(demo.getByRole("status")).toHaveText("Press the microphone and say something, or type it.")
})

test("transcription moves the sound to the words pressed", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await galleryPage.goto("transcription")
  const words = demo.getByRole("group", { name: "Transcript" }).getByRole("button")
  const audio = demo.locator("audio")
  const now = () => audio.evaluate((el: HTMLAudioElement) => el.currentTime)
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration)).toBeGreaterThan(13)
  await words.nth(3).click()
  await expect.poll(now).toBeCloseTo(4.5)
  await expect(words.nth(3)).toHaveAttribute("aria-current", "time")
  await expect(words.nth(2)).toHaveAttribute("data-state", "past")

  story.then("it's one tab stop, and the arrow keys move in it")
  await expect(demo.locator("ui-transcription button[tabindex='0']")).toHaveCount(1)
  await page.keyboard.press("ArrowRight")
  await expect(words.nth(4)).toBeFocused()
  await page.keyboard.press("Enter")
  await expect.poll(now).toBeCloseTo(6)
  await page.keyboard.press("End")
  await expect(words.last()).toBeFocused()

  story.then("it follows the player")
  await audio.evaluate((el: HTMLAudioElement) => {
    el.currentTime = 2
  })
  await expect(words.nth(1)).toHaveAttribute("aria-current", "time")
})

test("transcription follows a player that comes later", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("transcription")
  const words = demo.getByRole("group", { name: "Transcript" }).getByRole("button")
  story.when("the page swaps the player for another")
  await demo.locator("audio").evaluate((el: HTMLAudioElement) => {
    const next = document.createElement("audio")
    next.id = "other"
    next.src = el.src
    el.replaceWith(next)
    document.querySelector("ui-transcription")?.setAttribute("media", "other")
  })
  const audio = demo.locator("#other")
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration)).toBeGreaterThan(13)
  await audio.evaluate((el: HTMLAudioElement) => {
    el.currentTime = 5
  })
  await expect(words.nth(3)).toHaveAttribute("aria-current", "time")
})

test("voice selector names a voice that's listed later", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("voice-selector")
  story.given("a chosen voice, before the list has it")
  await demo.locator("ui-voice-selector").evaluate((el: HTMLElement & { value: string }) => {
    el.value = "yarrow"
  })
  await expect(button(demo, "Select a voice")).toBeVisible()
  story.when("the list comes")
  await demo.locator("ui-command-list").evaluate((el) => {
    el.insertAdjacentHTML("beforeend", '<ui-command-item value="yarrow" label="Yarrow">Yarrow</ui-command-item>')
  })
  await expect(button(demo, "Yarrow")).toBeVisible()
  await expect(demo.locator("ui-command-item[data-current]")).toHaveAttribute("value", "yarrow")
})

test("voice selector picks a voice, and plays a sample without picking it", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  // A voice that never finishes, so the test decides when it stops. WebKit may make
  // `speechSynthesis` anew, so its prototype holds the change.
  await page.addInitScript(() => {
    SpeechSynthesis.prototype.speak = () => {
      document.documentElement.dataset.voice = "speaking"
    }

    SpeechSynthesis.prototype.cancel = () => {
      document.documentElement.dataset.voice = "quiet"
    }
  })
  const voice = page.locator("html")
  await galleryPage.goto("voice-selector")
  await button(demo, "Select a voice").click()
  const dialog = page.getByRole("dialog", { name: "Voices" })
  const sample = dialog.getByRole("button", { name: "Play Bramble's sample" })
  await sample.click()
  await expect(sample).toHaveAttribute("aria-pressed", "true")
  await expect(voice).toHaveAttribute("data-voice", "speaking")
  await sample.press("Enter")
  await expect(sample).toHaveAttribute("aria-pressed", "false")
  await expect(voice).toHaveAttribute("data-voice", "quiet")
  await expect(dialog).toBeVisible()

  story.when("a voice is found by searching and chosen while a sample plays")
  await sample.click()
  await dialog.getByRole("combobox").fill("unhurried")
  await expect(dialog.getByRole("option")).toHaveCount(1)
  await page.keyboard.press("Enter")
  await expect(dialog).toBeHidden()
  await expect(voice).toHaveAttribute("data-voice", "quiet")
  await expect(button(demo, "Bramble")).toBeFocused()
  await expect(demo.locator("ui-command-item[data-current]")).toHaveAttribute("value", "bramble")

  story.then("Escape closes it without a change")
  await button(demo, "Bramble").click()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(button(demo, "Bramble")).toBeVisible()
})
