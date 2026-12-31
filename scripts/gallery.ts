/**
 * The gallery: one page per component, from `gallery/<name>.html`. Each file is the demo's markup under a first line of
 * `<!-- Title | Category | What it is -->`, and the page shows that markup as the code to copy.
 */
import { existsSync, globSync, readFileSync } from "node:fs"
import { basename, join } from "node:path"
import packageJson from "../package.json" with { type: "json" }

const root = join(import.meta.dirname, "..")

export type GalleryItem = { name: string; title: string; category: string; description: string; markup: string }

/** Every component's own styles, in the order they're joined into `gallery.css`. */
export const styleFiles = (): Array<string> => globSync(join(root, "src/styles/*.css")).sort()

/** A component's own modules, by name: its source and the local ones it's built from. */
function modulesOf(name: string): Map<string, string> {
  const file = join(root, "src/components", `${name}.ts`)

  if (!existsSync(file)) {
    return new Map()
  }

  const source = readFileSync(file, "utf8")
  const parts = [...source.matchAll(/from "\.\/([\w-]+)\.ts"/g)].flatMap(([, part]) => [...modulesOf(part)])

  return new Map([[name, source], ...parts])
}

/** The slots, or shared attributes, a selector starts with: what must be on the page for it to match. */
const marksOf = (selector: string) =>
  [
    ...(/^[\w-]*(?::(?:is|has)\((?:[^()]|\([^()]*\))*\)|\[[^\]]*\])/.exec(selector)?.[0] ?? "").matchAll(
      /\[data-(?:slot="([\w-]+)"|(icon|sr-only|sheet))/g
    )
  ].map(([, slot, shared]) => slot || shared)

export type GallerySources = { entries: Array<string>; styles: Array<{ name: string; marks: Set<string> }> }

