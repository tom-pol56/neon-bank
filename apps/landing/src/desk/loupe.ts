/*
 * The neon loupe over the operator's screen. By itself it goes from one mismatch to the next and stops at each
 * (`onStop`); a hand over the screen takes it, and a while after the hand has gone it goes on.
 * Moves two things: the glass, and the bright enlarged picture under it. On a narrow screen the desk slides along.
 */
import { calm, type Show } from "../page/show"

/** A place on the operator's screen, in parts of its width and height. */
type Spot = { x: number; y: number }
export type Stop = Spot & { word: string }

/** Milliseconds: at a stop, and from the hand's last move until the loupe goes on by itself. */
const STAYS = 2300
const WAITS = 2200
/** How near is there, for the loupe and for the hand. */
const ARRIVED = 0.012
const NEAR = 0.07

const distance = (a: Spot, b: Spot, wide = 1) => Math.hypot((a.x - b.x) * wide, a.y - b.y)
const inside = (part: number) => Math.max(0.02, Math.min(0.98, part))

export function loupe({ area, view, glass, picture, stops, zoom, slides, onStop }: {
  area: HTMLElement
  view: HTMLElement
  glass: HTMLElement
  picture: HTMLElement
  stops: Stop[]
  zoom: number
  /** The screen is wider than its place and slides along under the glass. */
  slides: boolean
  /** -1 on the way or in the hand. */
  onStop: (i: number) => void
}): Show & { start: () => void } {
  const still = calm()
  let at: Spot = still ? stops[0] : { x: 0.62, y: 0.02 }
  let goal: Spot = stops[0]

  // Measured once for each size: asked for in every frame, they would have the page laid out every time.
  let [width, height, radius, room] = [1, 1, 1, 0]
  const place = () => {
    const [x, y] = [at.x * width, at.y * height]
    glass.style.transform = `translate(${x - radius}px, ${y - radius}px) translateZ(50px)`
    picture.style.transform = `translate(${radius - x * zoom}px, ${radius - y * zoom}px)`
    // Wider than its window: the glass stays in the middle of it.
    if (slides) view.style.translate = `${Math.max(room, Math.min(0, (width + room) / 2 - x))}px 0`
  }
  const measure = () => {
    width = view.offsetWidth
    height = view.offsetHeight
    radius = glass.offsetWidth / 2
    room = area.clientWidth - width
    picture.style.width = `${width * zoom}px`
    place()
  }

  let told = -2
  const tell = (i: number) => {
    if (i === told) return
    told = i
    onStop(i)
  }

  let next = 0
  /** When it leaves the stop it is at; null on the way. */
  let leaves: number | null = null
  const goOn = (time: number) => {
    if (leaves === null && distance(goal, at) < ARRIVED) {
      leaves = time + STAYS
      tell(next)
    } else if (leaves !== null && time > leaves) {
      leaves = null
      next = (next + 1) % stops.length
      tell(-1)
    }
    goal = stops[next]
  }

  let touched = 0
  let frame = 0
  let last = 0
  const tick = (time: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (time - last) / 1000)
    last = time
    const free = time - touched > WAITS
    if (free) goOn(time)
    const follow = Math.min(1, dt * (free ? 3.2 : 11))
    at = { x: at.x + (goal.x - at.x) * follow, y: at.y + (goal.y - at.y) * follow }
    place()
  }
  const move = (e: PointerEvent) => {
    const box = view.getBoundingClientRect()
    touched = performance.now()
    leaves = null
    goal = { x: inside((e.clientX - box.left) / box.width), y: inside((e.clientY - box.top) / box.height) }
    // Brought by hand to a mismatch, it says the same.
    tell(stops.findIndex((stop) => distance(stop, goal, 1.6) < NEAR))
  }

  const sight = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame)
    if (!e.isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })
  if (still) tell(0)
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
