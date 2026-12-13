/*
 * The ID in the hand of the scanner: it comes in edgewise, is read, turns over, is read again and comes back to its
 * face. After that it is the visitor's: pulled sideways it turns, let go it settles on the nearer side, a click turns it.
 * Writes --angle (degrees), --lift (0 flat, 1 edgewise) and --shine (where the light lies on it).
 */
import { calm, type Show } from "./show"

export function turner(card: HTMLElement, area: HTMLElement, onScan: (side: 0 | 1 | 2) => void): Show & { start: () => void } {
  let angle = -75, speed = 0, goal = 0, stiff = 26
  let held: null | { x: number; moved: number } = null
  let lean = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }
  let frame = 0, last = 0
  const timers: ReturnType<typeof setTimeout>[] = []
  const write = () => {
    const a = (angle * Math.PI) / 180
    card.style.setProperty("--angle", `${angle + tilt.x * 14}deg`)
    card.style.setProperty("--pitch", `${tilt.y * -10}deg`)
    card.style.setProperty("--lift", String(Math.abs(Math.sin(a))))
    card.style.setProperty("--shine", String((((angle + tilt.x * 40) % 180) + 180) % 180 / 180))
  }
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    tilt = { x: tilt.x + (lean.x - tilt.x) * Math.min(1, dt * 7), y: tilt.y + (lean.y - tilt.y) * Math.min(1, dt * 7) }
    if (!held) {
      speed += ((goal - angle) * stiff - speed * 8.5) * dt
      angle += speed * dt
    }
    write()
  }
  const sight = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame)
    if (e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick) }
  })
  const own = () => { timers.forEach(clearTimeout); onScan(0) }
  const down = (e: PointerEvent) => { own(); held = { x: e.clientX, moved: 0 }; speed = 0; card.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => {
    if (held) {
      const by = (e.clientX - held.x) * 0.42
      held = { x: e.clientX, moved: held.moved + Math.abs(by) }
      angle += by
      speed = by * 55
      return
    }
    if (e.pointerType !== "mouse") return
    const r = area.getBoundingClientRect()
    lean = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }
  }
  const up = () => {
    if (!held) return
    stiff = 34
    // Thrown, it goes as far as its speed would take it, to the nearest side there.
    goal = held.moved < 3 ? Math.round(angle / 180) * 180 + 180 : Math.round((angle + speed * 0.22) / 180) * 180
    held = null
  }
  card.addEventListener("pointerdown", down)
  area.addEventListener("pointermove", move)
  card.addEventListener("pointerup", up)
  card.addEventListener("pointercancel", up)
  write()
  return {
    start() {
      sight.observe(area)
      if (calm()) { angle = goal = 0; return write() }
      const at = (ms: number, f: () => void) => timers.push(setTimeout(f, ms))
      at(900, () => onScan(1))
      at(2500, () => { onScan(0); goal = 180 })
      at(3500, () => onScan(2))
      at(5100, () => { onScan(0); goal = 360 })
    },
    dispose() {
      cancelAnimationFrame(frame)
      sight.disconnect()
      timers.forEach(clearTimeout)
      card.removeEventListener("pointerdown", down)
      area.removeEventListener("pointermove", move)
      card.removeEventListener("pointerup", up)
      card.removeEventListener("pointercancel", up)
    },
  }
}
