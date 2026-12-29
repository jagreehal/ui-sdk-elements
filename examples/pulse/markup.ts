// ui-sdk markup for the controls main.ts builds from data. The loader upgrades it once it's on the page.

export type Option = { value: string; label: string }
export const items = (options: Option[]) =>
  options
    .map(
      ({ value, label }) =>
        `<ui-select-item value="${value}">${label}<ui-select-item-indicator></ui-select-item-indicator></ui-select-item>`
    )
    .join("")
export const groups = (families: { label: string; items: Option[] }[]) =>
  families
    .map(
      (family) =>
        `<ui-select-group><ui-select-group-label>${family.label}</ui-select-group-label>${items(family.items)}</ui-select-group>`
    )
    .join("")
export const select = (id: string, label: string, content: string, value: string) => `
  <ui-select id="${id}" default-value="${value}" placeholder="Your own">
    <ui-select-label>${label}</ui-select-label>
    <ui-select-trigger><button><ui-select-value></ui-select-value><span aria-hidden="true">▾</span></button></ui-select-trigger>
    <ui-select-content>${content}</ui-select-content>
  </ui-select>`

type Dial = { id: string; label: string; caption?: string; min: number; max: number; step?: number; value: number }
export const dial = ({ id, label, caption = label, min, max, step = 1, value }: Dial, kind = "") => `
  <ui-slider id="${id}" aria-label="${label}" class="dial ${kind}" min="${min}" max="${max}" step="${step}" default-value="${value}"${kind === "fader" ? ' orientation="vertical"' : ""}>
    <span class="dial-label" aria-hidden="true">${caption}</span>
    <ui-slider-value></ui-slider-value>
    <ui-slider-control><ui-slider-track><ui-slider-indicator></ui-slider-indicator><ui-slider-thumb aria-label="${label}"></ui-slider-thumb></ui-slider-track></ui-slider-control>
  </ui-slider>`
