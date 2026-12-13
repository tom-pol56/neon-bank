/*
 * The way in: the O of the wordmark as a neon tube, with the coins winding round it, before it and behind it, so the
 * middle stays free for the words. The ring leans after the hand.
 */
import * as THREE from "three"
import { createCoin } from "../coins/coin"
import { CURRENCIES } from "../coins/currencies"
import { glow } from "../coins/glow"
import { role, run, stage } from "../coins/stage"
import { calm, ease, type Show } from "../page/show"

const R = 2.7
/** How far from the tube the coins go, and how far out of it they stand: inside it are the words. */
const REACH = 0.5
const OUT = 0.5
const SIZES = [0.62, 0.5, 0.56, 0.48, 0.52, 0.58]
const LAMPS = 4

/** How bright the tube is after so many seconds. It catches as a tube does: on, off, on. */
function catching(time: number) {
  if (time < 0.08) return 0.3
  if (time < 0.16) return 1
  if (time < 0.26) return 0.25
  if (time < 0.36) return 1.15
  if (time < 0.46) return 0.6
  return 1
}

function createTube() {
  const brand = role("brand-strong")
  const hot = brand.clone().lerp(new THREE.Color("white"), 0.35)
  const tube = new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 20, 220), new THREE.MeshBasicMaterial({ color: hot, toneMapped: false }))
  const near = new THREE.Mesh(new THREE.TorusGeometry(R, 0.34, 24, 160), glow(brand, 0.75))
  const wide = new THREE.Mesh(new THREE.TorusGeometry(R, 1.15, 28, 160), glow(brand, 0.2))
  near.renderOrder = wide.renderOrder = 3
  // It lights the coins from all round.
  const lamps = Array.from({ length: LAMPS }, (_, i) => {
    const lamp = new THREE.PointLight(brand, 9, 5, 1.5)
    const angle = (i / LAMPS) * Math.PI * 2 + 0.6
    lamp.position.set(Math.cos(angle) * R, Math.sin(angle) * R, 0)
    return lamp
  })
  return {
    parts: [tube, near, wide, ...lamps],
    shine(bright: number, breath: number) {
      tube.material.color.copy(hot).multiplyScalar(bright)
      near.material.uniforms.power.value = 0.75 * bright
      wide.material.uniforms.power.value = (0.2 + breath) * bright
      for (const lamp of lamps) lamp.intensity = 9 * bright
    },
  }
}

export async function createRing({ canvas, area }: { canvas: HTMLCanvasElement; area: HTMLElement }): Promise<(Show & { start: () => void }) | null> {
  const made = stage(canvas)
  if (!made) return null
  const { renderer, scene, key, environment } = made
  const still = calm()
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100)
  key.intensity = 1.1
  const whole = new THREE.Group()
  const tube = createTube()
  const coins = CURRENCIES.map((c, i) => createCoin(c.sign, role(c.tone), i % 2 === 1, false))
  whole.add(...tube.parts, ...coins)
  scene.add(whole)

  const measure = () => {
    const [width, height] = [canvas.clientWidth, canvas.clientHeight]
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    // The coins too stay in the picture; at the sides of a narrow one they may go out a little.
    camera.position.z = Math.max((R + 1.55) / tan, (R + 0.75) / tan / camera.aspect)
    camera.updateProjectionMatrix()
    // The words inside are set by the ring.
    area.style.setProperty("--ring", `${(R / camera.position.z / tan) * (height / 2)}px`)
  }

  let aim = { x: 0, y: 0 }
  const lean = { x: 0, y: 0 }
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const box = area.getBoundingClientRect()
    aim = { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 }
  }
  area.addEventListener("pointermove", move)

  /** A coin goes along the ring and winds round it at the same time, and comes out of the tube when the ring has lit up. */
  const wind = (coin: THREE.Group, i: number, time: number, since: number) => {
    const out = ease(Math.min(1, Math.max(0, (since - 0.35 - i * 0.09) / 0.9)))
    const along = time * 0.17 + (i / coins.length) * Math.PI * 2
    const round = time * 0.75 + i * 2.2
    const far = R + (Math.cos(round) * REACH + OUT) * out
    coin.position.set(Math.cos(along) * far, Math.sin(along) * far, Math.sin(round) * 0.8 * out)
    coin.rotation.set(Math.PI / 2 + Math.sin(time * 0.6 + i) * 0.55, Math.sin(i * 5.1) * 0.25, Math.sin(time * 0.45 + i * 1.9) * 0.75)
    coin.scale.setScalar(Math.max(0.001, SIZES[i] * out))
  }

  let clock = 0
  let began = still ? -100 : Infinity
  const draw = (dt: number, now: number) => {
    clock = now
    const since = now - began
    // For a visitor who asked for no motion, one good moment of it.
    const time = still ? 4 : now
    const follow = Math.min(1, dt * 4)
    lean.x += (aim.x - lean.x) * follow
    lean.y += (aim.y - lean.y) * follow
    whole.visible = since > 0
    whole.rotation.set(-0.14 + lean.y * 0.5 + Math.sin(time * 0.4) * 0.04, lean.x * 0.7 + Math.sin(time * 0.31) * 0.07, 0)
    const open = 1 - (1 - Math.min(1, Math.max(0, since) / 1.3)) ** 4
    whole.scale.setScalar(0.72 + 0.28 * open)
    tube.shine(catching(since), Math.sin(time * 1.3) * 0.025)
    coins.forEach((coin, i) => wind(coin, i, time, since))
    renderer.render(scene, camera)
  }
  const loop = run(canvas, renderer, draw)

  scene.environment = await environment
  measure()
  await renderer.compileAsync(scene, camera)
  const resize = new ResizeObserver(measure)
  resize.observe(canvas)
  loop.watch()
  return {
    start() {
      if (!still) began = clock + 0.05
    },
    dispose() {
      loop.end()
      resize.disconnect()
      area.removeEventListener("pointermove", move)
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
