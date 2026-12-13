/*
 * The app's thin neon lines, grown to the size of the page: behind the coins and the phone, with the lime current
 * going along them as it does on the phone's screens. A coin that lands sends its own colour through all of them once.
 * Drawn in the scene and not in the DOM: an SVG of the page's size, repainted every frame, took two frames out of three.
 * One drawing for a wide page, one for a tall one; each is a ribbon wide enough for the glow, the line is in the shader.
 */
import * as THREE from "three"
import { walk, type Point } from "./path"

const WIDE = {
  box: [1440, 900],
  paths: [
    "M-60 300C150 120 420 40 590 190C760 340 520 640 700 780C880 920 1290 800 1330 520C1370 240 1010 250 1090 60C1120 -10 1190 -30 1230 -60",
    "M-60 690C120 560 260 820 470 800C680 780 690 470 880 400C1070 330 1180 620 1330 660C1420 684 1470 620 1510 540",
    "M380 960C470 800 640 900 800 860C1010 808 930 560 1120 470C1290 390 1400 470 1510 380",
  ],
}
const TALL = {
  box: [390, 1300],
  paths: [
    "M-30 250C90 160 330 210 300 360C270 510 -40 440 30 640C90 810 420 700 400 900C385 1050 60 960 40 1120C25 1240 250 1260 420 1200",
    "M420 60C300 130 330 300 380 430C430 560 180 560 200 740C220 930 -20 900 -30 1060",
    "M-30 1180C80 1100 120 1260 230 1230C340 1200 330 1080 420 1060",
  ],
}
/** The page from which the wide drawing is used, and the length of a ribbon's step, in pixels. */
const WIDE_FROM = 960
const STEP = 8
/** Half of a ribbon, in pixels: the glow dies out before its edge. */
const REACH = 13

/** Seconds: to draw the lines, until the current starts, and for the current of each line to come round. */
const DRAWS = 2.2
const STARTS = 1.2
const ROUND = [11, 9, 7.5]

const vertexShader = /* glsl */ `
  attribute vec2 side;
  attribute float along;
  attribute float across;
  uniform float time;
  uniform float seed;
  uniform float tall;
  varying float u;
  varying float v;
  varying float left;
  void main() {
    u = along;
    v = across;
    // Each line breathes sideways on its own rhythm.
    float sway = 9.0 * sin(time * 0.35 + seed + along * 7.0) + 5.0 * sin(time * 0.22 + seed * 2.0 - along * 13.0);
    vec2 p = position.xy + side * (sway + across);
    // Gone by the time the next block begins.
    left = 1.0 - smoothstep(tall - 170.0, tall + 60.0, p.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }`
const fragmentShader = /* glsl */ `
  uniform vec3 brand;
  uniform vec3 tone;
  uniform float drawn;
  uniform float head;
  uniform float pulse;
  varying float u;
  varying float v;
  varying float left;
  // A comet: full at its head, gone at the end of its tail.
  float comet(float at, float size) {
    float d = (at - u) / size;
    return step(0.0, d) * pow(max(0.0, 1.0 - d), 1.5) * smoothstep(0.0, 0.04, d);
  }
  void main() {
    float d = abs(v);
    float w = fwidth(v);
    float thin = 1.0 - smoothstep(0.5 - w * 0.5, 0.5 + w, d);
    float thick = 1.0 - smoothstep(1.0 - w * 0.5, 1.0 + w, d);
    float soft = pow(max(0.0, 1.0 - d / ${REACH.toFixed(1)}), 2.2);
    float a = comet(head, 0.09), b = comet(pulse, 0.3);
    vec3 light = brand * a * (thick + soft * 0.35) + tone * b * (thick * 1.1 + soft * 0.6);
    float line = thin * 0.3 * step(u, drawn);
    gl_FragColor = vec4(light + vec3(line), clamp(max(line, max(a, b) * max(thick, soft * 0.3)), 0.0, 1.0)) * left;
  }`

/** The colours as the DOM has them: this shader writes to the screen as it is. */
const onScreen = (colour: THREE.Color) => colour.clone().convertLinearToSRGB()

const paint = (brand: THREE.Color, i: number, drawn: number) =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      time: { value: 0 },
      tall: { value: 1 },
      seed: { value: i * 2.1 },
      drawn: { value: drawn },
      head: { value: -1 },
      pulse: { value: -1 },
      brand: { value: onScreen(brand) },
      tone: { value: onScreen(brand) },
    },
  })

/** A strip along the points: the shader is told where it is along the line (0 to 1) and across it (in pixels). */
function ribbon(points: Point[]) {
  const last = points.length - 1
  const position: number[] = []
  const side: number[] = []
  const along: number[] = []
  const across: number[] = []
  const index: number[] = []
  points.forEach((point, k) => {
    const [before, after] = [points[Math.max(0, k - 1)], points[Math.min(last, k + 1)]]
    const [dx, dy] = [after.x - before.x, after.y - before.y]
    const length = Math.hypot(dx, dy) || 1
    for (const edge of [-REACH, REACH]) {
      position.push(point.x, point.y, 0)
      side.push(-dy / length, dx / length)
      along.push(k / last)
      across.push(edge)
    }
    if (k < last) index.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2)
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("side", new THREE.Float32BufferAttribute(side, 2))
  geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 1))
  geometry.setAttribute("across", new THREE.Float32BufferAttribute(across, 1))
  geometry.setIndex(index)
  return geometry
}

/** `still`: drawn at once, with no current. */
export function createLines(brand: THREE.Color, still: boolean) {
  const group = new THREE.Group()
  const lines = ROUND.map((_, i) => {
    const line = new THREE.Mesh(new THREE.BufferGeometry(), paint(brand, i, Number(still)))
    line.frustumCulled = false
    return line
  })
  group.add(...lines)
  let fitted = ""
  let began = -1
  let pulsed = -100

  return {
    group,
    /** Lays them over a page of this size, in its pixels, the origin at its top left, y down. */
    fit(width: number, height: number) {
      if (fitted === `${width} ${height}`) return
      fitted = `${width} ${height}`
      const { box, paths } = width < WIDE_FROM ? TALL : WIDE
      const scale = Math.max(width / box[0], height / box[1])
      const [left, top] = [(width - box[0] * scale) / 2, (height - box[1] * scale) / 2]
      lines.forEach((line, i) => {
        const points = walk(paths[i], (length) => Math.ceil((length * scale) / STEP))
        line.geometry.dispose()
        line.geometry = ribbon(points.map(({ x, y }) => ({ x: x * scale + left, y: y * scale + top })))
        line.material.uniforms.tall.value = height
      })
    },
    /** A coin has landed. */
    pulse(tone: THREE.Color, now: number) {
      pulsed = now
      for (const line of lines) line.material.uniforms.tone.value = onScreen(tone)
    },
    move(now: number) {
      if (still) return
      if (began < 0) began = now
      const time = now - began
      lines.forEach(({ material: { uniforms } }, i) => {
        uniforms.time.value = now
        uniforms.drawn.value = 1 - (1 - Math.min(1, time / DRAWS)) ** 3
        // Comes round with a pause: the head runs past the end by the pause and its tail.
        uniforms.head.value = time < STARTS ? -1 : (((time - STARTS) / ROUND[i] + i * 0.31) % 1) * 1.35
        uniforms.pulse.value = ((now - pulsed) / 1.5) * 1.3
      })
    },
  }
}
