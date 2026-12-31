type Source<State> = { get: () => State; subscribe: (listener: () => void) => () => void }

/** Keeps an element's text on the state, writing only what changed. Returns a cleanup. */
function liveText<State>(el: HTMLElement, store: Source<State>, text: (state: State) => string): () => void {
  const write = () => {
    const next = text(store.get())

    if (el.textContent !== next) {
      el.textContent = next
    }
  }

  write()

  return store.subscribe(write)
}

/** Names a button while `label` gives a name, over the page's own `aria-label`, which comes back after. */
function liveLabel<State>(el: HTMLElement, store: Source<State>, label: (state: State) => string | null): () => void {
  const own = el.getAttribute("aria-label")

  const name = (next: string | null) => {
    if (next === null) {
      el.removeAttribute("aria-label")
    } else {
      el.setAttribute("aria-label", next)
    }
  }

  const write = () => name(label(store.get()) ?? own)
  write()
  const unsubscribe = store.subscribe(write)

  return () => {
    unsubscribe()
    name(own)
  }
}

export { liveLabel, liveText, type Source }
