/** Moves the focus along `items` with two arrow keys, which wrap, and with Home and End. */
function moveFocus(event: KeyboardEvent, items: Array<HTMLElement>, [back, on]: readonly [string, string]): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return
  }

  const at = items.findIndex((item) => item.contains(event.target instanceof Node ? event.target : null))

  const to = new Map([
    [back, at - 1],
    [on, (at + 1) % items.length],
    ["Home", 0],
    ["End", -1]
  ]).get(event.key)

  if (to === undefined) {
    return
  }

  event.preventDefault()
  items.at(to)?.focus()
}

export { moveFocus }
