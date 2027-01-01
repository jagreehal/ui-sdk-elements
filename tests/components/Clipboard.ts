import type { Page } from "@playwright/test"

/** Lets the page use the clipboard. Only Chromium grants it to a test, so elsewhere the page gets one in memory. */
export async function allowClipboard(page: Page): Promise<void> {
  if (page.context().browser()?.browserType().name() === "chromium") {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"])

    return
  }

  await page.addInitScript(() => {
    let held = ""

    navigator.clipboard.writeText = (text) => {
      held = text

      return Promise.resolve()
    }

    navigator.clipboard.readText = () => Promise.resolve(held)
  })
}

export const readClipboard = (page: Page): Promise<string> => page.evaluate(() => navigator.clipboard.readText())
