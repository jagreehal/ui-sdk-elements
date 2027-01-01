import type { Locator } from "@playwright/test"
import { story } from "executable-stories-playwright"
import { expect, test } from "../fixtures"

story.feature({
  title: "The gallery: an agent's work and its prompt box",
  narrative: "Every control in each demo does what it's for, by pointer, by key and when the page changes under it.",
  tags: ["gallery", "ai"]
})

const button = (demo: Locator, name: string | RegExp) => demo.getByRole("button", { name })

const expanded = (demo: Locator, name: string | RegExp, open: boolean) =>
  expect(button(demo, name)).toHaveAttribute("aria-expanded", String(open))

const file = (name: string, size = 10) => ({ name, mimeType: "text/plain", buffer: Buffer.alloc(size, "x") })

const give = (field: Locator, kind: "drop" | "paste", text = "") =>
  field.evaluate(
    (el, { kind, text }) => {
      const data = new DataTransfer()

      if (text) {
        data.setData("text/plain", text)
        data.setData("text/html", `<table><tr><td>${text}</td></tr></table>`)
      }

      data.items.add(new File(["x"], `${kind}.png`, { type: "image/png" }))
      const init = { bubbles: true, cancelable: true }

      if (kind === "paste") {
        // Firefox leaves out the data an event is made with.
        const event = Object.defineProperty(new ClipboardEvent("paste", init), "clipboardData", { value: data })

        return !el.dispatchEvent(event)
      }

      for (const type of ["dragenter", "dragover", "drop"]) {
        el.dispatchEvent(new DragEvent(type, { ...init, dataTransfer: data }))
      }

      return true
    },
    { kind, text }
  )

test("trace, tool and task: lines open onto their details", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  story.given("a trace with a failed build open")
  await galleryPage.goto("trace")
  await expanded(demo, /Failed to run docker/, true)
  await button(demo, /^Thought/).press("Enter")
  await expect(demo.getByText(/the last commit is the place to start/)).toBeVisible()
  await button(demo, /git log/).click()
  await expect(demo.getByText(/1 file changed/)).toBeVisible()
  await button(demo, /Failed to run docker/).click()
  await expect(demo.getByText(/needed by node-gyp/)).toBeHidden()

  story.then("a call that was refused, or printed nothing, has nothing to open")
  await galleryPage.goto("tool")
  await button(demo, /Ran docker/).click()
  await expect(demo.getByText("Docker version 29.1.3")).toBeVisible()
  await button(demo, /Failed to run psql/).click()
  await expect(demo.getByText("command not found: psql")).toBeHidden()
  await expect(demo.getByText("Denied brew install postgresql")).toBeVisible()
  await expect(button(demo, /Denied|mkdir/)).toHaveCount(0)

  await galleryPage.goto("task")
  await expanded(demo, "Updating the links", true)
  await button(demo, "Updating the links").click()
  await expect(demo.getByText("links.json")).toBeHidden()
  await button(demo, "Found the footer").click()
  await expect(demo.getByText("contact@")).toBeVisible()
})

test("plan, queue, subagent, test results and sources open and close", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  story.given("a plan, whose steps say their state in words too")
  await galleryPage.goto("plan")
  await expect(demo.getByRole("listitem").nth(2)).toContainText("In progress:")
  await expect(demo.getByRole("listitem").nth(3)).toContainText("Not started:")
  await button(demo, /^Plan: local times/).click()
  await expect(demo.getByRole("listitem")).toHaveCount(0)

  await galleryPage.goto("queue")
  await button(demo, "2 to do").click()
  await expect(demo.getByRole("listitem")).toHaveCount(2)
  await button(demo, "2 completed").click()
  await expect(demo.getByRole("listitem")).toHaveCount(0)

  await galleryPage.goto("subagent")
  await button(demo, /^Ran rg -l/).click()
  await expect(demo.getByText("src/routes/bookings.ts")).toBeVisible()
  await button(demo, /^Ran rg -c/).click()
  await expect(demo.getByText("reminders.ts:2")).toBeVisible()
  await button(demo, /research subagent/).click()
  await expect(demo.getByText(/restarts the whole batch/)).toBeHidden()

  await galleryPage.goto("test-results")
  await button(demo, "berths.test.ts, 2 tests").click()
  await expect(demo.getByText("lists the free berths")).toBeVisible()
  await button(demo, /^Failed frees the berth/).click()
  await expect(demo.getByText(/AssertionError/)).toBeHidden()
  await button(demo, "booking.test.ts, 3 tests, 1 failed").click()
  await expect(demo.getByText("Skipped sends a receipt")).toBeHidden()
  await button(demo, "Ran 5 tests, 1 failed").click()
  await expect(demo.getByText("lists the free berths")).toBeHidden()

  await galleryPage.goto("sources")
  await button(demo, "Used 3 sources").press("Enter")
  await expect(demo.getByRole("link")).toHaveCount(3)
  await expect(demo.getByRole("link", { name: /frost-dates/ })).toHaveAttribute("rel", "noopener noreferrer")
})

