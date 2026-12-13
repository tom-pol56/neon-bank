/*
 * The coins and the neon lines of the first screen, on a clear canvas over the page. This file puts the parts together
 * and runs their time: the places (places.ts), what a coin does (hanging-coin.ts), the hand (hand.ts), the collisions
 * (physics.ts), the lines (lines.ts) and how it all lies over the DOM (view.ts, phone-glass.ts).
 */
import { disposeCoin } from "../coins/coin"
import { role, run, stage } from "../coins/stage"
import { calm, ease } from "../page/show"
import { createHand } from "./hand"
import { comeOut, createHangingCoin, goIn, hang, insert, type HangingCoin } from "./hanging-coin"
import { createLines } from "./lines"
import { createPhoneGlass, PHONE_BODY } from "./phone-glass"
import { step } from "./physics"
import { NARROW, WIDE } from "./places"
import { createView } from "./view"

export type Scene = {
  enter: () => void
  /** Sends a coin into the phone by itself; false when it is already on its way. */
  drop: (code: string) => boolean
  dispose: () => void
}

/** A page narrower than so many phones has no room for the wide places. */
const PHONES_ACROSS = 2.9
/** The lines lie far behind the coins. */
const LINES_AT = -4
/** Seconds in which the phone has surely stopped sliding. */
const SLIDE = 2.5

/** Lets the page draw a frame between two heavy steps, so the wordmark goes on lighting up. */
const breath = () => new Promise((done) => setTimeout(done, 16))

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
  const view = createView({ hero, canvas, stand, phone, slot })
  const glass = createPhoneGlass()
  const lines = createLines(role("brand-strong"), still)
  scene.add(glass, lines.group)

  let narrow: boolean | null = null
  let coins: HangingCoin[] = []
  const hand = createHand({ hero, view, coins: () => coins })

  const measure = () => {
    view.measure()
    renderer.setSize(view.width, view.height, false)
    lines.fit(view.width, hero.clientHeight)
    view.layBehind(lines.group, LINES_AT)
  }
  /** Makes the coins for the shape of the page, anew when it has changed. */
  const placeCoins = () => {
    const now = hero.clientWidth < stand.clientWidth * PHONES_ACROSS
    if (now === narrow) return
    narrow = now
    hand.open()
    for (const { group } of coins) {
      scene.remove(group)
      disposeCoin(group)
    }
    coins = (narrow ? NARROW : WIDE).map((place, i) => createHangingCoin(place, i, still))
    scene.add(...coins.map((c) => c.group))
  }
  await breath()
  measure()
  await breath()
  placeCoins()

  let clock = 0
  let entered = -1
  const advance = (dt: number) => {
    for (const coin of coins) {
      if (!comeOut(coin, dt)) continue
      if (coin.inserting) {
        goIn(coin, dt, view.slot, () => {
          lines.pulse(coin.tone, clock)
          onLand(coin.code)
        })
      } else if (hand.holds(coin)) hand.carry(dt)
      else hang(coin, dt, clock, still)
    }
    step(coins.map((c) => c.body), PHONE_BODY, dt)
  }
  const draw = (dt: number, now: number) => {
    clock = now
    if (entered < 0) entered = now
    // While the phone slides in, what it hides goes with it.
    if (now - entered < SLIDE) glass.position.y = view.sliding()
    lines.move(now)
    // Always in short steps: a slow computer shows fewer frames, not a slower world.
    const steps = Math.max(1, Math.round(dt * 60))
    for (let i = 0; i < steps; i++) advance(dt / steps)
    for (const { group, body, radius, wait, grown } of coins) {
      group.visible = wait <= 0
      group.position.copy(body.at)
      group.quaternion.copy(body.turned)
      group.scale.setScalar(Math.max(0.001, radius * ease(grown)))
    }
    renderer.render(scene, view.camera)
  }
  const loop = run(canvas, renderer, draw)

  scene.environment = await environment
  await breath()
  await renderer.compileAsync(scene, view.camera)
  // One frame out of sight: the rest of the shaders and the geometry go to the card now, not in the first moment of motion.
  renderer.render(scene, view.camera)
  renderer.clear()
  const resize = new ResizeObserver(() => {
    placeCoins()
    measure()
  })
  resize.observe(hero)
  resize.observe(stand)

  return {
    enter: loop.watch,
    drop(code) {
      const coin = coins.find((c) => c.code === code)
      if (!coin || coin.inserting || coin.wait > 0) return false
      if (hand.holds(coin)) hand.open()
      insert(coin)
      return true
    },
    dispose() {
      loop.end()
      resize.disconnect()
      hand.dispose()
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
