/*
 * The coins over the page. One unit is a third of the phone's width, the phone's glass is the plane z = 0 and stands
 * where the DOM draws it: an invisible plate hides the coins that are behind it, and a second one takes their shadows.
 * Every coin hangs on a soft spring at its own place; a hand can brush it, toss it (a click), carry it and throw it.
 * Let go over the phone, it lies flat and goes into the slot.
 */
import * as THREE from "three"
import { createCoin, HALF } from "./coin"
import { createLines } from "./lines"
import { CURRENCIES } from "./currencies"
import { Body, step } from "./physics"
import { calm, ease } from "./show"
import { role, run, stage } from "./stage"

export type Scene = { enter: () => void; drop: (code: string) => boolean; dispose: () => void }

type Place = { code: string; neon: boolean; radius: number; at: [number, number, number]; tilt: [number, number, number] }
/** Where the coins hang beside the phone (its half is 1.5 × 3.25), and how each is turned to the eye. */
const WIDE: Place[] = [
  { code: "EUR", neon: false, radius: 0.96, at: [-2.2, 0.5, 1.4], tilt: [0.1, 0.5, 0.16] },
  { code: "USD", neon: true, radius: 0.88, at: [2.0, -2.0, 1.4], tilt: [-0.16, -0.42, -0.14] },
  { code: "GBP", neon: true, radius: 0.82, at: [2.3, 1.95, -1.5], tilt: [0.22, -0.5, 0.2] },
  { code: "JPY", neon: false, radius: 0.76, at: [-2.1, -2.6, 0.9], tilt: [-0.3, 0.35, -0.22] },
  { code: "UAH", neon: true, radius: 0.72, at: [-2.4, 3.0, -1.4], tilt: [0.3, 0.45, -0.16] },
  { code: "INR", neon: false, radius: 0.68, at: [2.9, -0.1, -0.9], tilt: [0.05, -0.75, 0.1] },
]
const NARROW: Place[] = [
  { ...WIDE[0], radius: 0.84, at: [-1.7, -0.45, 1.3] },
  { ...WIDE[1], radius: 0.8, at: [1.5, -1.9, 1.3] },
  { ...WIDE[2], radius: 0.74, at: [1.75, 1.9, -1.3] },
  { ...WIDE[3], radius: 0.7, at: [-1.6, -2.5, 0.9] },
  { ...WIDE[4], radius: 0.62, at: [-1.75, 3.2, -1.2] },
  { ...WIDE[5], radius: 0.62, at: [1.9, 0.1, -1] },
]

/** A page narrower than so many phones: the coins are smaller and keep closer to the phone, off the edges. */
const SMALL = 2.9

/** The axis of a coin that faces the eye: its Y to us, its sign upright. */
const FACING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)
const TURNED = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI)

