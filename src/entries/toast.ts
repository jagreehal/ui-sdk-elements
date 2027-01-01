import { toast } from "@ui-sdk/web/toast"

// A page with no build step can't import `toast`, so its region carries it: `region.toast("Saved")`.
const region = "customElements" in globalThis ? customElements.get("ui-toast-region") : undefined

if (region && !("toast" in region.prototype)) {
  Object.defineProperty(region.prototype, "toast", {
    get(this: HTMLElement & { toaster?: typeof toast }) {
      return this.toaster ?? toast
    }
  })
}
