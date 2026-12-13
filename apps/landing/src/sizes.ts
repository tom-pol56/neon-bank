/*
 * The sizes the styles cannot reckon by themselves: how large a card is shown (the ID and the bank card are the same
 * plastic, so one size for both) and whether the window is upright, where the blocks stand in one column.
 */
import { useSyncExternalStore } from "react"

/** The same condition as in landing.css. */
const TALL = window.matchMedia("(width < 40rem) or (max-aspect-ratio: 11/10)")
/** The width the kit draws its bank card for. */
const CARD = 342

const watch = (changed: () => void) => { TALL.addEventListener("change", changed); return () => TALL.removeEventListener("change", changed) }
export const useTall = () => useSyncExternalStore(watch, () => TALL.matches)

/** Writes --card-w (its width on the page) and --card-size (how many times its own) and keeps them true to the window. */
export function keepSizes() {
  const root = document.documentElement
  const measure = () => {
    const [w, h] = [root.clientWidth, root.clientHeight]
    const card = Math.round(TALL.matches ? Math.max(208, Math.min(w * 0.78, h * 0.4, 480)) : Math.max(216, Math.min(w * 0.33, h * 0.5, 620)))
    root.style.setProperty("--card-w", `${card}px`)
    root.style.setProperty("--card-size", String(card / CARD))
  }
  measure()
  window.addEventListener("resize", measure)
}
