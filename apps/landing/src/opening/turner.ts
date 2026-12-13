/*
 * The ID in the hand of the scanner: it comes in edgewise, is read, turns over, is read again and comes back to its
 * face. After that it is the visitor's: pulled sideways it turns, let go it settles on the nearer side, a click or a key
 * turns it over.
 * Writes --angle (degrees), --lift (0 flat, 1 edgewise) and --shine (where the light lies on it).
 */
import { calm, type Show } from "../page/show"

/** The side the scanner reads now; 0 is none. */
export type Scan = 0 | 1 | 2

/** Degrees in a pixel of a pull. */
const PULL = 0.42
/** How hard the spring turns it to its side: by the scanner, and after the visitor's hand. */
const CALM_SPRING = 26
const QUICK_SPRING = 34
const DAMPING = 8.5

const toSide = (angle: number) => Math.round(angle / 180) * 180

export function turner(card: HTMLElement, area: HTMLElement, onScan: (side: Scan) => void): Show & { start: () => void } {
  let angle = -75
  let speed = 0
  let goal = 0
  let spring = CALM_SPRING
  let held: { x: number; moved: number } | null = null
  let cursor = { x: 0, y: 0 }
  const lean = { x: 0, y: 0 }

  const write = () => {
    const light = (angle + lean.x * 40) % 180
    card.style.setProperty("--angle", `${angle + lean.x * 14}deg`)
    card.style.setProperty("--pitch", `${lean.y * -10}deg`)
    card.style.setProperty("--lift", String(Math.abs(Math.sin((angle * Math.PI) / 180))))
    card.style.setProperty("--shine", String(((light + 180) % 180) / 180))
  }
  let frame = 0
  let last = 0
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const follow = Math.min(1, dt * 7)
    lean.x += (cursor.x - lean.x) * follow
    lean.y += (cursor.y - lean.y) * follow
    if (!held) {
      speed += ((goal - angle) * spring - speed * DAMPING) * dt
      angle += speed * dt
    }
    write()
  }
  const sight = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame)
    if (!e.isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })

  /* What the scanner does by itself, until a hand takes the card. */
  const timers: ReturnType<typeof setTimeout>[] = []
  const after = (ms: number, act: () => void) => timers.push(setTimeout(act, ms))
  const stopScanning = () => {
    timers.forEach(clearTimeout)
    onScan(0)
  }

  const turnOver = () => {
    stopScanning()
    spring = QUICK_SPRING
    goal = toSide(angle) + 180
    // Nothing turns by itself for a visitor who asked for no motion: the other side is simply there.
    if (!calm()) return
    angle = goal
    speed = 0
    write()
  }
  const down = (e: PointerEvent) => {
    stopScanning()
    held = { x: e.clientX, moved: 0 }
    speed = 0
    card.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (held) {
      const by = (e.clientX - held.x) * PULL
      held = { x: e.clientX, moved: held.moved + Math.abs(by) }
      angle += by
      speed = by * 55
    } else if (e.pointerType === "mouse") {
      const box = area.getBoundingClientRect()
      cursor = { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 }
    }
  }
  const up = () => {
    if (!held) return
    const click = held.moved < 3
    held = null
    if (click) return turnOver()
    spring = QUICK_SPRING
    // Thrown, it goes as far as its speed would take it, to the nearest side there.
    goal = toSide(angle + speed * 0.22)
  }
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return
    e.preventDefault()
    turnOver()
  }
  // A screen reader presses without a pointer; a pointer's own click has been answered already.
  const press = (e: MouseEvent) => { if (e.detail === 0) turnOver() }

  card.addEventListener("pointerdown", down)
  area.addEventListener("pointermove", move)
  card.addEventListener("pointerup", up)
  card.addEventListener("pointercancel", up)
  card.addEventListener("keydown", key)
  card.addEventListener("click", press)
  write()
  return {
    start() {
      sight.observe(area)
      if (calm()) {
        angle = goal = 0
        return write()
      }
      after(900, () => onScan(1))
      after(2500, () => { onScan(0); goal = 180 })
      after(3500, () => onScan(2))
      after(5100, () => { onScan(0); goal = 360 })
    },
    dispose() {
      cancelAnimationFrame(frame)
      sight.disconnect()
      timers.forEach(clearTimeout)
      card.removeEventListener("pointerdown", down)
      area.removeEventListener("pointermove", move)
      card.removeEventListener("pointerup", up)
      card.removeEventListener("pointercancel", up)
      card.removeEventListener("keydown", key)
      card.removeEventListener("click", press)
    },
  }
}
