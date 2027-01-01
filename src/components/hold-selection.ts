/** Keeps a drag from selecting the text around it, which Safari does even from `user-select: none`. */
export function holdSelection({ target }: PointerEvent): void {
  if (target instanceof Element && target.closest("input, textarea, [contenteditable]")) {
    return
  }

  const held = new AbortController()
  const { signal } = held
  document.addEventListener("selectstart", (event) => event.preventDefault(), { signal })

  for (const type of ["pointerup", "pointercancel"]) {
    document.addEventListener(type, () => held.abort(), { signal, capture: true })
  }
}
