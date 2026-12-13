/*
 * The app's thin neon lines, grown to the size of the page: behind the coins and the phone, with the lime current
 * going along them as it does on the phone's screens. A coin that lands sends its own colour through all of them once.
 * Drawn in the scene and not in the DOM: an SVG of the page's size, repainted every frame, took two frames out of three.
 * One drawing for a wide page, one for a tall one; each is a ribbon wide enough for the glow, the line is in the shader.
 */
import * as THREE from "three"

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
/**
 * Points at equal steps along a path of M and C only. The browser's own getPointAtLength took more than a second for
 * these three lines: it measures the path again for every point.
 */
function walk(d: string, count: (length: number) => number) {
  const v = d.match(/-?[\d.]+/g)!.map(Number)
  const dense: [number, number, number][] = [[v[0], v[1], 0]]
  for (let i = 0; i + 7 < v.length; i += 6) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = v.slice(i, i + 8)
    for (let k = 1; k <= 90; k++) {
      const t = k / 90, s = 1 - t
      const [a, b, c, e] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
      const [x, y] = [a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3]
      const [px, py, pl] = dense[dense.length - 1]
      dense.push([x, y, pl + Math.hypot(x - px, y - py)])
    }
  }
  const length = dense[dense.length - 1][2]
  const n = count(length)
  let j = 1
  return Array.from({ length: n + 1 }, (_, k) => {
    const at = (k / n) * length
    while (j < dense.length - 1 && dense[j][2] < at) j++
    const [a, b] = [dense[j - 1], dense[j]]
    const t = (at - a[2]) / (b[2] - a[2] || 1)
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t }
  })
}

/** Half of a ribbon, in pixels: the glow dies out before its edge. */
const REACH = 13

const vertexShader = /* glsl */ `
  attribute vec2 side; attribute float along; attribute float across;
  uniform float time; uniform float seed; uniform float tall;
  varying float u; varying float v; varying float left;
  void main() {
    u = along; v = across;
    // Each line breathes sideways on its own rhythm.
    float sway = 9.0 * sin(time * 0.35 + seed + along * 7.0) + 5.0 * sin(time * 0.22 + seed * 2.0 - along * 13.0);
    vec2 p = position.xy + side * (sway + across);
    // Gone by the time the next block begins.
    left = 1.0 - smoothstep(tall - 170.0, tall + 60.0, p.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }`
const fragmentShader = /* glsl */ `
  uniform vec3 brand; uniform vec3 tone; uniform float drawn; uniform float head; uniform float pulse;
  varying float u; varying float v; varying float left;
  // A comet: full at its head, gone at the end of its tail.
  float comet(float at, float size) { float d = (at - u) / size; return step(0.0, d) * pow(max(0.0, 1.0 - d), 1.5) * smoothstep(0.0, 0.04, d); }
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

export function createLines(brand: THREE.Color, calm: boolean) {
  const group = new THREE.Group()
  // The colours as the DOM has them: this shader writes to the screen as it is.
  const screen = (c: THREE.Color) => c.clone().convertLinearToSRGB()
  let materials: THREE.ShaderMaterial[] = []
  let began = -1
  let pulsed = -100

  /** Draws them anew for a page of this size, in its pixels, the origin at its top left, y down. */
  let fitted = ""
  const fit = (w: number, h: number) => {
    if (fitted === `${w} ${h}`) return
    fitted = `${w} ${h}`
    const { box, paths } = w < 960 ? TALL : WIDE
    const scale = Math.max(w / box[0], h / box[1])
    const [dx, dy] = [(w - box[0] * scale) / 2, (h - box[1] * scale) / 2]
    group.children.forEach((m) => (m as THREE.Mesh).geometry.dispose())
    group.clear()
    materials = paths.map((d, i) => {
      const points = walk(d, (length) => Math.ceil((length * scale) / 8))
      const n = points.length - 1
      const [position, side, along, across, index]: number[][] = [[], [], [], [], []]
      points.forEach((p, k) => {
        const [a, b] = [points[Math.max(0, k - 1)], points[Math.min(n, k + 1)]]
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
        for (const s of [-REACH, REACH]) {
          position.push(p.x * scale + dx, p.y * scale + dy, 0)
          side.push(-(b.y - a.y) / l, (b.x - a.x) / l)
          along.push(k / n)
          across.push(s)
        }
        if (k < n) index.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2)
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
      g.setAttribute("side", new THREE.Float32BufferAttribute(side, 2))
      g.setAttribute("along", new THREE.Float32BufferAttribute(along, 1))
      g.setAttribute("across", new THREE.Float32BufferAttribute(across, 1))
      g.setIndex(index)
      const material = new THREE.ShaderMaterial({
        vertexShader, fragmentShader, side: THREE.DoubleSide, transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: {
          time: { value: 0 }, tall: { value: h }, seed: { value: i * 2.1 }, drawn: { value: calm ? 1 : 0 }, head: { value: -1 }, pulse: { value: -1 },
          brand: { value: screen(brand) }, tone: { value: (materials[i]?.uniforms.tone.value as THREE.Color) ?? screen(brand) },
        },
      })
      const mesh = new THREE.Mesh(g, material)
      mesh.frustumCulled = false
      group.add(mesh)
      return material
    })
  }

  return {
    group,
    fit,
    /** A coin has landed. */
    pulse(tone: THREE.Color, now: number) {
      pulsed = now
      for (const m of materials) m.uniforms.tone.value = screen(tone)
    },
    move(now: number) {
      if (calm) return
      if (began < 0) began = now
      const t = now - began
      materials.forEach((m, i) => {
        const turn = [11, 9, 7.5][i]
        m.uniforms.time.value = now
        m.uniforms.drawn.value = 1 - (1 - Math.min(1, t / 2.2)) ** 3
        // Comes round with a pause: the head runs past the end by the pause and its tail.
        m.uniforms.head.value = t < 1.2 ? -1 : (((t - 1.2) / turn + i * 0.31) % 1) * 1.35
        m.uniforms.pulse.value = ((now - pulsed) / 1.5) * 1.3
      })
    },
  }
}
