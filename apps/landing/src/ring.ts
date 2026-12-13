/*
 * The way in: the O of the wordmark as a neon tube, with the coins winding round it, before it and behind it, so the
 * middle stays free for the words. The ring leans after the hand.
 */
import * as THREE from "three"
import { createCoin, glow } from "./coin"
import { CURRENCIES } from "./currencies"
import { calm, ease, type Show } from "./show"
import { role, run, stage } from "./stage"

const R = 2.7
/** How far from the tube the coins go, and how far out of it they stand: inside it are the words. */
const REACH = 0.5
const OUT = 0.5

export async function createRing({ canvas, area }: { canvas: HTMLCanvasElement; area: HTMLElement }): Promise<(Show & { start: () => void }) | null> {
  const made = stage(canvas)
  if (!made) return null
  const { renderer, scene, key, environment } = made
  const still = calm()
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100)
  key.intensity = 1.1
  const brand = role("brand-strong")
  const hot = brand.clone().lerp(new THREE.Color("white"), 0.35)
  const whole = new THREE.Group()
  scene.add(whole)
  const tube = new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 20, 220), new THREE.MeshBasicMaterial({ color: hot, toneMapped: false }))
  const near = new THREE.Mesh(new THREE.TorusGeometry(R, 0.34, 24, 160), glow(brand, 0.75))
  const wide = new THREE.Mesh(new THREE.TorusGeometry(R, 1.15, 28, 160), glow(brand, 0.2))
  near.renderOrder = wide.renderOrder = 3
  whole.add(tube, near, wide)
  // The tube lights the coins from all round.
  const lamps = [0, 1, 2, 3].map((i) => {
    const l = new THREE.PointLight(brand, 9, 5, 1.5)
    l.position.set(Math.cos((i * Math.PI) / 2 + 0.6) * R, Math.sin((i * Math.PI) / 2 + 0.6) * R, 0)
    whole.add(l)
    return l
  })
  const coins = CURRENCIES.map((c, i) => {
    const group = createCoin(c.sign, role(c.tone), i % 2 === 1, false)
    const size = [0.62, 0.5, 0.56, 0.48, 0.52, 0.58][i]
    whole.add(group)
    return { group, size, i }
  })

  const measure = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight]
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    // The coins too stay in the picture; at the sides of a narrow one they may go out a little.
    camera.position.z = Math.max((R + 1.55) / tan, (R + 0.75) / tan / camera.aspect)
    camera.updateProjectionMatrix()
    // The words inside are set by the ring.
    area.style.setProperty("--ring", `${(R / camera.position.z / tan) * (h / 2)}px`)
  }
  let aim = { x: 0, y: 0 }
  const lean = { x: 0, y: 0 }
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const r = area.getBoundingClientRect()
    aim = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }
  }
  area.addEventListener("pointermove", move)

  let clock = 0
  let began = still ? -100 : Infinity
  const draw = (dt: number, now: number) => {
    clock = now
    const t = now - began
    const time = still ? 4 : now
    lean.x += (aim.x - lean.x) * Math.min(1, dt * 4)
    lean.y += (aim.y - lean.y) * Math.min(1, dt * 4)
    whole.visible = t > 0
    whole.rotation.set(-0.14 + lean.y * 0.5 + Math.sin(time * 0.4) * 0.04, lean.x * 0.7 + Math.sin(time * 0.31) * 0.07, 0)
    // Catches like a tube: on, off, on.
    const lit = t < 0.08 ? 0.3 : t < 0.16 ? 1 : t < 0.26 ? 0.25 : t < 0.36 ? 1.15 : t < 0.46 ? 0.6 : 1
    tube.material.color.copy(hot).multiplyScalar(lit)
    near.material.uniforms.power.value = 0.75 * lit
    wide.material.uniforms.power.value = (0.2 + Math.sin(time * 1.3) * 0.025) * lit
    for (const l of lamps) l.intensity = 9 * lit
    const open = 1 - Math.pow(1 - Math.min(1, Math.max(0, t) / 1.3), 4)
    whole.scale.setScalar(0.72 + 0.28 * open)
    for (const { group, size, i } of coins) {
      const out = ease(Math.min(1, Math.max(0, (t - 0.35 - i * 0.09) / 0.9)))
      const along = time * 0.17 + (i / coins.length) * Math.PI * 2
      const round = time * 0.75 + i * 2.2
      const far = R + (Math.cos(round) * REACH + OUT) * out
      group.position.set(Math.cos(along) * far, Math.sin(along) * far, Math.sin(round) * 0.8 * out)
      group.rotation.set(Math.PI / 2 + Math.sin(time * 0.6 + i) * 0.55, Math.sin(i * 5.1) * 0.25, Math.sin(time * 0.45 + i * 1.9) * 0.75)
      group.scale.setScalar(Math.max(0.001, size * out))
    }
    renderer.render(scene, camera)
  }
  const loop = run(canvas, renderer, draw, () => {})
  scene.environment = await environment
  measure()
  await renderer.compileAsync(scene, camera)
  const resize = new ResizeObserver(measure)
  resize.observe(canvas)
  loop.watch()
  return {
    start() { if (!still) began = clock + 0.05 },
    dispose() {
      loop.end()
      resize.disconnect()
      area.removeEventListener("pointermove", move)
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
