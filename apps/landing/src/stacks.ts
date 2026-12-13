/*
 * A month of spending as stacks of coins, one coin for about forty dollars. They fall in one by one when the block comes
 * up; a stack under the hand loosens like a spring and its sum lights up (`onPoint`).
 */
import * as THREE from "three"
import { createCoin, HALF } from "./coin"
import type { Tone } from "./currencies"
import { calm, type Show } from "./show"
import { role, run, stage } from "./stage"

export type Stack = { name: string; sum: number; coins: number; tone: Tone; neon: boolean }

const THICK = HALF * 2 + 0.015

export async function createStacks({ canvas, area, words, labels, stacks, onPoint }: {
  canvas: HTMLCanvasElement
  area: HTMLElement
  /** The text of the block: the stacks keep clear of it. */
  words: HTMLElement
  /** The DOM labels, in the order of the stacks: placed under them here. */
  labels: HTMLElement[]
  stacks: Stack[]
  onPoint: (i: number) => void
}): Promise<(Show & { start: () => void }) | null> {
  const made = stage(canvas)
  if (!made) return null
  const { renderer, scene, key, environment } = made
  const still = calm()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 120)
  key.position.set(-5, 11, 9)
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -5, near: 1, far: 34 })
  key.shadow.mapSize.set(1536, 1536)

  const middle = (stacks.length - 1) / 2
  const piles = stacks.map((s, i) => {
    const tone = role(s.tone)
    const coins = Array.from({ length: s.coins }, (_, k) => {
      const group = createCoin(k === s.coins - 1 ? "$" : null, tone, s.neon, false)
      // Not a machine's stack: each lies a little to its own side.
      const off = { x: Math.sin(i * 7.1 + k * 2.3) * 0.07, z: Math.cos(i * 3.7 + k * 3.1) * 0.07 }
      scene.add(group)
      return { group, off, at: 0.18 * i + 0.1 * k }
    })
    // Its light on the floor, and on the neighbours.
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.ShaderMaterial({
      uniforms: { tone: { value: tone }, on: { value: 0 } },
      vertexShader: "varying vec2 p; void main() { p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 tone; uniform float on; varying vec2 p; void main() { float d = length(p); gl_FragColor = vec4(tone * on * 0.34 * pow(max(0.0, 1.0 - d), 2.4), 0.0); }",
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    }))
    pool.rotation.x = -Math.PI / 2
    pool.position.set(0, -HALF - 0.01, 0)
    scene.add(pool)
    return { x: 0, coins, tone, floor: pool, pool: pool.material, loose: 0 }
  })
  // Two lamps for all: one stays on the highest stack, one goes to the stack under the hand.
  const highest = stacks.reduce((a, s, i) => (s.coins > stacks[a].coins ? i : a), 0)
  const lamps = [0, 1].map(() => new THREE.PointLight("#ffffff", 0, 6, 1.5))
  scene.add(...lamps)
  const shine = (l: THREE.PointLight, i: number, power: number) => {
    l.color.copy(piles[i].tone)
    l.position.set(piles[i].x, stacks[i].coins * THICK + 0.6, 0.9)
    l.intensity = power
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.45 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -HALF - 0.005
  floor.receiveShadow = true
  scene.add(floor)

  let wide = 1, high = 1, gap = 2.75
  const measure = () => {
    wide = canvas.clientWidth
    high = canvas.clientHeight
    renderer.setSize(wide, high, false)
    camera.aspect = wide / high
    // All the stacks across the width, with room at the sides; on a wide screen the height decides.
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const tall = Math.max(...stacks.map((s) => s.coins)) * THICK
    const p = new THREE.Vector3()
    const at = (x: number, y: number, z: number) => { p.set(x, y, z).project(camera); return { x: ((p.x + 1) / 2) * wide, y: ((1 - p.y) / 2) * high } }
    const under = Math.max(84, Math.min(150, high * 0.15))
    const stand = (far: number) => {
      // The stacks share the width, but neither touch nor lose each other.
      gap = Math.max(2.2, Math.min(3.2, (far * 2 * tan * camera.aspect * 0.86) / stacks.length))
      piles.forEach((pile, i) => { pile.x = pile.floor.position.x = (i - middle) * gap })
      camera.position.set(0, far * 0.36 + 1.2, far * 0.95)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()
      // Moved as a picture, so the floor lies where its labels still fit under it.
      camera.clearViewOffset()
      camera.updateProjectionMatrix()
      camera.setViewOffset(wide, high, 0, at(0, -HALF, 1.15).y - (high - under), wide, high)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    let far = Math.max((stacks.length * (camera.aspect > 1.1 ? 3 : 2.2) + 0.4) / 2 / tan / camera.aspect, (tall + 5.4) / 2 / tan)
    stand(far)
    // Smaller and smaller, until no stack stands behind the words or goes out at the top or the side.
    const text = { right: words.offsetLeft + Math.max(...[...words.children].map((c) => (c as HTMLElement).offsetWidth)) + 12, bottom: words.offsetTop + words.offsetHeight + 12 }
    const hides = () => piles.some((pile, i) => {
      const top = at(pile.x - 1.05, stacks[i].coins * THICK, -0.6)
      return top.y < 16 || at(pile.x + 1.15, stacks[i].coins * THICK, 0).x > wide - 12 || (top.x < text.right && top.y < text.bottom)
    })
    for (let i = 0; i < 30 && hides(); i++) stand((far *= 1.05))
    left = 3
    labels.forEach((l, i) => {
      const foot = at(piles[i].x, -HALF, 1.15)
      l.style.transform = `translate(-50%, 0) translate(${foot.x}px, ${foot.y + 10}px)`
    })
  }

  let began = still ? -100 : Infinity
  let pointed = -1
  const point = (i: number) => { if (i !== pointed) { pointed = i; onPoint(i) } }
  const ray = new THREE.Raycaster()
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
    // Where the hand crosses the plane of the stacks.
    const t = -ray.ray.origin.z / ray.ray.direction.z
    const [x, y] = [ray.ray.origin.x + ray.ray.direction.x * t, ray.ray.origin.y + ray.ray.direction.y * t]
    const i = Math.round(x / gap + middle)
    point(i >= 0 && i < piles.length && Math.abs(x - piles[i].x) < 1.25 && y > -2 && y < stacks[i].coins * THICK * 1.6 + 1 ? i : -1)
  }
  const leave = () => point(-1)
  area.addEventListener("pointermove", move)
  area.addEventListener("pointerdown", move)
  area.addEventListener("pointerleave", leave)

  let clock = 0
  /** Frames still to draw: a still picture is not drawn again. */
  let left = 3
  const last = Math.max(...piles.map((p) => p.coins[p.coins.length - 1].at)) + 1.6
  const draw = (dt: number, now: number) => {
    clock = now
    const busy = pointed >= 0 || piles.some((p) => p.loose > 0.002) || (now > began && now - began < last)
    if (busy) left = 3
    else if (--left < 0) return
    renderer.shadowMap.needsUpdate = true
    piles.forEach((pile, i) => {
      pile.loose += ((i === pointed ? 1 : 0) - pile.loose) * Math.min(1, dt * 9)
      let landed = 0
      pile.coins.forEach(({ group, off, at }, k) => {
        const t = now - began - at
        const drop = 0.42
        group.visible = t > 0
        if (t <= 0) return
        const down = Math.min(1, t / drop)
        const after = Math.max(0, t - drop)
        if (after > 0) landed++
        // Falls, knocks once and lies down.
        const knock = after > 0 ? Math.abs(Math.sin(after * 13)) * Math.exp(-after * 8) : 0
        const rest = k * THICK
        const wave = pile.loose * (k * 0.17 + Math.sin(now * 2.6 - k * 0.55) * 0.05 * k * 0.4)
        group.position.set(pile.x + off.x, rest + (1 - down * down) * 9 + knock * 0.3 + wave, off.z)
        const rock = (1 - down) * 0.9 + Math.exp(-after * 6) * Math.sin(after * 22) * (after > 0 ? 0.1 : 0)
        group.rotation.set(rock * Math.cos(k * 2.1 + i), 0, rock * Math.sin(k * 2.1 + i))
      })
      const on = landed / pile.coins.length
      pile.pool.uniforms.on.value = on * (0.75 + pile.loose * 0.7)
      if (i === highest) shine(lamps[0], i, on * 6)
      if (i !== highest && (pointed < 0 ? pile.loose > 0.3 : i === pointed)) shine(lamps[1], i, pile.loose * 10)
    })
    renderer.render(scene, camera)
  }
  renderer.shadowMap.autoUpdate = false
  const loop = run(canvas, renderer, draw, () => { left = 3 })
  scene.environment = await environment
  measure()
  await renderer.compileAsync(scene, camera)
  const resize = new ResizeObserver(measure)
  resize.observe(canvas)
  resize.observe(words)
  loop.watch()
  return {
    start() { if (!still) began = clock + 0.15 },
    dispose() {
      loop.end()
      resize.disconnect()
      area.removeEventListener("pointermove", move)
      area.removeEventListener("pointerdown", move)
      area.removeEventListener("pointerleave", leave)
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