test("schema display and sandbox run fold their parts", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  story.given("an endpoint with two parameters of one name")
  await galleryPage.goto("schema-display")
  await expect(demo.getByText("hold", { exact: true })).toHaveCount(2)
  await button(demo, /^Response/).click()
  await expect(demo.getByText("Such as B12")).toBeVisible()
  await button(demo, /^boat/).press("Enter")
  await expect(demo.getByText(/Depth below the waterline/)).toBeVisible()
  await button(demo, /^Request body/).click()
  await expect(demo.getByText(/Depth below the waterline/)).toBeHidden()
  await button(demo, /^Parameters/).click()
  await expect(demo.getByText("The marina to book at")).toBeHidden()

  await galleryPage.goto("sandbox-run")
  await demo.getByRole("tab", { name: "Code" }).press("ArrowRight")
  const output = demo.getByRole("region", { name: "Output of tides.py" })
  await expect(output).toContainText("High tide at 10:00")
  await button(demo, "tides.py Completed").click()
  await expect(output).toBeHidden()
})

test("reasoning: open while it streams, folded after, unless the reader chose", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("reasoning")
  story.given("a finished thought, folded")
  await expanded(demo, "Thought for 4s", false)
  story.when("it thinks again")
  await button(demo, "Think again").click()
  await expanded(demo, "Thinking", true)
  await button(demo, "Stop").click()
  await expanded(demo, "Thought for 4s", false)
  story.then("what the reader opens stays open when it ends, and a new run starts over")
  await button(demo, "Think again").click()
  await button(demo, "Thinking").click()
  await expanded(demo, "Thinking", false)
  await button(demo, "Thinking").click()
  await button(demo, "Stop").click()
  await expanded(demo, "Thought for 4s", true)
  await button(demo, "Think again").click()
  await button(demo, "Stop").click()
  await expanded(demo, "Thought for 4s", false)
})

test("terminal follows its output, until the reader scrolls up", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("terminal")
  const output = demo.getByRole("region", { name: "Output of pnpm test" })
  const gap = () => output.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop)
  await expect.poll(gap).toBeLessThan(9)
  story.when("it runs again")
  await button(demo, "Run again").click()
  await expect(button(demo, "Running pnpm test")).toBeVisible()
  await expect(output).toContainText("rounds a half cent")
  await expect.poll(gap).toBeLessThan(9)
  // Within 24px of the end still counts as the end, so there have to be more lines than that.
  await expect(output).toContainText("received 10.12")
  await output.hover()
  await galleryPage.page.mouse.wheel(0, -2000)
  await expect(output).toContainText("44 passed")
  await expect.poll(() => output.evaluate((node) => node.scrollTop)).toBe(0)
  story.then("folded while it finishes, it opens on the newest line")
  await button(demo, "Run again").click()
  await button(demo, "Running pnpm test").click()
  const failed = button(demo, "pnpm test exited with code 1")
  await expect(failed).toHaveAttribute("aria-expanded", "false")
  await failed.click()
  await expect(output).toBeVisible()
  await expect.poll(gap).toBeLessThan(9)
})

