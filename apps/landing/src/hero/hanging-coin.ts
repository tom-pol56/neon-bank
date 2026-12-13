/*
 * A coin of the first screen and what it does by itself: flies out from behind the phone, hangs on a soft spring at its
 * own place, and goes into the slot when it is let go over the phone. What the hand does to it is in hand.ts.
 */
import * as THREE from "three"
import { createCoin, HALF } from "../coins/coin"
import { CURRENCIES } from "../coins/currencies"
import { role } from "../coins/stage"
import { ease } from "../page/show"
import { Body } from "./physics"
import type { Place } from "./places"

/** A coin's axis is its Y: turned to the eye, its sign upright. */
const FACING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)
const OTHER_FACE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI)
/** Lying in front of the slot, a little tipped to the eye. */
const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0, 0))
const UP = new THREE.Vector3(0, 1, 0)

/** How deep behind the phone's glass a coin waits before it comes out. */
const BEHIND = -1.9
/** Seconds: to lie flat before the slot, and to go through it. */
const TO_THE_SLOT = 0.5
const THROUGH = 0.42
/** The order in which the coins fly out, by their place in the list. */
const TURN = [0, 2, 1, 3, 5, 4]

export type Inserting = { time: number; from: THREE.Vector3; turn: THREE.Quaternion; landed: boolean }

export type HangingCoin = {
  code: string
  tone: THREE.Color
  radius: number
  group: THREE.Group
  home: THREE.Vector3
  /** How it is turned when it hangs still. */
  aim: THREE.Quaternion
  body: Body
  /** Makes each sway in its own time. */
  seed: number
  /** Seconds before it comes out; until then it is not there. */
  wait: number
  /** 0 to 1: it grows as it comes out. */
  grown: number
  inserting: Inserting | null
}

/** `still`: for a visitor who asked for no motion, everything is in its place from the start. */
export function createHangingCoin(place: Place, i: number, still: boolean): HangingCoin {
  const currency = CURRENCIES.find((c) => c.code === place.code)
  if (!currency) throw new Error(`No currency ${place.code}`)
  const tone = role(currency.tone)
  const home = new THREE.Vector3(...place.at)
  const aim = new THREE.Quaternion().setFromEuler(new THREE.Euler(...place.tilt, "YXZ")).multiply(FACING)
  const body = new Body(place.radius, HALF)
  body.turned.copy(aim)
  if (still) body.at.copy(home)
  else {
    const side = Math.sign(home.x)
    body.at.set(side * 0.5, home.y * 0.75, BEHIND)
    body.speed.set(side * 6, home.y * 0.9, 0)
    body.spin.set(1.5, side * 8, 0)
    body.ghost = true
  }
  return {
    code: place.code,
    tone,
    radius: place.radius,
    group: createCoin(currency.sign, tone, place.neon),
    home,
    aim,
    body,
    seed: i * 1.7,
    wait: still ? 0 : 0.62 + 0.085 * TURN[i],
    grown: still ? 1 : 0,
    inserting: null,
  }
}

export function insert(coin: HangingCoin) {
  coin.inserting = { time: 0, from: coin.body.at.clone(), turn: coin.body.turned.clone(), landed: false }
  coin.body.ghost = true
}

/** Counts down to its coming out and grows it. False while it is not there yet. */
export function comeOut(coin: HangingCoin, dt: number) {
  if (coin.wait > 0) {
    coin.wait -= dt
    if (coin.wait <= 0) coin.body.ghost = false
    return false
  }
  coin.grown = Math.min(1, coin.grown + dt / 0.5)
  return true
}

// Used over and over in every frame, so no new objects are made there.
const [goal, pull] = [new THREE.Vector3(), new THREE.Vector3()]
const [now, wanted, sway] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]
const angles = new THREE.Euler()

/** One step of hanging: pulled to its place and turned back to its pose. */
export function hang({ body, home, aim, radius, seed }: HangingCoin, dt: number, time: number, still: boolean) {
  const { at } = body
  goal.copy(home)
  if (!still) {
    goal.x += Math.sin(time * 0.5 + seed) * 0.07
    goal.y += Math.sin(time * 0.7 + seed * 2) * 0.12
  }
  // Still behind the phone: out past its edge first, then forward, never through it.
  const room = radius * 1.25
  if (at.z < 0 && goal.z > 0 && Math.abs(at.x) < 1.6 + room && Math.abs(at.y) < 3.4 + room) {
    goal.z = BEHIND
    goal.x = Math.sign(goal.x) * Math.max(Math.abs(goal.x), 2.2 + room)
  }
  body.push(goal.sub(at).multiplyScalar(5).addScaledVector(body.speed, -1.1).multiplyScalar(dt))

  // Turned back only when it has almost stopped spinning: a spin is left to play out.
  const hold = Math.max(0.06, 1 - body.spin.length() / 5)
  now.copy(body.turned)
  wanted.copy(aim)
  if (!still) wanted.premultiply(sway.setFromEuler(angles.set(Math.sin(time * 0.6 + seed) * 0.12, Math.sin(time * 0.43 + seed * 3) * 0.22, 0)))
  // Both faces carry the sign: the nearer one will do.
  sway.copy(wanted).multiply(OTHER_FACE)
  if (Math.abs(sway.dot(now)) > Math.abs(wanted.dot(now))) wanted.copy(sway)
  // The turn that is left, as an axis and an angle, the shorter way round.
  const rest = wanted.multiply(now.invert())
  if (rest.w < 0) rest.set(-rest.x, -rest.y, -rest.z, -rest.w)
  pull.set(rest.x, rest.y, rest.z)
  if (pull.lengthSq() > 1e-8) pull.normalize().multiplyScalar(2 * Math.acos(Math.min(1, rest.w)) * 9 * hold)
  body.spin.add(pull.addScaledVector(body.spin, -2.2 * hold).multiplyScalar(dt))
}

/**
 * One step into the slot: up to the glass and flat, then straight through; the phone's plate hides what is past it.
 * `onLand` is called once, when the coin is about a third of the way in.
 */
export function goIn(coin: HangingCoin, dt: number, slot: THREE.Vector3, onLand: () => void) {
  const { inserting, body, radius, home } = coin
  if (!inserting) return
  inserting.time += dt
  const first = ease(Math.min(1, inserting.time / TO_THE_SLOT))
  const second = Math.min(1, Math.max(0, (inserting.time - TO_THE_SLOT) / THROUGH)) ** 2
  body.at.copy(inserting.from).lerp(goal.set(0, slot.y, radius * 1.12), first)
  body.at.z += Math.sin(first * Math.PI) * 0.5 - second * radius * 2.3
  // One slow turn on the way in, so it does not move like a picture.
  wanted.copy(FLAT).multiply(sway.setFromAxisAngle(UP, (1 - second) * 0.9 * first))
  body.turned.copy(inserting.turn).slerp(wanted, first)
  if (!inserting.landed && second > 0.35) {
    inserting.landed = true
    onLand()
  }
  if (second < 1) return
  // Back from behind the phone, to hang where it did.
  const side = Math.sign(home.x)
  coin.inserting = null
  coin.grown = 0
  coin.wait = 0.7
  body.at.set(side * 0.7, home.y * 0.7, BEHIND)
  body.speed.set(0, 0, 0)
  body.spin.set(1, side * 7, 0)
}
