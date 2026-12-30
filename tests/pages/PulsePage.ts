import type { Page } from "@playwright/test"
import { AgentBridge } from "../components/AgentBridge"
import { StepGrid } from "../components/StepGrid"

/** examples/pulse: the composer. */
export class PulsePage {
  constructor(readonly page: Page) {}

  get grid() {
    return new StepGrid(this.page.getByRole("grid", { name: "Steps" }))
  }

  get agent() {
    return new AgentBridge(this.page, "pulse")
  }

  get playButton() {
    return this.page.getByRole("button", { name: "Play" })
  }

  get outputLevel() {
    return this.page.getByRole("meter", { name: "Output", exact: true })
  }

  /** The lowest and highest output level over a stretch of time. */
  async outputOver(milliseconds: number) {
    return this.outputLevel.evaluate(async (meter, wait) => {
      const levels: number[] = []
      for (const end = performance.now() + wait; performance.now() < end;) {
        levels.push(Number(meter.getAttribute("aria-valuenow")))
        await new Promise(requestAnimationFrame)
      }
      return { lowest: Math.min(...levels), highest: Math.max(...levels) }
    }, milliseconds)
  }

  get tempoReadout() {
    return this.page.getByRole("group", { name: "Tempo" }).locator('[data-slot="slider-value"]')
  }

  get loadedEntries() {
    return this.page.getByText(/^Entries loaded:/)
  }

  async goto(hash = "") {
    await this.page.goto(`examples/pulse/${hash}`)
    // Pulse exposes its agent bridge as boot's last step, after every listener is attached.
    await this.agent.ready()
  }

  async play() {
    await this.playButton.click()
  }

  sectionChoice(name: string) {
    return this.page.getByRole("radiogroup", { name: "Active section" }).getByRole("radio", { name, exact: true })
  }

  async chooseSection(name: string) {
    await this.sectionChoice(name).click()
  }

  barChoice(bar: number) {
    return this.page
      .getByRole("radiogroup", { name: "Bar", exact: true })
      .getByRole("radio", { name: String(bar), exact: true })
  }

  async sectionMenu(item: "Add section" | "Duplicate section" | "Remove section") {
    await this.page.getByRole("menuitem", { name: "Section", exact: true }).click()
    await this.page.getByRole("menuitem", { name: item, exact: true }).click()
  }

  get sectionName() {
    return this.page.getByRole("textbox", { name: "Section name" })
  }

  /** The slider that sets how many bars the open section has. */
  get barsInSection() {
    return this.page.getByRole("slider", { name: "Bars in section" })
  }

  /** The note editor: a row per pitch of the chosen track. */
  get noteEditor() {
    return new StepGrid(this.page.getByRole("grid", { name: "Note editor" }))
  }

  get barAsText() {
    return this.page.getByRole("textbox", { name: "Bar as text" })
  }

  get score() {
    return this.page.getByRole("textbox", { name: "The whole song as text" })
  }

  get songOrder() {
    return this.page.getByRole("textbox", { name: "Song order" })
  }

  get position() {
    return this.page.getByText(/^Bar \d+ of \d+/)
  }

  picker(label: "Genre" | "Meter" | "Track" | "Instrument" | "Note length") {
    return this.page.getByRole("combobox", { name: label, exact: true })
  }

  async pick(label: "Genre" | "Meter" | "Track" | "Instrument" | "Note length", option: string) {
    await this.picker(label).click()
    await this.page.getByRole("option", { name: option, exact: true }).click()
  }

  async chooseKit(name: string) {
    await this.page.getByRole("menuitem", { name: "Kit", exact: true }).click()
    await this.page.getByRole("menuitemradio", { name }).click()
  }

  kitChoice(name: string) {
    return this.page.getByRole("menuitemradio", { name, includeHidden: true })
  }

  async undo() {
    await this.page.getByRole("menuitem", { name: "Song", exact: true }).click()
    await this.page.getByRole("menuitem", { name: "Undo", exact: true }).click()
  }

  async exportWav() {
    const download = this.page.waitForEvent("download")
    await this.page.getByRole("menuitem", { name: "Song", exact: true }).click()
    await this.page.getByRole("menuitem", { name: "Export WAV", exact: true }).click()
    return download
  }

  async reload() {
    await this.page.reload()
    await this.agent.ready()
  }

  shareHash() {
    return this.page.evaluate(() => location.hash)
  }

  /** The song as the share link holds it: its score. */
  async linkedScore() {
    return new URLSearchParams((await this.shareHash()).slice(1)).get("score") ?? ""
  }

  /** One track of one section as the share link's score writes it. */
  async linkedTrack(section: string, track: string) {
    const bar = (await this.linkedScore()).split(`[${section}]\n`)[1]?.split("\n[")[0] ?? ""
    return bar
      .split("\n")
      .find((line) => line.startsWith(`${track}: `))
      ?.slice(track.length + 2)
  }

  /** The brand token and what two components actually paint with it. */
  async paintedAccent() {
    return this.page.evaluate(() => ({
      token: getComputedStyle(document.documentElement).getPropertyValue("--ds-accent").trim(),
      onCell: getComputedStyle(document.querySelector('[role="gridcell"][aria-selected="true"]')!).backgroundColor,
      playBorder: getComputedStyle(document.querySelector("button[aria-pressed]")!).borderColor
    }))
  }
}
