/*
 * Points at equal steps along an SVG path. The browser's own getPointAtLength took more than a second for the three
 * lines of the first screen: it measures the path again for every point.
 */
export type Point = { x: number; y: number }

/** How closely each curve is measured before the even steps are laid over it. */
const CLOSE = 90

/** A point of a Bezier curve: its two ends, its two handles between them, `t` from 0 to 1. */
function onCurve([from, handle1, handle2, to]: Point[], t: number): Point {
  const s = 1 - t
  const [a, b, c, d] = [s ** 3, 3 * s * s * t, 3 * s * t * t, t ** 3]
  return {
    x: a * from.x + b * handle1.x + c * handle2.x + d * to.x,
    y: a * from.y + b * handle1.y + c * handle2.y + d * to.y,
  }
}

/** `path` of one M and any number of C, in absolute coordinates. `count` is asked how many steps its length takes. */
export function walk(path: string, count: (length: number) => number): Point[] {
  const numbers = path.match(/-?[\d.]+/g)!.map(Number)
  const given = Array.from({ length: numbers.length / 2 }, (_, i): Point => ({ x: numbers[2 * i], y: numbers[2 * i + 1] }))
  // First closely and unevenly, with the way gone so far; then evenly between these.
  const close = [{ ...given[0], gone: 0 }]
  for (let i = 0; i + 3 < given.length; i += 3) {
    const curve = given.slice(i, i + 4)
    for (let k = 1; k <= CLOSE; k++) {
      const last = close[close.length - 1]
      const point = onCurve(curve, k / CLOSE)
      close.push({ ...point, gone: last.gone + Math.hypot(point.x - last.x, point.y - last.y) })
    }
  }
  const length = close[close.length - 1].gone
  const steps = count(length)
  let next = 1
  return Array.from({ length: steps + 1 }, (_, k) => {
    const at = (k / steps) * length
    while (next < close.length - 1 && close[next].gone < at) next++
    const [before, after] = [close[next - 1], close[next]]
    const part = (at - before.gone) / (after.gone - before.gone || 1)
    return { x: before.x + (after.x - before.x) * part, y: before.y + (after.y - before.y) * part }
  })
}
