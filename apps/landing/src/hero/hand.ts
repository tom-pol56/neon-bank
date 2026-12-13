/*
 * The visitor's hand over the coins: the cursor brushes them, a click tosses one, a press carries it. Let go over the
 * phone, the coin goes into the slot; anywhere else it flies on with the speed it had.
 */
import * as THREE from "three"
import { insert, type HangingCoin } from "./hanging-coin"
import type { View } from "./view"

/** How near to the eye a carried coin is brought. */
const IN_HAND = 1.9

type Held = {
  coin: HangingCoin
  /** Where it was taken, in the coin's own turn. */
  grip: THREE.Vector3
  depth: number
  /** Pixels on the way: a press that went nowhere is a click. */
  moved: number
  since: number
}

const onControl = (e: Event) => (e.target as Element).closest("a, button") !== null

export function createHand({ hero, view, coins }: { hero: HTMLElement; view: View; coins: () => HangingCoin[] }) {
  const ray = new THREE.Raycaster()
  const pointer = { x: 0, y: 0 }
  let held: Held | null = null

  const aim = (e: PointerEvent | Touch) => {
    const box = hero.getBoundingClientRect()
    pointer.x = e.clientX - box.left
    pointer.y = e.clientY - box.top
    ray.setFromCamera(new THREE.Vector2((pointer.x / view.width) * 2 - 1, 1 - (pointer.y / view.height) * 2), view.camera)
  }
  const onPlane = (z: number, out: THREE.Vector3) => ray.ray.at((z - ray.ray.origin.z) / ray.ray.direction.z, out)
  const overPhone = () => Math.abs(pointer.x - view.middle.x) < view.unit * 1.5 && Math.abs(pointer.y - view.middle.y) < view.unit * 3.25

  /** The nearest coin under the pointer that the phone does not cover. */
  const pick = () => {
    let best: { coin: HangingCoin; point: THREE.Vector3; distance: number } | null = null
    for (const coin of coins()) {
      if (coin.inserting) continue
      const hit = ray.intersectObject(coin.group.children[0], false)[0]
      if (!hit || (best && hit.distance >= best.distance)) continue
      if (hit.point.z < 0 && overPhone()) continue
      best = { coin, point: hit.point, distance: hit.distance }
    }
    return best
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || onControl(e)) return
    aim(e)
    const hit = pick()
    if (!hit) return
    const { body } = hit.coin
    // Held a little inside the edge: the coin swings from the finger, but does not whip round.
    const grip = hit.point.clone().sub(body.at).multiplyScalar(0.6).applyQuaternion(body.turned.clone().invert())
    held = { coin: hit.coin, grip, depth: hit.point.z, moved: 0, since: performance.now() }
    body.overPhone = true
    hero.setAttribute("data-held", "")
    e.preventDefault()
    hero.setPointerCapture(e.pointerId)
  }

  const move = (e: PointerEvent) => {
    const before = { ...pointer }
    aim(e)
    const [right, below] = [pointer.x - before.x, pointer.y - before.y]
    if (held) {
      held.moved += Math.hypot(right, below)
      return
    }
    const hit = e.pointerType === "mouse" && !onControl(e) ? pick() : null
    hero.toggleAttribute("data-over", hit !== null)
    // Pushed where it is touched, so it also turns.
    hit?.coin.body.push(new THREE.Vector3(right, -below, -4).multiplyScalar(0.012).clampLength(0, 0.5), hit.point)
  }

  /** Out of the hand, and nothing more. */
  const open = () => {
    const was = held
    held = null
    hero.removeAttribute("data-held")
    if (was) was.coin.body.overPhone = false
    return was
  }

  const release = () => {
    const was = open()
    if (!was) return
    const { body } = was.coin
    if (was.moved < 6 && performance.now() - was.since < 350) {
      // A click: the coin turns over in the air and comes back.
      body.spin.add(new THREE.Vector3(-11, 3, 0))
      body.push(new THREE.Vector3(0, 2.2, 0.4))
    } else if (overPhone()) insert(was.coin)
  }

  // A finger on a coin carries it; anywhere else it scrolls the page.
  const touch = (e: TouchEvent) => {
    if (onControl(e)) return
    aim(e.touches[0])
    if (pick()) e.preventDefault()
  }

  hero.addEventListener("pointerdown", down)
  hero.addEventListener("pointermove", move)
  hero.addEventListener("pointerup", release)
  hero.addEventListener("pointercancel", release)
  hero.addEventListener("touchstart", touch, { passive: false })

  const [goal, point, speed] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  return {
    holds: (coin: HangingCoin) => held?.coin === coin,
    open,
    release,
    /** One step of carrying: the taken point is pulled to the pointer as by a stiff spring. */
    carry(dt: number) {
      if (!held) return
      const { body } = held.coin
      held.depth += (IN_HAND - held.depth) * Math.min(1, dt * 8)
      point.copy(held.grip).applyQuaternion(body.turned).add(body.at)
      body.speedAt(point, speed)
      body.push(onPlane(held.depth, goal).sub(point).multiplyScalar(140).addScaledVector(speed, -16).multiplyScalar(dt), point)
      body.spin.multiplyScalar(Math.exp(-3 * dt))
    },
    dispose() {
      hero.removeEventListener("pointerdown", down)
      hero.removeEventListener("pointermove", move)
      hero.removeEventListener("pointerup", release)
      hero.removeEventListener("pointercancel", release)
      hero.removeEventListener("touchstart", touch)
    },
  }
}