test("stack trace shows your frames and folds the framework's", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("stack-trace")
  await expect(demo.getByRole("listitem")).toHaveText([
    "formatArrival in /app/src/arrivals.ts:42",
    "/app/src/board.ts:17",
    "renderBoard in /app/src/board.ts:16"
  ])
  const frames = demo.getByRole("region", { name: "Framework frames" })
  await expect(frames).toBeHidden()
  await button(demo, "4 framework frames").click()
  await expect(frames).toContainText("Layer.handle in /app/node_modules/router")
  await button(demo, /^Failed: RangeError/).click()
  await expect(demo.getByRole("listitem")).toHaveCount(0)

  story.then("moving it draws it once, and a new stack is text, never markup")
  const trace = demo.locator("ui-stack-trace")
  await trace.evaluate((el) => {
    const { parentElement } = el
    el.remove()
    parentElement?.append(el)
  })
  await expect(button(demo, /^Failed: RangeError/)).toHaveCount(1)
  await trace.evaluate((el) => el.setAttribute("stack", "Error: <img src=x>\n    at go (/app/a.ts:1:2)"))
  await expect(button(demo, "Failed: Error: <img src=x>")).toBeVisible()
  await expect(demo.getByRole("listitem")).toHaveText(["go in /app/a.ts:1"])
  await expect(demo.locator("img")).toHaveCount(0)
})

test("open in chat: links carry the question, and a blank one opens nothing", async ({
  context,
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await context.route(/claude\.ai/, (route) => route.fulfill({ body: "ok" }))
  await galleryPage.goto("open-in-chat")
  const trigger = button(demo, "Open in chat")
  const question = demo.getByRole("textbox", { name: "Question" })
  await question.fill("Is 5 > 3 & why?")
  await trigger.press("Enter")
  const claude = page.getByRole("menuitem", { name: /^Open in Claude/ })
  await expect(page.getByRole("menuitem")).toHaveCount(6)
  await expect(claude).toHaveAttribute("href", "https://claude.ai/new?q=Is+5+%3E+3+%26+why%3F")
  await page.keyboard.press("ArrowDown")
  await expect(claude).toBeFocused()
  const popup = context.waitForEvent("page")
  await page.keyboard.press("Enter")
  expect(new URL((await popup).url()).searchParams.get("q")).toBe("Is 5 > 3 & why?")
  await expect(page.getByRole("menu")).toHaveCount(0)
  await question.fill("  ")
  await expect(trigger).toBeDisabled()
})

test("persona shows and says the state chosen", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("persona")

  for (const state of ["Idle", "Listening", "Thinking", "Speaking", "Asleep"]) {
    await demo.getByRole("radio", { name: state }).click()
    await expect(demo.getByRole("img", { name: `Assistant is ${state.toLowerCase()}` })).toHaveCount(4)
  }
})

test("prompt input attaches within its limits, sends and stops", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo, page } = galleryPage
  await galleryPage.goto("prompt-input")
  const field = demo.getByRole("textbox", { name: "Message" })
  const files = demo.locator("ui-file-input-item")
  const note = demo.locator("output")

  const pick = async (...picked: Array<ReturnType<typeof file>>) => {
    const chooser = page.waitForEvent("filechooser")
    await button(demo, "Attach files").click()
    await (await chooser).setFiles(picked)
  }

  story.given("a blank prompt, which Enter doesn't send")
  await field.press("Enter")
  await expect(note).toContainText("Up to 3 files")
  await expect(field).toHaveValue("")

  story.when("files come from the picker, a drop and a paste")
  await pick(file("big.txt", 5_000_001), file("a.txt"))
  await expect(note).toContainText("some were left out")
  await expect(files).toHaveCount(1)
  await button(demo, /a\.txt/).click()
  await expect(files).toHaveCount(0)
  await give(field, "drop")
  await give(field, "paste")
  await expect(files).toHaveCount(2)
  expect(await give(field, "paste", "Tide 14:20"), "cells with a picture of them paste as text").toBe(false)
  await expect(files).toHaveCount(2)

  story.then("Enter sends, but not while composing or with Shift")
  await field.fill("Is this clear?")
  await field.dispatchEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true })
  await field.press("Shift+Enter")
  await expect(field).toHaveValue("Is this clear?\n")
  await field.press("Enter")
  await expect(note).toHaveText("Sent, with 2 files. Replying…")
  await expect(field).toHaveValue("")
  await expect(files).toHaveCount(0)

  story.then("nothing is sent over a reply, and Stop keeps focus on the button")
  await field.fill("Another")
  await field.press("Enter")
  await expect(field).toHaveValue("Another")
  await button(demo, "Stop").click()
  await expect(note).toHaveText("Stopped.")
  await expect(button(demo, "Send")).toBeFocused()
  await button(demo, "Send").click()
  await expect(note).toHaveText("Sent, with 0 files. Replying…")
})

