/*
 * A month of spending as stacks of coins. They fall in one by one when the block comes up; a stack under the hand
 * loosens like a spring and its sum lights up (`onPoint`).
 */
import * as THREE from "three"
import { createCoin, HALF } from "../coins/coin"
import { pool } from "../coins/glow"
import { role, run, stage } from "../coins/stage"
import { calm, type Show } from "../page/show"
import { createFrame } from "./frame"
import type { Stack } from "./month"

/** From one coin of a stack to the next. */
const THICK = HALF * 2 + 0.015
/** Seconds: a fall, the pause between two coins of a stack and between two stacks, and the time the last coin needs to lie still. */
const FALL = 0.42
const NEXT_COIN = 0.1
const NEXT_STACK = 0.18
const SETTLED = 1.6
/** Frames drawn after everything has stopped: then the picture is left as it is. */
const AFTER = 3

type Pile = ReturnType<typeof createPile>

function createPile({ coins, tone: name, neon }: Stack, i: number) {
  const tone = role(name)
  const group = new THREE.Group()
  const fallen = Array.from({ length: coins }, (_, k) => {
    const coin = createCoin(k === coins - 1 ? "$" : null, tone, neon, false)
    group.add(coin)
    // Not a machine's stack: each lies a little to its own side.
    const off = { x: Math.sin(i * 7.1 + k * 2.3) * 0.07, z: Math.cos(i * 3.7 + k * 3.1) * 0.07 }
    return { coin, off, at: NEXT_STACK * i + NEXT_COIN * k }
  })
  // Its light on the floor, and on the neighbours.
  const light = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), pool(tone))
  light.rotation.x = -Math.PI / 2
  light.position.y = -HALF - 0.01
  group.add(light)
  return { i, group, fallen, tone, light: light.material, height: coins * THICK, loose: 0 }
}

/** Puts every coin of a pile where it is `since` seconds after the first coin of all fell. Returns the part that has landed. */
function pose(pile: Pile, since: number, now: number) {
  let landed = 0
  pile.fallen.forEach(({ coin, off, at }, k) => {
    const time = since - at
    coin.visible = time > 0
    if (time <= 0) return
    const down = Math.min(1, time / FALL)
    const after = Math.max(0, time - FALL)
    if (after > 0) landed++
    // Falls, knocks once and lies down.
    const knock = Math.abs(Math.sin(after * 13)) * Math.exp(-after * 8) * 0.3
    const rock = (1 - down) * 0.9 + Math.exp(-after * 6) * Math.sin(after * 22) * 0.1
    const spring = pile.loose * (k * 0.17 + Math.sin(now * 2.6 - k * 0.55) * 0.02 * k)
    coin.position.set(off.x, k * THICK + (1 - down * down) * 9 + knock + spring, off.z)
    const way = k * 2.1 + pile.i
    coin.rotation.set(rock * Math.cos(way), 0, rock * Math.sin(way))
  })
  return landed / pile.fallen.length
}

export async function createStacks({ canvas, area, words, labels, stacks, onPoint }: {
  canvas: HTMLCanvasElement
  area: HTMLElement
  /** The text of the block: the stacks keep clear of it. */
  words: HTMLElement
  /** The DOM labels, in the order of the stacks: placed under them here. */
  labels: HTMLElement[]
  stacks: Stack[]
  /** -1 when the hand is on none. */
  onPoint: (i: number) => void
}): Promise<(Show & { start: () => void }) | null> {
  const made = stage(canvas)
  if (!made) return null
  const { renderer, scene, key, environment } = made
  const still = calm()
  key.position.set(-5, 11, 9)
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -5, near: 1, far: 34 })
  key.shadow.mapSize.set(1536, 1536)
  // Drawn anew only with the picture.
  renderer.shadowMap.autoUpdate = false

  const piles = stacks.map(createPile)
  scene.add(...piles.map((p) => p.group))
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.45 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -HALF - 0.005
  floor.receiveShadow = true
  scene.add(floor)

  // Two lamps for all: one stays on the highest stack, one goes to the stack under the hand.
  const highest = piles.reduce((a, b) => (b.height > a.height ? b : a))
  const [steady, following] = [0, 1].map(() => new THREE.PointLight("white", 0, 6, 1.5))
  scene.add(steady, following)
  const shine = (lamp: THREE.PointLight, pile: Pile, power: number) => {
    lamp.color.copy(pile.tone)
    lamp.position.set(pile.group.position.x, pile.height + 0.6, 0.9)
    lamp.intensity = power
  }

  let left = AFTER
  const frame = createFrame(piles.map((p) => p.height))
  const measure = () => {
    const [width, height] = [canvas.clientWidth, canvas.clientHeight]
    renderer.setSize(width, height, false)
    const feet = frame.fit(width, height, words)
    feet.forEach((foot, i) => {
      piles[i].group.position.x = foot.x
      labels[i].style.transform = `translate(-50%, 0) translate(${foot.left}px, ${foot.top + 10}px)`
    })
    left = AFTER
  }

  let pointed = -1
  const point = (i: number) => {
    if (i === pointed) return
    pointed = i
    onPoint(i)
  }
  const move = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    point(frame.stackAt(e.clientX - box.left, e.clientY - box.top))
  }
  const leave = () => point(-1)
  area.addEventListener("pointermove", move)
  area.addEventListener("pointerdown", move)
  area.addEventListener("pointerleave", leave)

  let clock = 0
  let began = still ? -100 : Infinity
  const lasts = Math.max(...piles.map((p) => p.fallen[p.fallen.length - 1].at)) + SETTLED
  const draw = (dt: number, now: number) => {
    clock = now
    const falling = now > began && now - began < lasts
    if (falling || pointed >= 0 || piles.some((p) => p.loose > 0.002)) left = AFTER
    else if (--left < 0) return
    for (const pile of piles) {
      const wanted = pile.i === pointed
      pile.loose += (Number(wanted) - pile.loose) * Math.min(1, dt * 9)
      const landed = pose(pile, now - began, now)
      pile.light.uniforms.on.value = landed * (0.75 + pile.loose * 0.7)
      if (pile === highest) shine(steady, pile, landed * 6)
      // With the hand gone, the lamp fades on the stack it left.
      else if (wanted || (pointed < 0 && pile.loose > 0.3)) shine(following, pile, pile.loose * 10)
    }
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, frame.camera)
  }
  const loop = run(canvas, renderer, draw, () => { left = AFTER })

  scene.environment = await environment
  measure()
  await renderer.compileAsync(scene, frame.camera)
  const resize = new ResizeObserver(measure)
  resize.observe(canvas)
  resize.observe(words)
  loop.watch()
  return {
    start() {
      if (!still) began = clock + 0.15
    },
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
