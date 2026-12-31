import assert from "node:assert/strict"
import { join } from "node:path"
import { test } from "node:test"
import { galleryItem, gallerySources, needsOf } from "./gallery.ts"

const sources = gallerySources()

const stylesOf = (name: string) =>
  needsOf(galleryItem(join(import.meta.dirname, `../gallery/${name}.html`)).markup, sources).styles

void test("a page lists the stylesheets of what it shows, and no others", () => {
  assert.deepEqual(stylesOf("signature-pad"), ["button", "signature-pad"])
  assert.deepEqual(stylesOf("badge"), ["badge", "button"])
  assert.deepEqual(stylesOf("sheet"), ["button", "dialog", "field", "sheet"])
})

void test("a page lists the styles of parts its script adds", () => {
  assert.ok(stylesOf("gantt").includes("button"), "the text only screen readers get is styled in button.css")
  assert.ok(stylesOf("stack-trace").includes("trace"))
  assert.ok(stylesOf("voice-selector").includes("command"))
})