/** The entries, longest name first, and what each stylesheet styles, as they are on disk now. */
export const gallerySources = (): GallerySources => ({
  entries: globSync(join(root, "src/entries/*.ts"))
    .map((file) => basename(file, ".ts"))
    .sort((a, b) => b.length - a.length),
  styles: styleFiles().map((file) => ({
    name: basename(file, ".css"),
    marks: new Set(
      readFileSync(file, "utf8")
        .split("\n")
        .map((line) => line.trim().replace(/^@scope \(/, ""))
        .filter((line) => /[{,]$/.test(line))
        .flatMap((line) => marksOf(line))
    )
  }))
})

/** The slots a component's source writes: `data-slot`, `ui-` tags, and hyphenated names passed to its helpers. */
const slotsIn = (source: string) =>
  [...source.matchAll(/(?:data-slot"?[=:] ?\\?"|\.slot = "|<ui-|"ui-)([a-z][\w-]*)|"([a-z]\w*-[\w-]*)"/g)].map(
    ([, slot, name]) => slot || name
  )

export type GalleryNeeds = { entries: Array<string>; styles: Array<string> }

/** The entries and stylesheets a demo needs, so a page can load those and nothing else. */
export function needsOf(markup: string, { entries, styles }: GallerySources): GalleryNeeds {
  const tags = [...markup.matchAll(/<ui-([\w-]+)/g)].map(([, tag = ""]) => tag)

  const used = new Set(
    tags.flatMap((tag) => entries.find((entry) => tag === entry || tag.startsWith(`${entry}-`)) ?? [])
  )

  const modules = new Map([...used].flatMap((entry) => [...modulesOf(entry)]))
  const own = [...modules.values()].join("\n")

  const slots = new Set([
    ...tags,
    ...used,
    ...[...markup.matchAll(/data-slot="([\w-]+)"/g)].map(([, slot = ""]) => slot),
    ...slotsIn(own),
    ...["icon", "sr-only"].filter((mark) => `${markup}${own}`.includes(`data-${mark}`)),
    ...(own.includes("dataset.srOnly") ? ["sr-only"] : []),
    ...(markup.includes("data-sheet") ? ["sheet"] : [])
  ])

  return {
    entries: [...used].sort(),
    styles: styles
      .filter(({ marks, name }) => modules.has(name) || [...marks].some((mark) => slots.has(mark)))
      .map(({ name }) => name)
  }
}

export function galleryItem(file: string): GalleryItem {
  const source = readFileSync(file, "utf8")
  const [first = "", ...rest] = source.split("\n")

  const [title, category, description, ...extra] = first
    .replaceAll(/^<!--|-->$/g, "")
    .split("|")
    .map((part) => part.trim())

  if (!title || !category || !description || extra.length) {
    throw new Error(`${file}: the first line must be <!-- Title | Category | What it is -->`)
  }

  return { name: basename(file, ".html"), title, category, description, markup: rest.join("\n").trim() }
}

export const galleryItems = (): Array<GalleryItem> =>
  globSync(join(root, "gallery/*.html"))
    .map((file) => galleryItem(file))
    .sort((a, b) => a.title.localeCompare(b.title, "en"))

export const escapeHtml = (text: string): string => text.replaceAll(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** Where a page finds the built files. */
type Assets = { theme: string; styles: string; loader: string }

type PageFiles = Assets & { needed: Array<string> }

const page = (title: string, { loader, needed, styles, theme }: PageFiles, body: string) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)} · ui-sdk-elements</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="${theme}" />
${needed.map((name) => `    <link rel="stylesheet" href="${styles}/${name}.css" />`).join("\n")}
    <script type="module" src="${loader}"></script>
    <style>
      /* Arial at Sora's size, so the text keeps its place when Sora arrives. */
      @font-face { font-family: "Sora Fallback"; src: local("Arial"); size-adjust: 113.2%; ascent-override: 85.7%; descent-override: 25.6%; line-gap-override: 0%; }
      :root { --ds-font: "Sora", "Sora Fallback", sans-serif; }
      body { margin: 0; min-height: 100vh; font-family: var(--ds-font); color: var(--ds-ink); background: var(--ds-paper); }
      .gallery { max-width: 60rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
      .gallery > nav { font-size: 0.875rem; }
      .gallery a { color: var(--ds-accent); }
      .gallery > h1 { margin: 1.5rem 0 0.5rem; font-size: 2rem; line-height: 1.15; }
      .gallery > p { margin: 0 0 1.5rem; max-width: 44rem; line-height: 1.55; color: var(--ds-ink-soft); }
      .gallery-demo { position: relative; padding: 2rem 1.5rem; border: 1px solid var(--ds-line); border-radius: var(--ds-radius-lg); background: var(--ds-surface); }
      .gallery-code { margin-top: 1rem; }
      .gallery-code summary { cursor: pointer; font-weight: 600; font-size: 0.875rem; }
      .gallery-code pre { overflow: auto; max-height: 32rem; padding: 1rem; border: 1px solid var(--ds-line); border-radius: var(--ds-radius); background: var(--ds-surface); font: 0.8125rem/1.6 var(--ds-font-mono); }
      .gallery-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0.75rem; margin: 0 0 2rem; padding: 0; list-style: none; }
      .gallery-list a { display: block; height: 100%; box-sizing: border-box; padding: 0.875rem 1rem; border: 1px solid var(--ds-line); border-radius: var(--ds-radius); background: var(--ds-surface); color: inherit; text-decoration: none; }
      .gallery-list a:hover { border-color: var(--ds-accent); }
      .gallery-list span { display: block; margin-top: 0.25rem; font-size: 0.8125rem; line-height: 1.45; color: var(--ds-ink-soft); }
    </style>
  </head>
  <body>
    <main class="gallery">
${body}
    </main>
  </body>
</html>
`

const { version } = packageJson
const cdn = `https://cdn.jsdelivr.net/npm/ui-sdk-elements@${version}/dist/cdn`

const codeBlock = (title: string, code: string) =>
  `<details class="gallery-code"><summary>${title}</summary><pre tabindex="0"><code>${escapeHtml(code)}</code></pre></details>`

export function galleryPage(item: GalleryItem, assets: Assets, sources: GallerySources): string {
  const needs = needsOf(item.markup, sources)

  const links = [
    `<link rel="stylesheet" href="${cdn}/theme.css" />`,
    ...needs.styles.map((name) => `<link rel="stylesheet" href="${cdn}/styles/${name}.css" />`),
    ...(needs.entries.length > 0 ? [`<script type="module" src="${cdn}/loader.js"></script>`] : [])
  ]

  const imports = ["theme.css", ...needs.styles.map((name) => `styles/${name}.css`), ...needs.entries].map(
    (name) => `import "ui-sdk-elements/${name}"`
  )

  return page(
    item.title,
    { ...assets, needed: needs.styles },
    `<nav><a href="./index.html">All components</a></nav>
<h1>${escapeHtml(item.title)}</h1>
<p>${escapeHtml(item.description)}</p>
<section class="gallery-demo" aria-label="Demo">
${item.markup}
</section>
${codeBlock("Markup", item.markup)}
${codeBlock("Everything it needs, from the CDN", links.join("\n"))}
${codeBlock("Everything it needs, with a bundler", imports.join("\n"))}`
  )
}

export function galleryIndex(items: Array<GalleryItem>, assets: Assets): string {
  const categories = [...new Set(items.map((item) => item.category))].sort()

  const section = (category: string) => `<h2>${escapeHtml(category)}</h2>
<ul class="gallery-list">${items
    .flatMap((item) =>
      item.category === category
        ? `<li><a href="./${item.name}.html"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.description)}</span></a></li>`
        : []
    )
    .join("")}</ul>`

  return page(
    "Gallery",
    { ...assets, needed: [] },
    `<nav><a href="../index.html">All demos</a></nav>
<h1>Gallery</h1>
<p>${items.length} components in one theme. Each page has the markup to copy and the few files it needs. The same tokens restyle all of them.</p>
${categories.map((category) => section(category)).join("\n")}`
  )
}
