import { existsSync } from "node:fs"
import { join } from "node:path"
import type { Plugin } from "vite"
import { galleryIndex, galleryItem, galleryItems, galleryPage, gallerySources } from "./scripts/gallery.ts"

const assets = { theme: "/src/theme.css?direct", styles: "/src/styles", loader: "/src/loader.ts" }

function pageFor(name: string) {
  if (name === "" || name === "index.html") {
    return galleryIndex(galleryItems(), assets)
  }

  const file = join(import.meta.dirname, "gallery", name)

  return /^[\w-]+\.html$/.test(name) && existsSync(file)
    ? galleryPage(galleryItem(file), assets, gallerySources())
    : null
}

/** Serves the gallery from its sources in `pnpm dev`, at /gallery/, without building the CDN. */
export function galleryDevPlugin(): Plugin {
  return {
    name: "ui-sdk-elements:gallery",
    configureServer(server) {
      server.middlewares.use("/gallery", (request, response, next) => {
        // The pages link to each other relatively, so the index needs its final slash.
        if (request.originalUrl === "/gallery") {
          response.writeHead(302, { Location: "/gallery/" })

          return response.end()
        }

        const name = new URL(request.url ?? "/", "http://localhost").pathname.slice(1)

        const html = pageFor(name)

        if (html === null) {
          return next()
        }

        response.setHeader("Content-Type", "text/html")
        response.end(html)
      })
    }
  }
}
