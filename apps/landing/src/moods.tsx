/*
 * One background for the whole page. It stands still while the blocks go over it, so no block has an edge; the light in
 * it changes with the block in the middle of the screen. One layer for each light, faded: nothing is repainted.
 */
import { useEffect, useState } from "react"

const MOODS = ["hero", "opening", "freezing", "frozen", "spending", "desk", "way"] as const

export function Moods() {
  const [mood, setMood] = useState("hero")
  useEffect(() => {
    const blocks = [...document.querySelectorAll<HTMLElement>("[data-mood]")]
    // The line across the middle of the screen: whoever is on it sets the light.
    const watch = new IntersectionObserver((seen) => { for (const e of seen) if (e.isIntersecting) setMood((e.target as HTMLElement).dataset.mood!) }, { rootMargin: "-50% 0px -50% 0px" })
    for (const b of blocks) watch.observe(b)
    // A block may change its own light while it is watched (the frozen card).
    const changes = new MutationObserver((list) => { for (const c of list) setMood((c.target as HTMLElement).dataset.mood!) })
    for (const b of blocks) changes.observe(b, { attributes: true, attributeFilter: ["data-mood"] })
    return () => { watch.disconnect(); changes.disconnect() }
  }, [])
  return (
    <div data-moods aria-hidden>
      {MOODS.map((m) => <i key={m} data-light={m} data-now={m === mood || undefined} />)}
    </div>
  )
}
