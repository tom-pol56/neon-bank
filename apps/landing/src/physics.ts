/*
 * What the coins need of physics, and no more: discs with round edges that push one another and the phone, turn when
 * they are hit off the centre, and lose speed by themselves. No gravity. A general engine did the same in 1.5 MB.
 *
 * A coin is a flat disc grown by half of its thickness in every direction, the phone a flat rectangle grown likewise.
 * Where two such shapes touch is found by walking between them: the nearest point of one to the other, and back.
 */
import { Quaternion, Vector3 } from "three"

const [d, n, pa, pb, ra, rb, va, vb, t, s] = Array.from({ length: 10 }, () => new Vector3())
const turn = new Quaternion()
const UP = new Vector3(0, 1, 0)

export class Body {
  readonly at = new Vector3()
  readonly speed = new Vector3()
  readonly turned = new Quaternion()
  /** Radians a second, round each axis of the world. */
  readonly spin = new Vector3()
  readonly face = new Vector3()
  /** Out of the world: nothing touches it and it is moved by hand. */
  ghost = false
  /** Passes over the phone: the coin in the hand. */
  overPhone = false
  readonly flat: number
  readonly skin: number
  readonly inertia: number

  constructor(readonly radius: number, half: number) {
    this.skin = radius * half
    this.flat = radius - this.skin
    this.inertia = 0.3 * radius ** 2
  }

  /** The mass is 1 for all, so a small coin is not thrown about by a large one. */
  push(by: Vector3, where?: Vector3) {
    this.speed.add(by)
    if (where) this.spin.addScaledVector(s.copy(where).sub(this.at).cross(by), 1 / this.inertia)
  }
  twist(by: Vector3) {
    this.spin.addScaledVector(by, 1 / this.inertia)
  }
  speedAt(where: Vector3, out: Vector3) {
    return out.copy(this.spin).cross(s.copy(where).sub(this.at)).add(this.speed)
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

const BOUNCE = 0.5
const GRIP = 0.2

/** Two surfaces meet at `pa` and `pb`, `deep` into each other, `n` from a to b: they part, and what is left of the speed turns them. */
function meet(a: Body, b: Body | null, deep: number) {
  const share = b ? 0.5 : 1
  a.at.addScaledVector(n, -deep * 0.5 * share)
  b?.at.addScaledVector(n, deep * 0.5 * share)
  const where = t.copy(pa).add(pb).multiplyScalar(0.5)
  a.speedAt(where, va)
  if (b) b.speedAt(where, vb)
  else vb.set(0, 0, 0)
  vb.sub(va)
  const along = vb.dot(n)
  if (along >= 0) return
  ra.copy(where).sub(a.at).cross(n)
  let give = 1 + ra.lengthSq() / a.inertia
  if (b) give += 1 + rb.copy(where).sub(b.at).cross(n).lengthSq() / b.inertia
  const j = (-(1 + BOUNCE) * along) / give
  // The push along the normal, and a little of the slide, so a glancing blow also spins.
  d.copy(n).multiplyScalar(j)
  vb.addScaledVector(n, -along)
  const slide = vb.length()
  if (slide > 1e-4) d.addScaledVector(vb, -Math.min(GRIP * j, slide / give) / slide)
  b?.push(d, where)
  a.push(d.negate(), where)
}

export function step(bodies: Body[], phone: { w: number; h: number; skin: number }, dt: number) {
  for (const b of bodies) {
    if (b.ghost) continue
    b.speed.multiplyScalar(Math.exp(-1.1 * dt))
    b.spin.multiplyScalar(Math.exp(-0.7 * dt))
    b.at.addScaledVector(b.speed, dt)
    const w = b.spin.length()
    if (w > 1e-5) b.turned.premultiply(turn.setFromAxisAngle(d.copy(b.spin).divideScalar(w), w * dt)).normalize()
    b.face.copy(UP).applyQuaternion(b.turned)
  }
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]
    if (a.ghost) continue
    for (let k = i + 1; k < bodies.length; k++) {
      const b = bodies[k]
      if (b.ghost || a.at.distanceToSquared(b.at) > (a.radius + b.radius) ** 2) continue
      pb.copy(b.at)
      for (let l = 0; l < 6; l++) { a.nearest(pb, pa); b.nearest(pa, pb) }
      n.copy(pb).sub(pa)
      let gap = n.length()
      // Through each other: parted by their centres.
      if (gap < 1e-4) { n.copy(b.at).sub(a.at); gap = 0 }
      const deep = a.skin + b.skin - gap
      if (deep > 0) { n.normalize(); meet(a, b, deep) }
    }
    if (a.overPhone || Math.abs(a.at.z) > a.radius + phone.skin) continue
    pb.set(0, 0, 0)
    for (let l = 0; l < 6; l++) {
      a.nearest(l ? pb : a.at, pa)
      pb.set(Math.max(-phone.w, Math.min(phone.w, pa.x)), Math.max(-phone.h, Math.min(phone.h, pa.y)), 0)
    }
    n.copy(pb).sub(pa)
    let gap = n.length()
    if (gap < 1e-4) { n.set(0, 0, a.at.z < 0 ? 1 : -1); gap = 0 }
    const deep = a.skin + phone.skin - gap
    if (deep > 0) { n.normalize(); meet(a, null, deep) }
  }
}