export async function createScene({ hero, canvas, stand, phone, slot, onLand }: {
  hero: HTMLElement
  canvas: HTMLCanvasElement
  /** Where the phone stands; `phone` itself slides in. */
  stand: HTMLElement
  phone: HTMLElement
  slot: () => HTMLElement | null
  onLand: (code: string) => void
}): Promise<Scene | null> {
  const made = stage(canvas)
  if (!made) return null
  const { renderer, scene, environment } = made
  const still = calm()
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100)

  // The phone's face with its frame, as landing.css draws it: 390 × 844, a corner of 52 and 11 of frame round it.
  const glassGeometry = () => {
    const [w, h, r] = [(195 + 11) / 130, (422 + 11) / 130, (52 + 11) / 130]
    const s = new THREE.Shape()
    s.absarc(w - r, h - r, r, 0, Math.PI / 2).absarc(-w + r, h - r, r, Math.PI / 2, Math.PI)
    s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5).absarc(w - r, -h + r, r, Math.PI * 1.5, Math.PI * 2)
    return new THREE.ShapeGeometry(s, 24)
  }
  const glass = glassGeometry()
  const plate = new THREE.Mesh(glass, new THREE.MeshBasicMaterial({ colorWrite: false }))
  plate.renderOrder = -1
  plate.position.z = -0.01
  const shade = new THREE.Mesh(glass, new THREE.ShadowMaterial({ opacity: 0.4 }))
  shade.receiveShadow = true
  scene.add(plate, shade)

  const lines = createLines(role("brand-strong"), still)
  scene.add(lines.group)

  const body = { w: 1.585, h: 3.33, skin: 0.06 }

  const tight = () => hero.clientWidth < stand.clientWidth * SMALL
  let narrow = tight()
  const makeCoins = () =>
    (narrow ? NARROW : WIDE).map((p, i) => {
      const currency = CURRENCIES.find((c) => c.code === p.code)!
      const group = createCoin(currency.sign, role(currency.tone), p.neon)
      group.scale.setScalar(p.radius)
      scene.add(group)
      const home = new THREE.Vector3(...p.at)
      const aim = new THREE.Quaternion().setFromEuler(new THREE.Euler(...p.tilt, "YXZ")).multiply(FACING)
      const body = new Body(p.radius, HALF)
      body.turned.copy(aim)
      const out = Math.sign(home.x)
      if (still) body.at.copy(home)
      else {
        // Thrown out from behind the phone.
        body.at.set(out * 0.5, home.y * 0.75, -1.9)
        body.speed.set(out * 6, home.y * 0.9, 0)
        body.spin.set(1.5, out * 8, 0)
        body.ghost = true
      }
      return {
        code: p.code, tone: role(currency.tone), radius: p.radius, group, home, aim, body, seed: i * 1.7,
        wait: still ? 0 : 0.62 + 0.085 * [0, 2, 1, 3, 5, 4][i], inserting: null as null | { t: number; from: THREE.Vector3; turn: THREE.Quaternion; landed: boolean },
        grown: still ? 1 : 0,
      }
    })
  type Coin = ReturnType<typeof makeCoins>[number]
  let coins: Coin[] = []
  let bodies: Body[] = []

  /* Where things are on the page. The camera looks at the phone's middle, and the picture is shifted to it. */
  let unit = 100
  let size = { w: 1, h: 1 }
  let middle = { x: 0, y: 0 }
  let mouth = new THREE.Vector3(0, 1.8, 0)
  const measure = () => {
    const h = hero.getBoundingClientRect()
    const p = stand.getBoundingClientRect()
    const s = slot()?.getBoundingClientRect()
    const now = phone.getBoundingClientRect()
    size = { w: h.width, h: canvas.clientHeight }
    middle = { x: p.left - h.left + p.width / 2, y: p.top - h.top + p.height / 2 }
    unit = p.width / 3
    if (s) mouth = new THREE.Vector3(0, -(s.top + s.height / 2 - now.top - p.height / 2) / unit, 0)
    renderer.setSize(size.w, size.h, false)
    camera.aspect = size.w / size.h
    camera.position.set(0, 0, size.h / unit / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
    camera.far = camera.position.z + 30
    camera.setViewOffset(size.w, size.h, size.w / 2 - middle.x, size.h / 2 - middle.y, size.w, size.h)
    // The lines lie far behind the coins, at the scale that gives them the page's pixels there.
    const back = -4
    const pixel = (camera.position.z - back) / camera.position.z / unit
    lines.fit(size.w, h.height)
    lines.group.position.set(-middle.x * pixel, middle.y * pixel, back)
    lines.group.scale.set(pixel, -pixel, 1)
  }
  // A breath between the heavy steps, so the wordmark goes on lighting up meanwhile.
  const breath = () => new Promise((r) => setTimeout(r, 16))
  await breath()
  measure()
  await breath()
  coins = makeCoins()
  bodies = coins.map((c) => c.body)

  const resize = new ResizeObserver(() => {
    const now = tight()
    if (now !== narrow) {
      narrow = now
      for (const c of coins) scene.remove(c.group)
      held = null
      coins = makeCoins()
      bodies = coins.map((c) => c.body)
    }
    measure()
  })

  /* The hand. */
  const ray = new THREE.Raycaster()
  const pointer = { x: 0, y: 0, at: new THREE.Vector3(), speed: new THREE.Vector3(), time: 0 }
  let held: null | { coin: Coin; grip: THREE.Vector3; depth: number; moved: number; since: number } = null
  const aimRay = (e: PointerEvent | Touch) => {
    const h = hero.getBoundingClientRect()
    pointer.x = e.clientX - h.left
    pointer.y = e.clientY - h.top
    ray.setFromCamera(new THREE.Vector2((pointer.x / size.w) * 2 - 1, 1 - (pointer.y / size.h) * 2), camera)
  }
  const onPlane = (z: number) => ray.ray.at((z - ray.ray.origin.z) / ray.ray.direction.z, new THREE.Vector3())
  const overPhone = () => Math.abs(pointer.x - middle.x) < unit * 1.5 && Math.abs(pointer.y - middle.y) < unit * 3.25
  const pick = () => {
    let best: null | { coin: Coin; point: THREE.Vector3; distance: number } = null
    for (const coin of coins) {
      if (coin.inserting) continue
      const hit = ray.intersectObject(coin.group.children[0], false)[0]
      if (hit && (!best || hit.distance < best.distance) && !(hit.point.z < 0 && overPhone())) best = { coin, point: hit.point, distance: hit.distance }
    }
    return best
  }
  const control = (e: Event) => (e.target as Element).closest("a,button")

  const grab = () => {
    const hit = pick()
    if (!hit) return false
    const { at, turned } = hit.coin.body
    // Held a little inside the edge: the coin swings from the finger, but does not whip round.
    held = { coin: hit.coin, grip: hit.point.clone().sub(at).multiplyScalar(0.6).applyQuaternion(turned.clone().invert()), depth: hit.point.z, moved: 0, since: performance.now() }
    hit.coin.body.overPhone = true
    pointer.at.copy(onPlane(held.depth))
    hero.setAttribute("data-held", "")
    return true
  }
  const release = () => {
    if (!held) return
    const { coin, moved, since } = held
    held = null
    hero.removeAttribute("data-held")
    coin.body.overPhone = false
    if (moved < 6 && performance.now() - since < 350) {
      // A click tosses the coin: it turns over and comes back.
      coin.body.spin.add(a.set(-11, 3, 0))
      coin.body.push(a.set(0, 2.2, 0.4))
    } else if (overPhone()) insert(coin)
  }
  const insert = (coin: Coin) => {
    coin.inserting = { t: 0, from: coin.body.at.clone(), turn: coin.body.turned.clone(), landed: false }
    coin.body.ghost = true
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || control(e)) return
    aimRay(e)
    if (grab()) { e.preventDefault(); hero.setPointerCapture(e.pointerId) }
  }
  const moveTo = (e: PointerEvent) => {
    const [x, y] = [pointer.x, pointer.y]
    aimRay(e)
    if (held) {
      held.moved += Math.hypot(pointer.x - x, pointer.y - y)
      return
    }
    const hit = e.pointerType === "mouse" && !control(e) ? pick() : null
    hero.toggleAttribute("data-over", Boolean(hit))
    // Brushed by the cursor: pushed where it is touched, so it also turns.
    if (hit) {
      const push = new THREE.Vector3(pointer.x - x, y - pointer.y, -4).multiplyScalar(0.012).clampLength(0, 0.5)
      hit.coin.body.push(push, hit.point)
    }
  }
  // A finger on a coin carries it; anywhere else it scrolls the page.
  const touch = (e: TouchEvent) => {
    if (control(e)) return
    aimRay(e.touches[0])
    if (pick()) e.preventDefault()
  }
  hero.addEventListener("pointerdown", down)
  hero.addEventListener("pointermove", moveTo)
  hero.addEventListener("pointerup", release)
  hero.addEventListener("pointercancel", release)
  hero.addEventListener("touchstart", touch, { passive: false })

  /* Time. */
  const [a, b, c3] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const [q1, q2] = [new THREE.Quaternion(), new THREE.Quaternion()]
  const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0, 0))

  const hang = (coin: Coin, dt: number, now: number) => {
    const { body } = coin
    const { at } = body
    const sway = still ? 0 : 1
    const goal = c3.copy(coin.home)
    goal.x += Math.sin(now * 0.5 + coin.seed) * 0.07 * sway
    goal.y += Math.sin(now * 0.7 + coin.seed * 2) * 0.12 * sway
    // Still behind the phone: out past its edge first, then forward, never through it.
    if (at.z < 0 && goal.z > 0 && Math.abs(at.x) < 1.6 + coin.radius * 1.25 && Math.abs(at.y) < 3.4 + coin.radius * 1.25) {
      goal.z = -1.9
      goal.x = Math.sign(goal.x) * Math.max(Math.abs(goal.x), 2.2 + coin.radius * 1.25)
    }
    body.push(goal.sub(at).multiplyScalar(5).addScaledVector(body.speed, -1.1).multiplyScalar(dt))

    // Turned back to its pose only when it has almost stopped spinning: a spin is left to play out.
    const spin = body.spin.length()
    const hold = Math.max(0.06, 1 - spin / 5)
    q1.copy(body.turned)
    q2.copy(coin.aim)
    if (sway) q2.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(now * 0.6 + coin.seed) * 0.12, Math.sin(now * 0.43 + coin.seed * 3) * 0.22, 0)))
    // Both faces carry the sign: the nearer one will do.
    const other = q2.clone().multiply(TURNED)
    if (Math.abs(other.dot(q1)) > Math.abs(q2.dot(q1))) q2.copy(other)
    const turn = q2.multiply(q1.invert())
    if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w)
    const angle = 2 * Math.acos(Math.min(1, turn.w))
    b.set(turn.x, turn.y, turn.z)
    if (b.lengthSq() > 1e-8) b.normalize().multiplyScalar(angle * 9 * hold)
    body.spin.add(b.addScaledVector(body.spin, -2.2 * hold).multiplyScalar(dt))
  }

  const carry = (dt: number) => {
    const { coin, grip, depth } = held!
    held!.depth += (1.9 - depth) * Math.min(1, dt * 8)
    const goal = onPlane(held!.depth)
    const point = a.copy(grip).applyQuaternion(coin.body.turned).add(coin.body.at)
    const v = coin.body.speedAt(point, b)
    coin.body.push(goal.sub(point).multiplyScalar(140).addScaledVector(v, -16).multiplyScalar(dt), point)
    coin.body.spin.multiplyScalar(Math.exp(-3 * dt))
  }

  /* Into the slot: up to the glass and flat, then straight through; the plate hides what is past it. */
  const put = (coin: Coin, dt: number) => {
    const i = coin.inserting!
    i.t += dt
    const first = ease(Math.min(1, i.t / 0.5))
    const second = Math.min(1, Math.max(0, (i.t - 0.5) / 0.42)) ** 2
    const r = coin.radius
    const near = a.set(0, mouth.y, r * 1.12)
    const at = b.copy(i.from).lerp(near, first)
    at.z += Math.sin(first * Math.PI) * 0.5 - second * r * 2.3
    // Flat, with the sign's top to the phone, and one slow turn on the way in.
    const flat = q2.copy(FLAT).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (1 - second) * 0.9 * first))
    const turn = q1.copy(i.turn).slerp(flat, first)
    coin.body.at.copy(at)
    coin.body.turned.copy(turn)
    if (!i.landed && second > 0.35) { i.landed = true; lines.pulse(coin.tone, clock); onLand(coin.code) }
    if (second === 1) {
      // Back from behind the phone, to hang where it did.
      coin.inserting = null
      coin.grown = 0
      coin.wait = 0.7
      coin.body.at.set(Math.sign(coin.home.x) * 0.7, coin.home.y * 0.7, -1.9)
      coin.body.speed.set(0, 0, 0)
      coin.body.spin.set(1, Math.sign(coin.home.x) * 7, 0)
    }
  }

  const advance = (dt: number) => {
    for (const coin of coins) {
      if (coin.wait > 0) {
        coin.wait -= dt
        if (coin.wait <= 0) coin.body.ghost = false
        continue
      }
      if (coin.grown < 1) coin.grown = Math.min(1, coin.grown + dt / 0.5)
      if (coin.inserting) put(coin, dt)
      else if (held?.coin === coin) carry(dt)
      else hang(coin, dt, clock)
    }
    step(bodies, body, dt)
  }

  let clock = 0
  let entered = -1
  const draw = (dt: number, now: number) => {
    clock = now
    if (entered < 0) entered = clock
    // While the phone slides in, what it hides goes with it.
    if (clock - entered < 2.5) plate.position.y = shade.position.y = (stand.getBoundingClientRect().top - phone.getBoundingClientRect().top) / unit
    lines.move(clock)
    const steps = Math.max(1, Math.round(dt * 60))
    for (let i = 0; i < steps; i++) advance(dt / steps)
    for (const coin of coins) {
      coin.group.visible = coin.wait <= 0
      coin.group.position.copy(coin.body.at)
      coin.group.quaternion.copy(coin.body.turned)
      coin.group.scale.setScalar(Math.max(0.001, coin.radius * ease(coin.grown)))
    }
    renderer.render(scene, camera)
  }
  const loop = run(canvas, renderer, draw, () => {})
  scene.environment = await environment
  await breath()
  await renderer.compileAsync(scene, camera)
  // One frame out of sight: the rest of the shaders and the geometry go to the card now, not in the first moment of motion.
  for (const c of coins) c.group.visible = true
  renderer.render(scene, camera)
  renderer.clear()
  resize.observe(hero)
  resize.observe(stand)

  return {
    enter: loop.watch,
    drop(code) {
      const coin = coins.find((c) => c.code === code)
      if (!coin || coin.inserting || coin.wait > 0) return false
      if (held?.coin === coin) release()
      if (!coin.inserting) insert(coin)
      return true
    },
    dispose() {
      loop.end()
      resize.disconnect()
      hero.removeEventListener("pointerdown", down)
      hero.removeEventListener("pointermove", moveTo)
      hero.removeEventListener("pointerup", release)
      hero.removeEventListener("pointercancel", release)
      hero.removeEventListener("touchstart", touch)
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
