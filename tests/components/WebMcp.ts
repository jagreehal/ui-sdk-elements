import type { Page } from "@playwright/test"

import type { ActResult, AgentEntry, AgentStep } from "./AgentBridge"

export type WebMcpTool = { name: string; description: string; inputSchema: string }

/** What the tools take: act steps; query text, within and kind; Pulse's write_score a score, edit_score its changes, and either play. */
export type ToolInput = {
  steps?: AgentStep[]
  text?: string
  within?: string
  kind?: string
  score?: string
  changes?: string
  play?: boolean
}

export type Sounds = {
  notation: string
  advice: string
  instruments: Record<string, string[]>
  genres: string[]
  example: string
}
export type Written = {
  ok: boolean
  error?: string
  tracks?: string[]
  sections?: string[]
  bars?: number
  seconds?: number
  warnings?: string[]
}

declare global {
  // Pulse declares what it registers with (examples/pulse/webmcp.ts); these are what a browser agent calls.
  interface ModelContext {
    getTools(): Promise<WebMcpTool[]>
    executeTool(tool: { name: string }, input: string): Promise<string>
  }
}

/**
 * Bundled Chromium has no `document.modelContext`, so the default lane installs this double before any page
 * script runs. It follows Chrome: `inputSchema` comes back as a JSON string, input goes in as JSON, and a
 * handler that throws surfaces as `UnknownError`.
 */
export async function installWebMcpDouble(page: Page) {
  await page.addInitScript(() => {
    type Tool = {
      name: string
      description: string
      inputSchema?: object
      execute(input: ToolInput): object | string | Promise<object | string>
    }
    const registry = new Map<string, Tool>()
    const fail = (name: string, message: string): never => {
      const error = new Error(message)
      error.name = name
      throw error
    }
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: {
        async registerTool(tool: Tool, options?: { signal?: AbortSignal }) {
          if (registry.has(tool.name)) fail("InvalidStateError", `Duplicate: ${tool.name}`)
          registry.set(tool.name, tool)
          options?.signal?.addEventListener("abort", () => registry.delete(tool.name))
        },
        async getTools() {
          return [...registry.values()]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((tool) => ({
              name: tool.name,
              description: tool.description,
              inputSchema: JSON.stringify(tool.inputSchema ?? {})
            }))
        },
        async executeTool(tool: { name: string }, inputJson: string) {
          let input: ToolInput
          try {
            input = JSON.parse(inputJson)
          } catch {
            return fail("UnknownError", "Failed to parse input arguments")
          }
          try {
            const result = await registry.get(tool.name)!.execute(input)
            return result instanceof Object ? JSON.stringify(result) : String(result)
          } catch {
            return fail(
              "UnknownError",
              "Tool was executed but the invocation failed. For example, the script function threw an error"
            )
          }
        }
      }
    })
  })
}

/** What a browser agent sees and calls through WebMCP. */
export class WebMcp {
  constructor(private readonly page: Page) {}

  async tools(): Promise<WebMcpTool[]> {
    return this.page.evaluate(() => document.modelContext!.getTools())
  }

  /** Calls `act` the way a browser agent does and parses its JSON answer. */
  async act(steps: AgentStep[]): Promise<ActResult> {
    const result: ActResult = JSON.parse(await this.#call("act", { steps }))
    return result
  }

  /** What a browser agent reads first: every named component, its state, actions and items. */
  async snapshot(): Promise<AgentEntry[]> {
    const result: AgentEntry[] = JSON.parse(await this.#call("snapshot", {}))
    return result
  }

  /** Pulse's own tools: what a song can be made of, the song, and a new song. */
  async listSounds(): Promise<Sounds> {
    const result: Sounds = JSON.parse(await this.#call("list_sounds", {}))
    return result
  }

  async readScore(): Promise<{ score: string; playing: boolean }> {
    const result: { score: string; playing: boolean } = JSON.parse(await this.#call("read_score", {}))
    return result
  }

  async writeScore(score: string, play = false): Promise<Written> {
    const result: Written = JSON.parse(await this.#call("write_score", { score, play }))
    return result
  }

  async editScore(changes: string, play = false): Promise<Written> {
    const result: Written = JSON.parse(await this.#call("edit_score", { changes, play }))
    return result
  }

  async #call(name: string, input: ToolInput): Promise<string> {
    return this.page.evaluate(
      async ({ name, input }) => {
        const context = document.modelContext!
        const tool = (await context.getTools()).find((t) => t.name === name)
        if (!tool) throw new Error(`No WebMCP tool "${name}"`)
        return context.executeTool(tool, JSON.stringify(input))
      },
      { name, input }
    )
  }
}
