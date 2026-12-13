/*
 * What the page's scenes have in common: the colours from the tokens, the renderer, the two lights and the clock. Each
 * scene has its own canvas, is made when it comes near and drawn only while it is in sight.
 */
import * as THREE from "three"
import type { Tone } from "./currencies"
import { room } from "./room"

/** A colour role of the tokens as the browser resolves it, so the coins follow the palette. */
const pixel = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!
export function role(name: Tone) {
  pixel.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(`--nb-color-${name}`).trim()
  pixel.fillRect(0, 0, 1, 1)
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace)
}

/** A clear canvas with the key light (it casts the shadows) and the light from the eye's side; null without WebGL. */
export function stage(canvas: HTMLCanvasElement) {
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
  const key = new THREE.DirectionalLight("white", 1.5)
  key.position.set(-3.5, 6, 8)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 4
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 })
  // A face turned away from the key keeps its colour.
  const fill = new THREE.DirectionalLight("white", 1.1)
  fill.position.set(5, 1, 9)
  scene.add(key, fill)
  /** Asked for at once; the scene sets it when it is ready for it. */
  const environment = room()
  return { renderer, scene, key, environment }
}

/** The longest step in seconds: after a pause the scene goes on from where it stood. */
const LONGEST = 0.12
/** How often the frames are counted, and how many a second are too few. */
const COUNTED = 1.5
const TOO_FEW = 42

/**
 * Calls `draw` every frame while the element is in sight, with the seconds since the last one. A slow computer draws
 * fewer pixels, step by step; `resharpened` is told, for a scene that does not draw every frame anyway.
 */
export function run(element: Element, renderer: THREE.WebGLRenderer, draw: (dt: number, clock: number) => void, resharpened?: () => void) {
  let frame = 0
  let last = 0
  let clock = 0
  let counted = { time: 0, frames: 0 }
  let sharp = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(sharp)

  const count = (seconds: number) => {
    counted.time += seconds
    counted.frames++
    if (counted.time < COUNTED) return
    const slow = counted.frames / counted.time < TOO_FEW
    counted = { time: 0, frames: 0 }
    // The first seconds are busy with loading and say nothing of the computer.
    if (!slow || clock < 3 || sharp <= 1) return
    sharp = Math.max(1, sharp * 0.78)
    renderer.setPixelRatio(sharp)
    resharpened?.()
  }
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const seconds = (now - last) / 1000
    last = now
    if (seconds <= 0) return
    const dt = Math.min(LONGEST, seconds)
    clock += dt
    count(seconds)
    draw(dt, clock)
  }
  const stop = () => cancelAnimationFrame(frame)
  const start = () => {
    stop()
    last = performance.now()
    counted = { time: 0, frames: 0 }
    frame = requestAnimationFrame(tick)
  }
  const sight = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
  return {
    watch: () => sight.observe(element),
    end() {
      stop()
      sight.disconnect()
    },
  }
}
