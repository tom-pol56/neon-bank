/*
 * Moving between the queue and a case without loading the page again: in the demo the page holds the
 * one store in memory, and a reload would empty it. A link keeps its href (a new tab, a copied link still work);
 * a plain click is taken over: the address changes with `pushState`, Back and Forward come as `popstate`.
 * A new page opens at the back-office's top, and only if that top is above the window: in the demo the back-office
 * shares the page with the phone, and `scrollTo(0, 0)` would throw the whole demo up to the phone. Back and Forward the
 * same: the browser's own restoring is off, it would put the demo's page where the last page left it.
 */
import { useSyncExternalStore, type MouseEvent } from "react"

const EVENT = "nb-navigate"

/** Up to the back-office's first element when it is above the window; otherwise nothing moves. */
function toTop() {
  const top = document.querySelector("[data-backoffice-top]")?.getBoundingClientRect().top
  if (top === undefined) window.scrollTo(0, 0)
  else if (top < 0) window.scrollBy({ top, behavior: "instant" })
}

if (typeof window !== "undefined") {
  window.history.scrollRestoration = "manual"
  window.addEventListener("popstate", toTop)
}

export function navigate(href: string) {
  window.history.pushState(null, "", href)
  window.dispatchEvent(new Event(EVENT))
  toTop()
}

/** For a link's onClick: a plain left click stays in the page; with a modifier, the browser's own way. */
export function follow(event: MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate(event.currentTarget.getAttribute("href") ?? "?")
}

function subscribe(changed: () => void) {
  window.addEventListener("popstate", changed)
  window.addEventListener(EVENT, changed)
  return () => {
    window.removeEventListener("popstate", changed)
    window.removeEventListener(EVENT, changed)
  }
}

/** The address's query, kept current: the page draws from it. */
export const useSearch = () => useSyncExternalStore(subscribe, () => window.location.search)
