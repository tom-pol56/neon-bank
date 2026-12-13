/*
 * The landing's rules that a picture does not show, checked in `pnpm check`: what a coin is worth, whether the stacks
 * are true to the month, the walk along the neon lines and the small physics of the coins. Each case names what it expects; a failure prints which.
 */
import { Vector3 } from "three"
import { asWritten, CURRENCIES, inDollars } from "./coins/currencies.ts"
import { walk } from "./hero/path.ts"
import { PHONE_BODY } from "./hero/phone-glass.ts"
import { Body, step } from "./hero/physics.ts"
import { NARROW, WIDE } from "./hero/places.ts"
import { inStacks, MONTH, TOTAL, worthOf } from "./spending/month.ts"

/** As thick as the coins of the page (coin.ts). */
const HALF = 0.17
/** A coin standing with its face to the eye, so two of them meet rim to rim. */
const coin = (at: [number, number, number], speed: [number, number, number] = [0, 0, 0], radius = 1) => {
  const body = new Body(radius, HALF)
  body.at.set(...at)
  body.speed.set(...speed)
  body.turned.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)
  return body
}
/** Plays the coins for so many seconds, in steps of a sixtieth. */
const run = (bodies: Body[], seconds = 2) => {
  for (let i = 0; i < seconds * 60; i++) step(bodies, PHONE_BODY, 1 / 60)
  return bodies
}
/** So near to the eye that the phone does not matter. */
const FAR = 10
const near = (a: number, b: number, by = 1e-6) => Math.abs(a - b) < by
const codes = (list: { code: string }[]) => list.map((c) => c.code).sort().join()

const CASES: [string, () => boolean][] = [
  ["a throw in dollars: whole cents, the rate applied once", () => CURRENCIES.map((c) => `${c.code} ${inDollars(c)}`).join() === "EUR 5850,GBP 2660,JPY 3200,UAH 2400,INR 2260,USD 2500"],
  ["an amount as written: the sign first, thousands apart", () => asWritten(CURRENCIES.find((c) => c.code === "JPY")!) === "¥5,000"],
  ["every currency has one place on a wide page and one on a narrow", () => codes(WIDE) === codes(CURRENCIES) && codes(NARROW) === codes(CURRENCIES)],
  ["no coin hangs inside the phone's glass", () => [...WIDE, ...NARROW].every((p) => Math.abs(p.at[2]) > p.radius * HALF + PHONE_BODY.skin)],

  ["the month adds up to the sum in the words", () => TOTAL === 1_074_32],
  ["the stacks climb, so the words over the first ones stay free", () => MONTH.every((s, i) => i === 0 || s.sum > MONTH[i - 1].sum)],
  ["a stack is true to its sum, to half a coin", () => [true, false].every((tall) => inStacks(worthOf(tall)).every((s) => Math.abs(s.coins * worthOf(tall) - s.sum / 100) <= worthOf(tall) / 2))],
  ["no stack is empty", () => inStacks(worthOf(false)).every((s) => s.coins > 0)],

  ["a walk along a path goes from its first point to its last", () => {
    const points = walk("M0 0C0 50 50 100 100 100C150 100 200 50 200 0", () => 40)
    const last = points[points.length - 1]
    return points.length === 41 && points[0].x === 0 && points[0].y === 0 && near(last.x, 200) && near(last.y, 0)
  }],
  ["its steps are even, whatever the handles do", () => {
    const points = walk("M0 0C0 0 10 0 300 0", () => 10)
    return points.every((p, i) => near(p.x, i * 30, 0.5))
  }],

  ["two coins that meet part again and do not lie in each other", () => {
    const [a, b] = run([coin([-1.5, 0, FAR], [3, 0, 0]), coin([1.5, 0, FAR], [-3, 0, 0])])
    return a.speed.x < 0 && b.speed.x > 0 && a.at.distanceTo(b.at) >= 2
  }],
  ["a meeting makes no speed of its own", () => {
    const [a, b] = run([coin([-1.2, 0, FAR], [3, 0, 0]), coin([1.2, 0.4, FAR])], 0.5)
    const before = 3 * Math.exp(-1.1 * 0.5)
    return near(a.speed.x + b.speed.x, before, 1e-3) && near(a.speed.y + b.speed.y, 0, 1e-3)
  }],
  ["hit off the centre, a coin also turns", () => run([coin([-1.2, 0, FAR], [3, 0, 0]), coin([1.2, 0.8, FAR])], 0.5)[1].spin.length() > 0.1],
  ["a coin thrown at the phone does not go through it", () => run([coin([0, 0, 2], [0, 0, -8])])[0].at.z > 0],
  ["nor from behind", () => run([coin([0, 0, -2], [0, 0, 8])])[0].at.z < 0],
  ["the coin in the hand passes over the phone", () => {
    const held = coin([0, 0, 2], [0, 0, -8])
    held.overPhone = true
    return run([held])[0].at.z < 0
  }],
  ["a ghost is touched by nothing and touches nothing", () => {
    const ghost = coin([0, 0, FAR])
    ghost.ghost = true
    const [a] = run([coin([-1.5, 0, FAR], [3, 0, 0]), ghost])
    return ghost.at.x === 0 && a.speed.y === 0 && a.spin.length() === 0
  }],
  ["left alone, a coin comes to rest", () => run([coin([FAR, 0, 0], [5, 5, 0])], 12)[0].speed.length() < 0.01],
]

let failed = 0
for (const [what, holds] of CASES) {
  if (!holds()) {
    failed++
    console.log(`FAIL    landing: ${what}`)
  }
}
console.log(`landing: ${CASES.length - failed} of ${CASES.length} rules hold`)
if (failed) process.exitCode = 1
