# Agent notes

## ui-sdk

Before using ui-sdk, follow the ui-sdk skill if it's installed, and read `node_modules/@ui-sdk/web/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/web/docs/core.md` by heading, and read `rendering.md` next to it.

## ui-sdk-elements

This package’s interaction behavior is ui-sdk’s. Follow the ui-sdk skill and docs for keyboard, focus, ARIA, and composition. Use this package for theme tokens (`src/theme.css`) and distribution.

Distribution is the package's core: `src/create-loader.ts` (`createLoader`, any tag prefix → entry) and `src/vite.ts` (`elementsCdn()`, builds a CDN from a folder of entries). This package's own CDN is one instance: `src/loader.ts` and `vite.cdn.config.js`. `examples/acme-cdn` proves the same plugin for someone else's components; keep its stories passing when either file changes.

## Branded components

- Style only through `--ds-*` tokens in `src/theme.css`; a brand is token overrides, never forked component CSS. Use the semantic tokens (`--ds-surface`, `--ds-on-accent`, `--ds-scrim`), not `--ds-white`, for surfaces and text on the accent.
- A component ui-sdk doesn't ship is composed from `@ui-sdk/core` in `src/components/<name>.ts` (copy `step-grid.ts`), exposed by `src/entries/<name>.ts` with a `ui-<name>` tag so the loader finds it, styled in `src/styles/<name>.css`, and given `agent.actions`.
- Name every control (root `aria-label` on sliders, tabs and accordions) so `createAgent().snapshot()` has no unnamed entries; `examples/*` stories check this.

## The gallery

- One page per component: `gallery/<name>.html`, whose first line is `<!-- Title | Category | What it is -->` and the rest is the markup to copy. `pnpm dev` serves them at `/gallery/`; `pnpm pages` builds them into `docs/gallery/`.
- Take the first that works: plain HTML with `data-slot`s (Card), ui-sdk's own tags (Radio Group), or a new element in `src/components/` with an entry.
- Styles go in `src/styles/<name>.css`, so each page loads only its own; `theme.css` is for what every page needs. Start each selector with the component's own slot: `needsOf` in `scripts/gallery.ts` reads those to list the stylesheets a page needs.
- Built for touch too: put a hover color inside `@media (hover: hover)`, give small controls a hit area of 24px or more, and time movement with `--ds-ease-out`. A button whose label changes gets a `min-width` that fits the longest one. `theme.css` sets 16px fields and the pressed state.
- An entry imports its module for its side effect (`import "../components/x.ts"`), so bundlers keep the tag. `pnpm check:bundles` checks each one.
- Behaviour tests are in `tests/gallery/`; `tests/gallery.story.spec.ts` checks every page.

## Generative pages (catalog)

To construct a page from components (json-render style):

1. Read `src/catalog.ts` or call `catalog.prompt()` — only those types are allowed.
2. Emit a flat Spec: `{ root, elements }` where `children` are string keys into `elements`.
3. Render with `renderSpec(spec, mount)` from `src/render-spec.ts` (expands composites into valid `ui-*` trees).
4. Do not eagerly import every entry — inject markup and let `src/loader.ts` load only the tags present on the page.

Demo: `/agent.html` (`provider/model` via `/api/generate` → Spec → dynamic entry load). Configure with `UI_SDK_MODEL` (e.g. `opencode-go/beam-free`) and provider keys in `.env`.

Shareable static demos live in `docs/` (GitHub Pages); `pnpm pages` builds them, and CI publishes them on `main`.

## Pulse

- `score.ts` defines the song as text. The UI, share links, undo, genres and WebMCP tools all go through `parseScore` and `formatScore`, so change the format there and describe it in `NOTATION` (`webmcp.ts`).
- A song is named sections of one or more bars, played in `order`. Notes count steps from the start of their section; the grids show one bar at a time through `inBar` and `withBar`. Change a meter or a bar count inside `refit`, which moves the notes to match.
- `parseScore(text, song)` applies a partial score to a song. `edit_score` uses it.
- To add an instrument, write its recipe in `instruments.ts` or `percussion.ts`, add it to `loudness.ts` as 1, then run `pnpm pulse:loudness`.
- To add a genre, write an original piece in the matching `genres/` file.

## Checks and releases

- Use pnpm (`packageManager` is pinned). `pnpm quality` runs types, oxlint (the `auto-anti-slop` preset; `oxlint-suppressions.json` lists findings in older code: keep new code out of it), oxfmt, unit tests and the Playwright stories, after `pnpm check:bundles`, which imports each entry alone, then checks its tag and its size. Fix lint by changing the code; a type assertion needs a `// SAFETY:` comment naming the checked invariant.
- Stories follow `tests/`: specs ask `fixtures.ts` for page objects (`tests/pages/`) and components (`tests/components/`), assert web-first, and fail on any browser error or same-origin 4xx/5xx.
- Every user-facing change gets a changeset (`pnpm changeset`). Releases go through the Release workflow, never `npm publish` from a laptop.

## Linting

Lint the files you changed with `npx oxlint <file>`; `--fix` applies autofixes. Each rule is explained, with a fix, in `node_modules/auto-anti-slop/docs/rules/`. Change the code to satisfy a rule, and ask before you disable one.
