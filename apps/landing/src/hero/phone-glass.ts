/*
 * The phone as the scene knows it. The phone itself is drawn by the DOM under the canvas; here it is a plate nobody
 * sees, which hides the coins behind it, and a second one, which takes their shadows.
 */
import * as THREE from "three"

/** Half of the phone's body with its frame, and how far round it a coin already touches. */
export const PHONE_BODY = { w: 1.585, h: 3.33, skin: 0.06 }

/** CSS pixels of the phone in one unit: its 390 are three units wide. */
const PIXELS = 130

/** As hero.css draws it: 390 × 844, a corner of 52, a frame of 11 round it. */
function outline() {
  const frame = 11
  const [w, h, r] = [195 + frame, 422 + frame, 52 + frame].map((px) => px / PIXELS)
  const shape = new THREE.Shape()
  shape.absarc(w - r, h - r, r, 0, Math.PI / 2)
  shape.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI)
  shape.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5)
  shape.absarc(w - r, -h + r, r, Math.PI * 1.5, Math.PI * 2)
  return new THREE.ShapeGeometry(shape, 24)
}

export function createPhoneGlass() {
  const geometry = outline()
  const hides = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false }))
  hides.renderOrder = -1
  hides.position.z = -0.01
  const takesShadows = new THREE.Mesh(geometry, new THREE.ShadowMaterial({ opacity: 0.4 }))
  takesShadows.receiveShadow = true
  return new THREE.Group().add(hides, takesShadows)
}
