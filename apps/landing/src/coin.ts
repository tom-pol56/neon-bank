/*
 * One coin: a thick disc turned on a lathe, with a neon tube let into its edge (the O of the wordmark, seen from the
 * side it lights the coin's whole outline) and the currency's sign raised on both faces.
 * The coin's axis is Y, as the physics engine's cylinders have it; the sign's top points to -Z.
 */
import * as THREE from "three"
import { SVGLoader } from "three/addons/loaders/SVGLoader.js"
import { GLYPHS, type Sign } from "./glyphs"

/** Half of the thickness, for a radius of 1. */
export const HALF = 0.17

/** Half of the section, from the middle of the face out and down to the groove. Corners are held by pairs of points. */
const FACE: [number, number][] = [
  [0, HALF - 0.055], [0.4, HALF - 0.055], [0.745, HALF - 0.055], [0.76, HALF - 0.054], [0.772, HALF - 0.046],
  [0.79, HALF - 0.008], [0.802, HALF - 0.001], [0.82, HALF], [0.885, HALF], [0.9, HALF - 0.001],
  [0.936, HALF - 0.008], [0.966, HALF - 0.026], [0.988, HALF - 0.054], [0.998, HALF - 0.085], [1, HALF - 0.1],
  [1, 0.062], [0.998, 0.052], [0.99, 0.047], [0.952, 0.046], [0.944, 0.044], [0.94, 0.036],
]

const bodyGeometry = () =>
  new THREE.LatheGeometry([...FACE, ...FACE.toReversed().map(([r, y]): [number, number] => [r, -y])].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 128)

function signGeometry(sign: Sign) {
  const { box: [left, bottom, right, top], path } = GLYPHS[sign]
  // The loader reads SVG, y down: the outline is turned over on the way in, or its holes are read as fills.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path transform="scale(1 -1)" d="${path}"/></svg>`
  const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p))
  const size = Math.min(0.98 / (top - bottom), 0.92 / (right - left))
  const bevel = 20
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 40, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel * 0.4, bevelSegments: 4, curveSegments: 14 })
  g.translate(-(left + right) / 2, (bottom + top) / 2, 0)
  g.scale(size, -size, 1)
  // Mirrored by the scale: the triangles are turned back, or the faces look inward.
  const at = g.attributes.position
  for (let i = 0; i < at.count; i += 3) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
    at.setXYZ(i, at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1))
    at.setXYZ(i + 1, x, y, z)
  }
  g.computeBoundingBox()
  const { min, max } = g.boundingBox!
  g.translate(0, 0, -min.z)
  g.scale(1, 1, 0.066 / (max.z - min.z))
  g.computeVertexNormals()
  g.rotateX(-Math.PI / 2)
  g.translate(0, HALF - 0.058, 0)
  return g
}

/** Light round the tube: a torus, full where one looks through its middle and gone at its outline, added to what is behind. */
export const glow = (colour: THREE.Color, power: number) =>
  new THREE.ShaderMaterial({
    uniforms: { colour: { value: colour }, power: { value: power } },
    vertexShader: /* glsl */ `
      varying vec3 n; varying vec3 v;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 colour; uniform float power; varying vec3 n; varying vec3 v;
      void main() { float a = max(0.0, dot(normalize(n), normalize(v))); gl_FragColor = vec4(colour * pow(a, 3.2) * power, 0.0); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  })

const shared: Partial<Record<"body" | "tube" | "ring" | "halo" | "spill", THREE.BufferGeometry>> = {}

/** `sign` null: a coin whose faces are not seen (inside a stack). `lit`: a neon coin also lights what is near it. */
export function createCoin(sign: Sign | null, tone: THREE.Color, neon: boolean, lit = true) {
  shared.body ??= bodyGeometry()
  shared.tube ??= new THREE.TorusGeometry(0.965, 0.038, 12, 128).rotateX(Math.PI / 2)
  shared.ring ??= new THREE.TorusGeometry(0.772, 0.02, 10, 128).rotateX(Math.PI / 2)
  shared.halo ??= new THREE.TorusGeometry(1.0, 0.25, 20, 96).rotateX(Math.PI / 2)
  shared.spill ??= new THREE.TorusGeometry(0.772, 0.11, 14, 96).rotateX(Math.PI / 2)
  const group = new THREE.Group()
  const ink = new THREE.Color("#303034")
  const body = new THREE.MeshStandardMaterial({ color: neon ? ink : tone, metalness: neon ? 0.45 : 0.08, roughness: neon ? 0.46 : 0.44 })
  const mark = neon
    ? new THREE.MeshStandardMaterial({ color: tone, metalness: 0.1, roughness: 0.4, emissive: tone, emissiveIntensity: 0.35 })
    : new THREE.MeshStandardMaterial({ color: "#161617", metalness: 0.5, roughness: 0.4 })
  const disc = new THREE.Mesh(shared.body, body)
  disc.castShadow = disc.receiveShadow = true
  group.add(disc)
  const geometry = sign && signGeometry(sign)
  if (geometry) for (const back of [false, true]) {
    const m = new THREE.Mesh(geometry, mark)
    if (back) m.rotation.z = Math.PI
    m.castShadow = m.receiveShadow = true
    group.add(m)
  }
  const hot = tone.clone().lerp(new THREE.Color("white"), neon ? 0.25 : 0.55)
  const tube = new THREE.Mesh(shared.tube, new THREE.MeshBasicMaterial({ color: hot, toneMapped: false }))
  group.add(tube)
  if (!sign) return group
  const halo = new THREE.Mesh(shared.halo, glow(tone, neon ? 0.3 : 0.07))
  halo.renderOrder = 3
  group.add(halo)
  if (neon) {
    // The ring of the wordmark's O on each face, in the step between the rim and the field.
    for (const side of [1, -1]) {
      const ring = new THREE.Mesh(shared.ring, tube.material)
      const spill = new THREE.Mesh(shared.spill, glow(tone, 0.4))
      ring.position.y = spill.position.y = side * (HALF - 0.04)
      spill.renderOrder = 3
      group.add(ring, spill)
    }
    if (lit) group.add(new THREE.PointLight(tone, 5, 4.5, 1.6))
  }
  return group
}
