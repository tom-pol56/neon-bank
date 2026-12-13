/*
 * What the page's scenes have in common: the colours from the tokens, the room the metal reflects, the renderer and
 * the two lights. Each scene has its own canvas, is made when it comes near and drawn only while it is in sight.
 */
import * as THREE from "three"
import type { Tone } from "./currencies"
import light from "./light.bin?url"

/** Colour roles of the tokens as the browser resolves them, so the coins follow the palette. */
const pixel = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!
export function role(name: Tone) {
  pixel.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(`--nb-color-${name}`).trim()
  pixel.fillRect(0, 0, 1, 1)
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace)
}

/**
 * The room the metal reflects, blurred for every roughness beforehand (studio.ts): doing it in the visitor's browser
 * took a second and a half of the first visit.
 */
let asked: Promise<ArrayBuffer> | undefined
async function room() {
  const data = new Uint16Array(await (asked ??= fetch(light).then((r) => r.arrayBuffer())))
  let from = 0
  const faces = Array.from({ length: 6 }, () => ({
    width: 64,
    height: 64,
    mipmaps: [64, 32, 16, 8].map((size) => ({ width: size, height: size, data: data.subarray(from, (from += size * size * 4)) })),
  }))
  // The one kind of cube whose levels can be given from a file; its pixels are plain half floats.
  const map = new THREE.CompressedCubeTexture(faces as unknown as THREE.CompressedTextureMipmap[], THREE.RGBAFormat as unknown as THREE.CompressedPixelFormat, THREE.HalfFloatType)
  map.isPMREMTexture = true
  map.colorSpace = THREE.LinearSRGBColorSpace
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

/** A clear canvas with the room, the key light (it casts the shadows) and the light from the eye's side; null without WebGL. */
export function stage(canvas: HTMLCanvasElement) {
  const environment = room()
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" })
  } catch {
    return null
  }
  renderer.setClearColor(0, 0)
  // Asking each shader whether it compiled makes the browser wait for it; worth it only while they are written.
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  scene.environmentIntensity = 0.9
  const key = new THREE.DirectionalLight("#ffffff", 1.5)
  key.position.set(-3.5, 6, 8)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 4
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 })
  // A face turned away from the key keeps its colour.
  const fill = new THREE.DirectionalLight("#ffffff", 1.1)
  fill.position.set(5, 1, 9)
  scene.add(key, fill)
  return { renderer, scene, key, environment }
}

/** Calls `draw` every frame while the element is in sight, with the seconds since the last one; a slow computer draws fewer pixels. */
export function run(element: Element, renderer: THREE.WebGLRenderer, draw: (dt: number, clock: number) => void, resized: (sharp: number) => void) {
  let frame = 0, last = 0, clock = 0, time = 0, frames = 0
  let sharp = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(sharp)
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const real = (now - last) / 1000
    last = now
    const dt = Math.min(0.12, real)
    if (dt <= 0) return
    clock += dt
    time += real
    if (++frames && time > 1.5) {
      if (clock > 3 && frames / time < 42 && sharp > 1) { sharp = Math.max(1, sharp * 0.78); renderer.setPixelRatio(sharp); resized(sharp) }
      time = frames = 0
    }
    draw(dt, clock)
  }
  const start = () => { cancelAnimationFrame(frame); last = performance.now(); time = frames = 0; frame = requestAnimationFrame(tick) }
  const stop = () => cancelAnimationFrame(frame)
  const sight = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
  return { watch: () => sight.observe(element), end: () => { stop(); sight.disconnect() } }
}
