import { definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/web"
import { liveText } from "./live-text.ts"
import { bindConsole, bindPage, dataUrl, logLine } from "./previewed-page.ts"
import type { PageState } from "./previewed-page.ts"

// HTML, CSS and JavaScript to edit, with a live preview and its console. The page writes a named `<textarea>` for
// each file and whatever tabs hold them; edits run when the tabs that hold the preview change.

// `</style>` in a string would end the tag early.
const styled = (code: string) => `<style>${code.replaceAll(/<\/(?=style)/gi, String.raw`<\/`)}</style>`

/** One page from the files: `index.html`, with each stylesheet and script it links to by name put in its place. */
function buildPage(files: ReadonlyMap<string, string>): string {
  const codeOf = (path: string) => files.get(path.replace(/^\.\//, ""))

  return (codeOf("index.html") ?? "")
    .replaceAll(/<link\b[^>]*\bhref=(["'])([^"']+)\1[^>]*>/g, (tag: string, _quote: string, path: string) => {
      const code = codeOf(path)

      return code === undefined ? tag : styled(code)
    })
    .replaceAll(
      /<script\b[^>]*\bsrc=(["'])([^"']+)\1[^>]*>\s*<\/script>/g,
      (tag: string, quote: string, path: string) => {
        const code = codeOf(path)

        // A `src` rather than the tag's content keeps `defer` and `type="module"`.
        return code === undefined
          ? tag
          : tag.replace(`src=${quote}${path}${quote}`, `src="${dataUrl("text/javascript", code)}"`)
      }
    )
}

const sandbox = definePrimitive({
  name: "sandbox",
  state: (): PageState => ({ run: 0, lines: [] }),
  api: (context) => {
    let page: string | undefined
    const fields = () => [...(context.element("root")?.querySelectorAll<HTMLTextAreaElement>("textarea[name]") ?? [])]
    const build = () => buildPage(new Map(fields().map(({ name, value }) => [name, value])))

    const run = () => {
      page = build()
      context.store.set({ run: context.store.get().run + 1, lines: [] })
    }

    return {
      run,
      /** Runs the files if they changed since the last run. */
      refresh: () => {
        if (page !== build()) {
          run()
        }
      },
      page: () => (page ??= build()),
      /** Replaces a file's code, as typing it would. It runs with `run`. */
      write(name: string, code: string) {
        const field = fields().find((file) => file.name === name)

        if (!field) {
          throw new Error(
            `No file "${name}". Files: ${fields()
              .map((file) => file.name)
              .join(", ")}`
          )
        }

        field.value = code
        field.dispatchEvent(new Event("input", { bubbles: true }))
      },
      files: () => fields().map(({ name }) => ({ value: name, label: name })),
      output: () => context.store.get().lines.map(({ level, text }) => `${level}: ${text}`)
    }
  },
  slots: (slot) => ({
    root: slot({
      bind: (el, { api }) => {
        // `valuechange` doesn't bubble, so it's caught on the way down.
        const changed = (event: Event) => {
          if (event.target instanceof Element && event.target.querySelector("ui-sandbox-preview")) {
            api.refresh()
          }
        }

        el.addEventListener("valuechange", changed, true)

        return () => el.removeEventListener("valuechange", changed, true)
      }
    }),
    preview: slot({
      bind: (el, { api, store }) =>
        bindPage(el, store, {
          html: api.page,
          title: () => el.getAttribute("aria-label") ?? "Preview",
          follow: (href) => logLine(store, "warn", `This sandbox has one page, so ${href} didn't open.`)
        })
    }),
    console: slot({
      role: "log",
      attrs: () => ({ tabindex: "0", dir: "ltr" }),
      bind: (el, { store }) => bindConsole(el, store)
    }),
    count: slot({
      bind: (el, { store }) => liveText(el, store, ({ lines }) => String(lines.length))
    })
  }),
  agent: { actions: ["write", "run", "output"], items: (api) => api.files() }
})

createParts(sandbox, {
  root: { tag: "ui-sandbox", display: "block", api: ["write", "run", "output"] },
  preview: { tag: "ui-sandbox-preview", display: "block" },
  console: { tag: "ui-sandbox-console", display: "block" },
  count: "ui-sandbox-count"
})

export { buildPage }
