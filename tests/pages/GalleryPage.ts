import type { Locator, Page } from "@playwright/test"

/** docs/gallery/<name>.html: one component, its demo and its markup. */
export class GalleryPage {
  constructor(readonly page: Page) {}

  /** The demo box; ask it for the component's roles. Popups open inside it or in the page. */
  get demo(): Locator {
    return this.page.getByRole("region", { name: "Demo", exact: true })
  }

  async goto(name: string): Promise<void> {
    await this.page.goto(`gallery/${name}.html`)
    // Interact only once every ui-* element is defined.
    await this.page.waitForFunction(
      () => ![...document.querySelectorAll(":not(:defined)")].some((el) => el.localName.startsWith("ui-"))
    )
  }

  /** Controls in the demo with no accessible name, as their markup. */
  async unnamedControls(): Promise<Array<string>> {
    const controls = await this.demo
      .locator(
        "button, input:not([type=hidden], [aria-hidden=true]), select, textarea, a[href], [role=slider], [role=grid], [role=listbox]"
      )
      .filter({ visible: true })
      .all()

    const unnamed: Array<string> = []

    for (const control of controls) {
      const [line = ""] = (await control.ariaSnapshot()).split("\n")

      if (!line.includes('"')) {
        unnamed.push(await control.evaluate((el) => el.outerHTML.slice(0, 160)))
      }
    }

    return unnamed
  }

  /** How far (px) the page scrolls sideways. */
  sidewaysScroll(): Promise<number> {
    return this.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  }
}
