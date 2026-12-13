/*
 * The sizes the styles cannot reckon by themselves: how large a card is shown (the ID and the bank card are the same
 * plastic, so one size for both) and whether the window is upright, where the blocks stand in one column.
 */
import { useSyncExternalStore } from "react"

/** The same condition as in the blocks' styles. */
const TALL = window.matchMedia("(width < 40rem) or (max-aspect-ratio: 11/10)")
/** The width the kit draws its bank card for. */
const CARD = 342
/** The card's width: these parts of the window's width and height, the smaller of them, within these pixels. */
const UPRIGHT = { width: 0.78, height: 0.4, least: 208, most: 480 }
const LYING = { width: 0.33, height: 0.5, least: 216, most: 620 }

const watch = (changed: () => void) => {
  TALL.addEventListener("change", changed)
  return () => TALL.removeEventListener("change", changed)
}
export const useTall = () => useSyncExternalStore(watch, () => TALL.matches)

/** Writes --card-w (its width on the page) and --card-size (how many times its own) and keeps them true to the window. */
export function keepSizes() {
  const root = document.documentElement
  const measure = () => {
    const part = TALL.matches ? UPRIGHT : LYING
    const fits = Math.min(root.clientWidth * part.width, root.clientHeight * part.height)
    const card = Math.round(Math.max(part.least, Math.min(part.most, fits)))
    root.style.setProperty("--card-w", `${card}px`)
    root.style.setProperty("--card-size", String(card / CARD))
  }
  measure()
  window.addEventListener("resize", measure)
}
