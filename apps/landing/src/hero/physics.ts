/*
 * What the coins need of physics, and no more: discs with round edges that push one another and the phone, turn when
 * they are hit off the centre, and lose speed by themselves. No gravity. A general engine did the same in 1.5 MB.
 *
 * A coin is a flat disc grown by half of its thickness in every direction, the phone a flat rectangle grown likewise.
 * Where two such shapes touch is found by walking between them: the nearest point of one to the other, and back.
 */
import { Quaternion, Vector3 } from "three"

/** Half of the phone's rectangle, and how far it is grown. */
export type Slab = { w: number; h: number; skin: number }

const BOUNCE = 0.5
const GRIP = 0.2
/** What is left of the speed and of the spin after a second is e to the minus these. */
const DRAG = 1.1
const SPIN_DRAG = 0.7
/** Steps of the walk between two shapes: enough for the eye. */
const WALK = 6
/** Nearer than this, two shapes have no direction between them. */
const TOUCHING = 1e-4

const AXIS = new Vector3(0, 1, 0)
// Used over and over in every step, so no new objects are made there.
const [arm, axis, normal, where, impulse] = Array.from({ length: 5 }, () => new Vector3())
const [onA, onB, armA, armB, speedA, speedB] = Array.from({ length: 6 }, () => new Vector3())
const turn = new Quaternion()

export class Body {
  readonly radius: number
  readonly at = new Vector3()
  readonly speed = new Vector3()
  readonly turned = new Quaternion()
  /** Radians a second, round each axis of the world. */
  readonly spin = new Vector3()
  /** Where its face looks. */
  readonly face = new Vector3(0, 1, 0)
  /** Out of the world: nothing touches it and it is moved by hand. */
  ghost = false
  /** Passes over the phone: the coin in the hand. */
  overPhone = false
  /** The disc, and what it is grown by. */
  readonly flat: number
  readonly skin: number
  readonly inertia: number

  /** `half`: half of the thickness of a coin with a radius of 1. */
  constructor(radius: number, half: number) {
    this.radius = radius
    this.skin = radius * half
    this.flat = radius - this.skin
    this.inertia = 0.3 * radius ** 2
  }

  /** The mass is 1 for all, so a small coin is not thrown about by a large one. */
  push(by: Vector3, point?: Vector3) {
    this.speed.add(by)
    if (point) this.spin.addScaledVector(arm.copy(point).sub(this.at).cross(by), 1 / this.inertia)
  }
  speedAt(point: Vector3, out: Vector3) {
    return out.copy(this.spin).cross(arm.copy(point).sub(this.at)).add(this.speed)
  }
  /** The point of the disc nearest to `p`. */
  nearest(p: Vector3, out: Vector3) {
    out.copy(p).sub(this.at)
    out.addScaledVector(this.face, -out.dot(this.face))
    const far = out.length()
    if (far > this.flat) out.multiplyScalar(this.flat / far)
    return out.add(this.at)
  }
}

/**
 * Two surfaces meet at `onA` and `onB`, `deep` into each other, `normal` from a to b: they part, and what is left of the
 * speed turns them. Without b, a meets the phone, which does not move.
 */
function meet(a: Body, b: Body | null, deep: number) {
  const share = b ? 0.25 : 0.5
  a.at.addScaledVector(normal, -deep * share)
  b?.at.addScaledVector(normal, deep * share)
  where.copy(onA).add(onB).multiplyScalar(0.5)
  a.speedAt(where, speedA)
  if (b) b.speedAt(where, speedB)
  else speedB.set(0, 0, 0)
  const between = speedB.sub(speedA)
  const along = between.dot(normal)
  if (along >= 0) return
  let give = 1 + armA.copy(where).sub(a.at).cross(normal).lengthSq() / a.inertia
  if (b) give += 1 + armB.copy(where).sub(b.at).cross(normal).lengthSq() / b.inertia
  const strength = (-(1 + BOUNCE) * along) / give
  // The push along the normal, and a little of the slide, so a glancing blow also spins.
  impulse.copy(normal).multiplyScalar(strength)
  const slide = between.addScaledVector(normal, -along)
  const fast = slide.length()
  if (fast > TOUCHING) impulse.addScaledVector(slide, -Math.min(GRIP * strength, fast / give) / fast)
  b?.push(impulse, where)
  a.push(impulse.negate(), where)
}

function fly(body: Body, dt: number) {
  body.speed.multiplyScalar(Math.exp(-DRAG * dt))
  body.spin.multiplyScalar(Math.exp(-SPIN_DRAG * dt))
  body.at.addScaledVector(body.speed, dt)
  const rate = body.spin.length()
  if (rate > 1e-5) body.turned.premultiply(turn.setFromAxisAngle(axis.copy(body.spin).divideScalar(rate), rate * dt)).normalize()
  body.face.copy(AXIS).applyQuaternion(body.turned)
}

function coinToCoin(a: Body, b: Body) {
  if (a.at.distanceToSquared(b.at) > (a.radius + b.radius) ** 2) return
  onB.copy(b.at)
  for (let i = 0; i < WALK; i++) {
    a.nearest(onB, onA)
    b.nearest(onA, onB)
  }
  normal.copy(onB).sub(onA)
  let gap = normal.length()
  if (gap < TOUCHING) {
    // Through each other: parted by their centres.
    normal.copy(b.at).sub(a.at)
    gap = 0
  }
  const deep = a.skin + b.skin - gap
  if (deep <= 0) return
  normal.normalize()
  meet(a, b, deep)
}

function coinToPhone(a: Body, phone: Slab) {
  if (a.overPhone || Math.abs(a.at.z) > a.radius + phone.skin) return
  onB.copy(a.at)
  for (let i = 0; i < WALK; i++) {
    a.nearest(onB, onA)
    onB.set(Math.max(-phone.w, Math.min(phone.w, onA.x)), Math.max(-phone.h, Math.min(phone.h, onA.y)), 0)
  }
  normal.copy(onB).sub(onA)
  let gap = normal.length()
  if (gap < TOUCHING) {
    // Through the glass: back to the side its middle is on.
    normal.set(0, 0, a.at.z < 0 ? 1 : -1)
    gap = 0
  }
  const deep = a.skin + phone.skin - gap
  if (deep <= 0) return
  normal.normalize()
  meet(a, null, deep)
}

export function step(bodies: Body[], phone: Slab, dt: number) {
  const present = bodies.filter((b) => !b.ghost)
  for (const body of present) fly(body, dt)
  present.forEach((a, i) => {
    for (const b of present.slice(i + 1)) coinToCoin(a, b)
    coinToPhone(a, phone)
  })
}
