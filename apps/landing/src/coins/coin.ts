/*
 * One coin: a thick disc turned on a lathe, with a neon tube let into its edge (the O of the wordmark, seen from the
 * side it lights the coin's whole outline) and the currency's sign raised on both faces.
 * The coin's axis is Y, as three.js turns a lathe; the sign's top points to -Z.
 */
import * as THREE from "three"
import { SVGLoader } from "three/addons/loaders/SVGLoader.js"
import { GLYPHS, type Sign } from "./glyphs"
import { glow } from "./glow"

/** Half of the thickness, for a radius of 1. */
export const HALF = 0.17

/** Half of the section, from the middle of the face out and down to the groove. Corners are held by pairs of points. */
const FACE: [number, number][] = [
  [0, HALF - 0.055], [0.4, HALF - 0.055], [0.745, HALF - 0.055], [0.76, HALF - 0.054], [0.772, HALF - 0.046],
  [0.79, HALF - 0.008], [0.802, HALF - 0.001], [0.82, HALF], [0.885, HALF], [0.9, HALF - 0.001],
  [0.936, HALF - 0.008], [0.966, HALF - 0.026], [0.988, HALF - 0.054], [0.998, HALF - 0.085], [1, HALF - 0.1],
  [1, 0.062], [0.998, 0.052], [0.99, 0.047], [0.952, 0.046], [0.944, 0.044], [0.94, 0.036],
]

function bodyGeometry() {
  const below = FACE.toReversed().map(([r, y]): [number, number] => [r, -y])
  const section = [...FACE, ...below].reverse().map(([r, y]) => new THREE.Vector2(r, y))
  return new THREE.LatheGeometry(section, 128)
}

/** The largest height and width of a sign, and how far it stands out of the face. */
const SIGN = { height: 0.98, width: 0.92, depth: 0.066 }

function signGeometry(sign: Sign) {
  const { box: [left, bottom, right, top], path } = GLYPHS[sign]
  // The loader reads SVG, y down: the outline is turned over on the way in, or its holes are read as fills.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path transform="scale(1 -1)" d="${path}"/></svg>`
  const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p))
  const size = Math.min(SIGN.height / (top - bottom), SIGN.width / (right - left))
  // In the font's units, as the outline is.
  const bevel = 20
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: 40, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel * 0.4, bevelSegments: 4, curveSegments: 14,
  })
  geometry.translate(-(left + right) / 2, (bottom + top) / 2, 0)
  geometry.scale(size, -size, 1)
  // Mirrored by the scale: the triangles are turned back, or the faces look inward.
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i += 3) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
    at.setXYZ(i, at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1))
    at.setXYZ(i + 1, x, y, z)
  }
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  geometry.translate(0, 0, -min.z)
  geometry.scale(1, 1, SIGN.depth / (max.z - min.z))
  geometry.computeVertexNormals()
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, HALF - 0.058, 0)
  return geometry
}

const torus = (radius: number, tube: number, round: number, along: number) =>
  new THREE.TorusGeometry(radius, tube, round, along).rotateX(Math.PI / 2)

/** The same for every coin; made with the first one. */
type Parts = Record<"body" | "tube" | "ring" | "halo" | "spill", THREE.BufferGeometry>
let shared: Parts | null = null
const parts = (): Parts => (shared ??= {
  body: bodyGeometry(),
  tube: torus(0.965, 0.038, 12, 128),
  ring: torus(0.772, 0.02, 10, 128),
  halo: torus(1, 0.25, 20, 96),
  spill: torus(0.772, 0.11, 14, 96),
})

const INK = "#303034"
const DARK_SIGN = "#161617"

const materials = (tone: THREE.Color, neon: boolean) =>
  neon
    ? {
        body: new THREE.MeshStandardMaterial({ color: INK, metalness: 0.45, roughness: 0.46 }),
        sign: new THREE.MeshStandardMaterial({ color: tone, metalness: 0.1, roughness: 0.4, emissive: tone, emissiveIntensity: 0.35 }),
      }
    : {
        body: new THREE.MeshStandardMaterial({ color: tone, metalness: 0.08, roughness: 0.44 }),
        sign: new THREE.MeshStandardMaterial({ color: DARK_SIGN, metalness: 0.5, roughness: 0.4 }),
      }

/**
 * `sign` null: a coin whose faces are not seen (inside a stack). `neon`: dark, with its sign and rings lit; otherwise it
 * is of its tone. `lit`: a neon coin also lights what is near it. The disc is the group's first child: the hand takes it.
 */
export function createCoin(sign: Sign | null, tone: THREE.Color, neon: boolean, lit = true) {
  const { body, tube, ring, halo, spill } = parts()
  const material = materials(tone, neon)
  const group = new THREE.Group()
  const disc = new THREE.Mesh(body, material.body)
  disc.castShadow = disc.receiveShadow = true
  group.add(disc)

  const hot = tone.clone().lerp(new THREE.Color("white"), neon ? 0.25 : 0.55)
  const light = new THREE.MeshBasicMaterial({ color: hot, toneMapped: false })
  group.add(new THREE.Mesh(tube, light))
  if (!sign) return group

  const raised = signGeometry(sign)
  for (const turned of [0, Math.PI]) {
    const mark = new THREE.Mesh(raised, material.sign)
    mark.rotation.z = turned
    mark.castShadow = mark.receiveShadow = true
    group.add(mark)
  }
  const around = new THREE.Mesh(halo, glow(tone, neon ? 0.3 : 0.07))
  around.renderOrder = 3
  group.add(around)
  if (!neon) return group

  // The ring of the wordmark's O on each face, in the step between the rim and the field.
  for (const side of [1, -1]) {
    const line = new THREE.Mesh(ring, light)
    const falls = new THREE.Mesh(spill, glow(tone, 0.4))
    line.position.y = falls.position.y = side * (HALF - 0.04)
    falls.renderOrder = 3
    group.add(line, falls)
  }
  if (lit) group.add(new THREE.PointLight(tone, 5, 4.5, 1.6))
  return group
}

/** Gives back what is the coin's own; the shared parts stay for the others. */
export function disposeCoin(group: THREE.Group) {
  const kept = new Set<THREE.BufferGeometry>(Object.values(parts()))
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return
    if (!kept.has(part.geometry)) part.geometry.dispose()
    part.material.dispose()
  })
}
