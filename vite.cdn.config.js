import { readFileSync } from "node:fs"
import { basename } from "node:path"
import { defineConfig } from "vite"
import { styleFiles } from "./scripts/gallery.ts"
import { elementsCdn } from "./src/vite.ts"

// This package's own CDN, built with the same plugin anyone uses for theirs.
export default defineConfig({
  plugins: [
    elementsCdn({
      entries: "src/entries/*.ts",
      tag: (fileName) => `ui-${fileName}`,
      theme: "src/theme.css",
      runtime: true
    }),
    {
      // Beside theme.css, not in it: a page with one toggle shouldn't fetch the styles of every component.
      name: "ui-sdk-elements:gallery-css",
      generateBundle() {
        const styles = styleFiles().map((file) => ({ name: basename(file), source: readFileSync(file, "utf8") }))

        for (const { name, source } of styles) {
          this.emitFile({ type: "asset", fileName: `styles/${name}`, source })
        }

        this.emitFile({ type: "asset", fileName: "gallery.css", source: styles.map(({ source }) => source).join("\n") })
      }
    }
  ]
})
