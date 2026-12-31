import { pageLocale } from "@ui-sdk/core"

// No state: it writes its attributes out as one line of text, and again when one changes.

const span = (part: string, text: string) => {
  const el = document.createElement("span")
  el.dataset.slot = `ticker-${part}`
  el.textContent = text

  return el
}

const trends = new Map([
  [1, "up"],
  [-1, "down"]
])

const format = (locale: string | undefined, currency: string, price: number) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    // Above 1 the currency's own count stands: none for JPY, three for KWD.
    ...(price < 1 && { maximumFractionDigits: 4 })
  }).format(price)

const formatChange = (locale: string | undefined, change: number) =>
  new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 2, signDisplay: "exceptZero" }).format(
    change / 100
  )

const drawLogo = (symbol: string, accent: string) => {
  const logo = span("logo", symbol.slice(0, 1))
  logo.setAttribute("aria-hidden", "true")
  logo.style.background = accent

  return logo
}

if ("customElements" in globalThis) {
  /**
   * `<ui-ticker symbol="KELP" price="42.5" change="-1.2" currency="EUR" locale="de-DE">KELP, 42,50 €</ui-ticker>`:
   * `change` is in percent, and `accent`, any CSS background, draws a logo from the symbol's first letter.
   */
  class Ticker extends HTMLElement {
    static observedAttributes = ["symbol", "price", "change", "currency", "locale", "accent"]

    connectedCallback() {
      this.dataset.slot = "ticker"
      this.#draw()
    }

    attributeChangedCallback() {
      if (this.isConnected) {
        this.#draw()
      }
    }

    /** An attribute's value. `null` when it's empty too, as while a page waits for its first price. */
    #given(name: string) {
      const value = this.getAttribute(name)

      return value === "" ? null : value
    }

    /** Its texts, or `null` without a price. */
    #read() {
      const price = Number(this.#given("price") ?? Number.NaN)
      const change = Number(this.#given("change") ?? 0)

      if (!Number.isFinite(price) || !Number.isFinite(change)) {
        return null
      }

      const locale = this.#given("locale") ?? pageLocale()

      return {
        price: format(locale, this.#given("currency") ?? "USD", price),
        change: formatChange(locale, change),
        trend: trends.get(Math.sign(change)) ?? "flat"
      }
    }

    #draw() {
      const texts = this.#read()

      // Without a price, what the page wrote stays.
      if (!texts) {
        return
      }

      const symbol = this.getAttribute("symbol") ?? ""
      const accent = this.#given("accent")
      const old = this.querySelector('[data-slot="ticker-price"]')
      const price = old?.textContent === texts.price ? old : span("price", texts.price)
      this.dataset.trend = texts.trend
      // An unchanged price is never taken out, which would slide it in again.
      const others = [...this.childNodes].filter((node) => node !== price)

      others.forEach((node) => {
        node.remove()
      })

      if (price !== old) {
        this.append(price)
      }

      price.before(...(accent === null ? [] : [drawLogo(symbol, accent)]), span("symbol", symbol), " ")
      price.after(" ", span("change", texts.change))
    }
  }

  if (!customElements.get("ui-ticker")) {
    customElements.define("ui-ticker", Ticker)
  }
}
