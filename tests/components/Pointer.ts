import { test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

export type Point = { x: number; y: number }

type Box = Point & { width: number; height: number; midX: number; midY: number }

type Offset = [dx: number, dy: number]

/** A place in an element, from 0 to 1 each way. */
type Part = [x: number, y: number]

/** An element's box on screen, and its middle. */
export async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()

  if (!box) {
    throw new Error(`${locator.toString()} isn't on screen`)
  }

  return { ...box, midX: box.x + box.width / 2, midY: box.y + box.height / 2 }
}

export async function centerOf(locator: Locator): Promise<Point> {
  const { midX, midY } = await boxOf(locator)

  return { x: midX, y: midY }
}

/** Presses the mouse on one spot and moves it by some pixels, still held. */
export async function drag(page: Page, from: Point, [dx, dy]: Offset): Promise<void> {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + dx, from.y + dy, { steps: 8 })
}

/** Presses at one part of an element and lets go at another. */
export async function dragAcross(target: Locator, from: Part, to: Part): Promise<void> {
  await target.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await boxOf(target)
  const start = { x: x + from[0] * width, y: y + from[1] * height }
  await drag(target.page(), start, [(to[0] - from[0]) * width, (to[1] - from[1]) * height])
  await target.page().mouse.up()
}

type Finger = {
  send: (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: Array<Point>) => Promise<void>
  /** Touches one spot and moves by some pixels, still down. */
  drag: (from: Point, by: Offset) => Promise<void>
  lift: () => Promise<void>
}

/** Fingers, as the browser hears them: what they do on their way to the page, like scrolling it, happens too. */
export async function touch(page: Page): Promise<Finger> {
  test.skip(page.context().browser()?.browserType().name() !== "chromium", "Playwright drives fingers in Chromium only")
  const session = await page.context().newCDPSession(page)

  const send: Finger["send"] = async (type, touchPoints) => {
    await session.send("Input.dispatchTouchEvent", { type, touchPoints })
  }

  return {
    send,
    drag: async (from, [dx, dy]) => {
      await send("touchStart", [from])

      for (let step = 1; step <= 8; step += 1) {
        await send("touchMove", [{ x: from.x + (dx * step) / 8, y: from.y + (dy * step) / 8 }])
      }
    },
    lift: () => send("touchEnd", [])
  }
}

/** How many animations inside run now. */
export const running = (locator: Locator): Promise<number> =>
  locator.evaluate(
    (element) =>
      element.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running").length
  )
