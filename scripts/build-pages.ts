/**
 * Sync built CDN assets into docs/ for GitHub Pages and refresh generated.html.
 * Run after `pnpm build`; `pnpm pages` does both.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { sampleSpec } from "../src/catalog.ts"
import { specToPage } from "../src/spec-html.ts"
import { galleryIndex, galleryItems, galleryPage, gallerySources } from "./gallery.ts"

const root = join(import.meta.dirname, "..")
const cdn = join(root, "dist/cdn")
const docs = join(root, "docs")
const ui = join(docs, "ui")

if (!existsSync(join(cdn, "loader.js"))) {
  console.error("Missing dist/cdn/loader.js. Run pnpm build first.")
  process.exit(1)
}

mkdirSync(docs, { recursive: true })

rmSync(ui, { recursive: true, force: true }) // drop stale hashed chunks from earlier builds

cpSync(cdn, ui, { recursive: true })

writeFileSync(join(docs, ".nojekyll"), "")

writeFileSync(
  join(docs, "generated.html"),
  specToPage(sampleSpec, {
    title: "Sample catalog page · ui-sdk-elements",
    assetsBase: "./ui/"
  })
)

const items = galleryItems()
const sources = gallerySources()
const assets = { theme: "../ui/theme.css", styles: "../ui/styles", loader: "../ui/loader.js" }
const gallery = join(docs, "gallery")

rmSync(gallery, { recursive: true, force: true })

mkdirSync(gallery)

writeFileSync(join(gallery, "index.html"), galleryIndex(items, assets))

for (const item of items) {
  writeFileSync(join(gallery, `${item.name}.html`), galleryPage(item, assets, sources))
}

console.log(`Wrote docs/ui/, docs/generated.html and docs/gallery/ (${items.length} components)`)
