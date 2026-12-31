// Fills every `<time data-zone="Asia/Tokyo">` inside it with that zone's date and time. It only shows, so it has no
// state for an agent to act on, and it isn't a live region: a clock that spoke every second would drown the page.

if ("customElements" in globalThis && !customElements.get("ui-relative-time")) {
  customElements.define(
    "ui-relative-time",
    class extends HTMLElement {
      static observedAttributes = ["value", "locale", "hour-cycle"]
      #timer: ReturnType<typeof setTimeout> | undefined

      connectedCallback() {
        this.#draw()
      }

      disconnectedCallback() {
        clearTimeout(this.#timer)
      }

      attributeChangedCallback() {
        if (this.isConnected) {
          this.#draw()
        }
      }

      #locale() {
        const locale = this.getAttribute("locale") ?? this.closest<HTMLElement>("[lang]")?.lang ?? ""

        return locale === "" ? undefined : locale
      }

      #draw() {
        clearTimeout(this.#timer)
        const value = this.getAttribute("value")
        const now = Date.now()
        const moment = new Date(value ?? now)

        // Not a time: what the page wrote stays.
        if (Number.isNaN(moment.getTime())) {
          return
        }

        const cycle = this.getAttribute("hour-cycle")
        const locale = this.#locale()

        for (const time of this.querySelectorAll<HTMLTimeElement>("time[data-zone]")) {
          const format = (part: string, options: Intl.DateTimeFormatOptions) => {
            const span = document.createElement("span")
            span.dataset.slot = `relative-time-${part}`
            span.textContent = new Intl.DateTimeFormat(locale, {
              timeZone: time.dataset.zone,
              ...options
            }).format(moment)

            return span
          }

          time.dateTime = moment.toISOString()
          time.replaceChildren(
            format("date", { weekday: "short", month: "short", day: "numeric" }),
            " ",
            format("clock", {
              hourCycle: cycle === "h12" || cycle === "h23" ? cycle : undefined,
              hour: "2-digit",
              minute: "2-digit",
              second: value === null ? "2-digit" : undefined
            })
          )
        }

        // One timer per tick, aimed at the next whole second, so none is skipped or shown late.
        if (value === null) {
          this.#timer = setTimeout(() => this.#draw(), 1000 - (now % 1000))
        }
      }
    }
  )
}