test("suggestion sends its label and leaves the draft alone", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("suggestion")
  const field = demo.getByRole("textbox", { name: "Message" })
  await field.fill("half a thought")

  for (const suggestion of await demo.getByRole("group", { name: "Suggestions" }).getByRole("button").all()) {
    await suggestion.press("Enter")
    await expect(demo.getByRole("status")).toHaveText(`Sent “${await suggestion.innerText()}”`)
    await expect(field).toBeFocused()
  }

  await expect(field).toHaveValue("half a thought")
  await button(demo, "Send").click()
  await expect(demo.getByRole("status")).toHaveText("Sent “half a thought”")
  await expect(field).toHaveValue("")
})

test.describe("a previewed page that throws", () => {
  test.use({ allowedErrors: /Booking isn't built yet/ })

  test("web preview browses, refuses other sites and logs", async ({ galleryPage }, testInfo) => {
    story.init(testInfo)
    const { demo, page } = galleryPage
    await galleryPage.goto("web-preview")
    const frame = demo.frameLocator("iframe")
    const address = demo.getByRole("textbox", { name: "Address" })
    const log = demo.getByRole("log")
    await expect(demo.locator("iframe")).toHaveAttribute("sandbox", "allow-scripts")
    await expect(button(demo, "Back")).toBeDisabled()
    story.then("the page inside can't read the address of the page around it")
    await expect(frame.getByRole("heading").first()).toBeVisible()
    expect(await frame.locator("body").evaluate((el) => el.baseURI + el.ownerDocument.referrer)).not.toContain("http")
    await button(demo, /^Console/).click()
    await expect(log).toContainText("Loaded the tide table")
    story.then("its log starts over when the page moves it")
    await demo.locator("ui-web-preview").evaluate((el) => {
      const { parentElement } = el
      el.remove()
      parentElement?.append(el)
    })
    await expect(log.getByText("No reading from the outer buoy")).toHaveCount(1)
    await expect(log).toContainText("Warning: No reading from the outer buoy")
    await frame.getByRole("button", { name: "Check my boat" }).click()
    await expect(log).toContainText("until 12:20")

    story.when("another window claims to be the page")
    await page.evaluate(() => window.postMessage({ type: "console", level: "error", text: "forged" }, "*"))
    await page.evaluate(() => window.postMessage({ type: "link", path: "/berths" }, "*"))
    await frame.getByRole("button", { name: "Check my boat" }).click()
    await expect(log.getByText("until 12:20")).toHaveCount(2)
    await expect(log).not.toContainText("forged")
    await expect(address).toHaveValue("http://localhost:3000/")

    story.when("someone follows links and goes back and forward")
    await frame.getByRole("link", { name: "Berths" }).click()
    await expect(address).toHaveValue("http://localhost:3000/berths")
    await expect(log).not.toContainText("Loaded the tide table")
    await frame.getByRole("button", { name: "Book B12" }).click()
    await expect(log).toContainText(/Error: (Uncaught )?Error: Booking isn't built yet/)
    await button(demo, "Reload").click()
    await expect(log).not.toContainText("Booking")
    await button(demo, "Back").click()
    await expect(frame.getByRole("heading", { name: "High tide at 10:12" })).toBeVisible()
    await button(demo, "Forward").click()
    await expect(button(demo, "Forward")).toBeFocused()
    const berths = frame.getByRole("heading", { name: "Three berths free" })
    await expect(berths).toBeVisible()

    story.then("an address on another site is refused, and Escape puts the page's own back")
    await address.fill("https://example.com/")
    await address.press("Enter")
    await expect(demo.getByRole("status")).toContainText("Only pages of")
    await expect(berths).toBeVisible()
    await address.press("Escape")
    await expect(address).toHaveValue("http://localhost:3000/berths")
    await expect(demo.getByRole("status")).toBeEmpty()
    await address.fill("/prices")
    await address.press("Enter")
    await expect(frame.getByRole("heading", { name: "Not found" })).toBeVisible()
    await expect(button(demo, "Forward")).toBeDisabled()

    story.then("no link takes the frame away from the pages it was given")
    await address.fill("/")
    await address.press("Enter")
    const main = frame.locator("main")
    const add = (html: string) => main.evaluate((node, markup) => node.insertAdjacentHTML("beforeend", markup), html)
    await add(`<a href="#low">Jump</a><div style="height:2000px"></div><h2 id="low">Low water</h2>`)
    await frame.getByRole("link", { name: "Jump" }).click()
    await expect(frame.getByRole("heading", { name: "Low water" })).toBeInViewport()
    await add(`<a href="https://example.invalid/away">Elsewhere</a>`)
    await frame.getByRole("link", { name: "Elsewhere" }).click()
    await expect(log).toContainText("https://example.invalid/away didn't open")

    const post = (report: Record<string, string>) =>
      main.evaluate((_, message) => parent.postMessage(message, "*"), report)

    await post({ type: "link", path: "//other.invalid/x" })
    await expect(log).toContainText("//other.invalid/x didn't open")
    await post({ type: "link", path: "blob:http://localhost:3000/x" })
    await expect(log).toContainText("blob:http://localhost:3000/x didn't open")
    await post({ type: "console", level: "log", text: "x".repeat(5000) })
    await expect(log.getByText("xxxx")).toHaveText("x".repeat(2000))
    await post({ type: "console", level: "log", text: "<b>bold</b>" })
    await expect(log).toContainText("<b>bold</b>")
    await expect(address).toHaveValue("http://localhost:3000/")
    await add(`<a href="berths?day=2">Day two</a>`)
    await frame.getByRole("link", { name: "Day two" }).click()
    await expect(address).toHaveValue("http://localhost:3000/berths?day=2")
    await expect(berths).toBeVisible()
  })
})

test("web preview shows a new origin, and ignores reports it can't read", async ({ galleryPage }, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("web-preview")
  const main = demo.frameLocator("iframe").locator("main")
  const address = demo.getByRole("textbox", { name: "Address" })
  story.when("the page posts things that aren't reports")
  await main.evaluate(() => {
    for (const report of [
      null,
      7,
      "link",
      { type: "link" },
      { type: "link", path: { toString: "x" } },
      { type: "console", level: "fatal", text: "no" },
      { type: "console", level: "log", text: ["no"] },
      { type: "console", level: "log", text: "last" }
    ]) {
      parent.postMessage(report, "*")
    }
  })
  await button(demo, /^Console/).click()
  await expect(demo.getByRole("log").locator("p").last()).toHaveText("last")
  await expect(demo.getByRole("log")).not.toContainText("no")
  await expect(address).toHaveValue("http://localhost:3000/")
  story.when("the pages move to another origin")
  await demo.locator("ui-web-preview").evaluate((el) => el.setAttribute("origin", "http://localhost:4000"))
  await expect(address).toHaveValue("http://localhost:4000/")
  await address.press("Enter")
  await expect(demo.getByRole("status")).toBeEmpty()
})

test("web preview finds a page however its path is written, and keeps 200 addresses", async ({
  galleryPage
}, testInfo) => {
  story.init(testInfo)
  const { demo } = galleryPage
  await galleryPage.goto("web-preview")
  const preview = demo.locator("ui-web-preview")
  const body = demo.frameLocator("iframe").locator("body")
  const address = demo.getByRole("textbox", { name: "Address" })
  story.given("pages set from a script")
  await preview.evaluate((el) =>
    Object.assign(el, {
      pages: { "/": "home", "/café": "menu", "/my page": "mine", "/search": "search", "/search?q=a": "found" }
    })
  )
  await expect(body).toHaveText("home")

  for (const [path, text] of [
    ["/caf%C3%A9#prices", "menu"],
    ["/café", "menu"],
    ["/my%20page", "mine"],
    ["/search?q=a", "found"],
    ["/search?q=b", "search"],
    ["//café", /Not found/],
    ["/constructor", /Not found/]
  ] as const) {
    await address.fill(path)
    await address.press("Enter")
    await expect(body).toHaveText(text)
  }

  story.then("the history keeps the last 200 addresses")
  await address.evaluate((field: HTMLInputElement) => {
    for (let index = 0; index < 205; index += 1) {
      field.value = `/page-${index}`
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    }
  })
  await expect(address).toHaveValue("http://localhost:3000/page-204")
  const back = button(demo, "Back")
  await back.evaluate((el: HTMLButtonElement) => {
    for (let index = 0; index < 198; index += 1) {
      el.click()
    }
  })
  await expect(back).toBeEnabled()
  await back.click()
  await expect(back).toBeDisabled()
  await expect(address).toHaveValue("http://localhost:3000/page-5")
})
