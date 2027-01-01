import { globSync } from "node:fs"
import { basename, join } from "node:path"
import { story } from "executable-stories-playwright"
import { expect, test } from "./fixtures"

story.feature({
  title: "The gallery: every component on a page of its own",
  narrative:
    "Each gallery/<name>.html is one component's demo and the markup to copy. Every page must load without errors, " +
    "define its tags, name its controls and fit a phone.",
  tags: ["gallery", "components"]
})

const names = globSync(join(import.meta.dirname, "../gallery/*.html"))
  .map((file) => basename(file, ".html"))
  .sort()

for (const name of names) {
  test(`${name}: loads, names its controls and fits a phone`, async ({ galleryPage }, testInfo) => {
    story.init(testInfo)
    story.given(`the ${name} page on a phone`)
    await galleryPage.page.setViewportSize({ width: 390, height: 800 })
    await galleryPage.goto(name)
    await expect(galleryPage.demo).toBeVisible()
    story.then("every control has a name, and the page doesn't scroll sideways")
    expect(await galleryPage.unnamedControls()).toEqual([])
    await expect.poll(() => galleryPage.sidewaysScroll()).toBe(0)
  })
}
