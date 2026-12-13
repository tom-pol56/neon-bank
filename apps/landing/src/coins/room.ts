/*
 * The room the metal reflects, blurred for every roughness beforehand (studio.ts): doing it in the visitor's browser
 * took a second and a half of the first visit.
 */
import * as THREE from "three"
import light from "./light.bin?url"

/** The sizes of one face of the cube, from a mirror to the roughest. */
export const LEVELS = [64, 32, 16, 8]

let asked: Promise<ArrayBuffer> | undefined
async function load() {
  const answer = await fetch(light)
  if (!answer.ok) throw new Error(`The light of the coins did not come: ${answer.status}`)
  return answer.arrayBuffer()
}

export async function room() {
  const pixels = new Uint16Array(await (asked ??= load()))
  let from = 0
  const next = (size: number) => pixels.subarray(from, (from += size * size * 4))
  const faces = Array.from({ length: 6 }, () => ({
    width: LEVELS[0],
    height: LEVELS[0],
    mipmaps: LEVELS.map((size) => ({ width: size, height: size, data: next(size) })),
  }))
  // The one kind of cube whose levels can be given from a file. Its types know only packed pixels; these are plain half floats.
  const map = new THREE.CompressedCubeTexture(
    faces as unknown as THREE.CompressedTextureMipmap[],
    THREE.RGBAFormat as unknown as THREE.CompressedPixelFormat,
    THREE.HalfFloatType
  )
  map.isPMREMTexture = true
  map.colorSpace = THREE.LinearSRGBColorSpace
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}
