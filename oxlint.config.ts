import autoAntiSlop from "auto-anti-slop"
import { defineConfig } from "oxlint"

export default defineConfig({
  ...autoAntiSlop,
  ignorePatterns: [
    ...autoAntiSlop.ignorePatterns,
    ".agents/**",
    ".claude/**",
    "dist/**",
    "docs/**",
    "playwright-report/**",
    "test-results/**"
  ],
  rules: {
    ...autoAntiSlop.rules,
    // It asks for toSorted(), which ES2022, the version this package ships, doesn't have.
    "unicorn/no-array-sort": "off"
  },
  overrides: [
    ...autoAntiSlop.overrides,
    { files: ["scripts/**"], rules: { "no-console": "off" } },
    // Only execCommand edits a textarea and keeps the browser's undo.
    { files: ["src/components/code-editor.ts"], rules: { "typescript/no-deprecated": "off" } }
  ]
})
