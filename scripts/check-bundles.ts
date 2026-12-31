/**
 * What each component costs an app that imports only it. Bundles every entry alone from the built package, as an
 * app's bundler would, then fails if tree shaking dropped its tag or it outgrew its limit. Run after `pnpm build`.
 */
import { globSync, readFileSync } from "node:fs"
import { basename, join } from "node:path"
import { gzipSync } from "node:zlib"
import { chromium } from "@playwright/test"
import { build } from "vite"

const root = join(import.meta.dirname, "..")

const names = (pattern: string, extension: string) =>
  globSync(join(root, pattern)).map((file) => basename(file, extension))

/** Gzipped kB, ui-sdk's shared core (about 16) included. A popup or a list from ui-sdk brings more. */
const OWN_LIMIT = 30
const STOCK_LIMIT = 90

/** This package's components, except those built on ui-sdk's Command, which carries a dialog and a list. */
const own = new Set(
  globSync(join(root, "src/components/*.ts"))
    .filter((file) => !readFileSync(file, "utf8").includes('import "@ui-sdk/web/command"'))
    .map((file) => basename(file, ".ts"))
)

async function bundle(imports: Array<string>) {
  const app = "virtual:app"
  const source = imports.map((name) => `import ${JSON.stringify(join(root, "dist/entries", `${name}.js`))}`)

  const result = await build({
    configFile: false,
    logLevel: "error",
    plugins: [
      {
        name: "app",
        enforce: "pre",
        resolveId: (id) => (id === app ? id : null),
        load: (id) => (id === app ? source.join("\n") : null)
      }
    ],
    build: { write: false, rolldownOptions: { input: app, output: { format: "es", codeSplitting: false } } }
  })

  const [output] = [result].flat()

  if (!("output" in output)) {
    throw new Error("The build gave no output")
  }

  return output.output[0].code
}

const size = (code: string) => gzipSync(code).length / 1000
const browser = await chromium.launch()
const page = await browser.newPage()
const failures: Array<string> = []
const rows: Array<{ name: string; kB: number }> = []
const entries = names("dist/entries/*.js", ".js")

for (const name of entries) {
  const code = await bundle([name])
  const kB = size(code)
  const limit = own.has(name) ? OWN_LIMIT : STOCK_LIMIT
  rows.push({ name, kB })

  await page.goto("about:blank")
  await page.addScriptTag({ type: "module", content: code })

  if (!(await page.evaluate((tag) => customElements.get(tag) !== undefined, `ui-${name}`))) {
    failures.push(`${name}: <ui-${name}> isn't defined after importing it alone`)
  }

  if (kB > limit) {
    failures.push(`${name}: ${kB.toFixed(1)} kB is over its limit of ${limit} kB`)
  }
}

await browser.close()

for (const { name, kB } of rows.sort((a, b) => b.kB - a.kB)) {
  console.log(`${kB.toFixed(1).padStart(6)} kB  ${name}`)
}

console.log(
  `${size(await bundle(entries))
    .toFixed(1)
    .padStart(6)} kB  all ${entries.length} together`
)

if (failures.length > 0) {
  console.error(`\n${failures.join("\n")}`)
  process.exitCode = 1
}
