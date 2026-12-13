/*
 * The neon loupe over the operator's screen. By itself it goes from one mismatch to the next and stops at each
 * (`onStop`); a hand over the screen takes it, and a while after the hand has gone it goes on.
 * Moves two things: the glass, and the bright enlarged picture under it. On a narrow screen the desk slides along.
 */
import { calm, type Show } from "./show"

export type Stop = { x: number; y: number; word: string }

export function loupe({ area, view, glass, picture, stops, zoom, slides, onStop }: {
  area: HTMLElement
  view: HTMLElement
  glass: HTMLElement
  picture: HTMLElement
  /** In parts of the screen's width and height. */
  stops: Stop[]
  zoom: number
  /** The screen is wider than its place and slides along under the glass. */
  slides: boolean
  /** -1 on the way or in the hand. */
  onStop: (i: number) => void
}): Show & { start: () => void } {
  let at = { x: 0.62, y: 0.02 }
  let goal = { x: stops[0].x, y: stops[0].y }
  let now = -1, next = 0, until = 0, hand = 0, frame = 0, last = 0, told = -2
  const say = (i: number) => { if (i !== told) { told = i; onStop(i) } }
  // Measured once for each size: asked for in every frame, they would have the page laid out every time.
  let w = 1, h = 1, r = 1, room = 0
  const measure = () => {
    w = view.offsetWidth
    h = view.offsetHeight
    r = glass.offsetWidth / 2
    room = area.clientWidth - w
    picture.style.width = `${w * zoom}px`
    place()
  }
  const place = () => {
    glass.style.transform = `translate(${at.x * w - r}px, ${at.y * h - r}px) translateZ(50px)`
    picture.style.transform = `translate(${r - at.x * w * zoom}px, ${r - at.y * h * zoom}px)`
    // Wider than its window: the glass stays in the middle of it.
    if (slides) view.style.translate = `${Math.max(room, Math.min(0, (w + room) / 2 - at.x * w))}px 0`
  }
  const tick = (time: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (time - last) / 1000)
    last = time
    const free = time - hand > 2200
    if (free) {
      if (now < 0 && Math.hypot(goal.x - at.x, goal.y - at.y) < 0.012) { now = next; until = time + 2300; say(now) }
      if (now >= 0 && time > until) { next = (now + 1) % stops.length; now = -1; say(-1); goal = stops[next] }
      if (now < 0) goal = stops[next]
    }
    const pull = Math.min(1, dt * (free ? 3.2 : 11))
    at = { x: at.x + (goal.x - at.x) * pull, y: at.y + (goal.y - at.y) * pull }
    place()
  }
  const move = (e: PointerEvent) => {
    const r = view.getBoundingClientRect()
    hand = performance.now()
    now = -1
    goal = { x: Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width)), y: Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / r.height)) }
    // Brought by hand to a mismatch, it says the same.
    say(stops.findIndex((s) => Math.hypot((s.x - goal.x) * 1.6, s.y - goal.y) < 0.07))
  }
  const sight = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame)
    if (e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick) }
  })
  const still = calm()
  if (still) { at = { ...goal }; say(0) }
  measure()
  const resize = new ResizeObserver(measure)
  resize.observe(view)
  return {
    start() {
      if (!still) sight.observe(area)
      view.addEventListener("pointermove", move)
      view.addEventListener("pointerdown", move)
    },
    dispose() {
      cancelAnimationFrame(frame)
      sight.disconnect()
      resize.disconnect()
      view.removeEventListener("pointermove", move)
      view.removeEventListener("pointerdown", move)
    },
  }
}
