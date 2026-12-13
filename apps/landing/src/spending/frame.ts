/*
 * How the stacks stand in their block, whatever its size: as large as they can be without standing behind the words or
 * going out of the picture, with room under them for their labels.
 */
import * as THREE from "three"
import { HALF } from "../coins/coin"

/** From one stack to the next: nearer they touch, further they fall apart. */
const GAP = { least: 2.2, most: 3.2 }
/** Half of a coin with the light round it. */
const REACH = 1.15
/** Where a label begins: before the front edge of its stack. */
const FRONT = 1.15
/** CSS pixels kept free at the edges of the picture and round the words. */
const MARGIN = 12

export type Foot = { x: number; left: number; top: number }

export function createFrame(heights: number[]) {
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 120)
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const middle = (heights.length - 1) / 2
  const tallest = Math.max(...heights)
  let width = 1
  let height = 1
  let gap = GAP.least

  const xOf = (i: number) => (i - middle) * gap
  const point = new THREE.Vector3()
  const onPage = (x: number, y: number, z: number) => {
    point.set(x, y, z).project(camera)
    return { left: ((point.x + 1) / 2) * width, top: ((1 - point.y) / 2) * height }
  }

  const standAt = (far: number) => {
    const across = far * 2 * tan * camera.aspect
    gap = THREE.MathUtils.clamp((across * 0.86) / heights.length, GAP.least, GAP.most)
    camera.position.set(0, far * 0.36 + 1.2, far * 0.95)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    // Moved as a picture, so the floor lies where the labels still fit under it.
    camera.clearViewOffset()
    camera.updateProjectionMatrix()
    const forLabels = THREE.MathUtils.clamp(height * 0.15, 84, 150)
    camera.setViewOffset(width, height, 0, onPage(0, -HALF, FRONT).top - (height - forLabels), width, height)
    camera.updateProjectionMatrix()
  }

  /** Is any stack behind the words, or out at the top or the side? */
  const spoiled = (words: { right: number; bottom: number }) =>
    heights.some((h, i) => {
      const back = onPage(xOf(i) - 1.05, h, -0.6)
      if (back.top < MARGIN || onPage(xOf(i) + REACH, h, 0).left > width - MARGIN) return true
      return back.left < words.right && back.top < words.bottom
    })

  return {
    camera,
    /** Where each stack stands now: in the scene, and on the page for its label. */
    fit(w: number, h: number, words: HTMLElement): Foot[] {
      width = w
      height = h
      camera.aspect = w / h
      const widest = Math.max(...[...words.children].map((line) => (line as HTMLElement).offsetWidth))
      const taken = { right: words.offsetLeft + widest + MARGIN, bottom: words.offsetTop + words.offsetHeight + MARGIN }
      // On a wide block the stacks may stand apart; an upright one needs them close to be seen at all.
      const row = heights.length * (camera.aspect > 1.1 ? 3 : GAP.least) + 0.4
      let far = Math.max(row / camera.aspect, tallest + 5.4) / 2 / tan
      standAt(far)
      for (let i = 0; i < 30 && spoiled(taken); i++) standAt((far *= 1.05))
      return heights.map((_, i) => ({ x: xOf(i), ...onPage(xOf(i), -HALF, FRONT) }))
    },
    /** The stack under a point of the picture, -1 for none: where the hand crosses the plane they stand in. */
    stackAt(left: number, top: number) {
      const ray = new THREE.Raycaster()
      ray.setFromCamera(new THREE.Vector2((left / width) * 2 - 1, 1 - (top / height) * 2), camera)
      const { origin, direction } = ray.ray
      const { x, y } = ray.ray.at(-origin.z / direction.z, new THREE.Vector3())
      const i = Math.round(x / gap + middle)
      // Up to a little over the stack when it is loosened.
      const near = i >= 0 && i < heights.length && Math.abs(x - xOf(i)) < 1.25 && y > -2 && y < heights[i] * 1.6 + 1
      return near ? i : -1
    },
  }
}
