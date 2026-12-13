/*
 * Where the page has put things, for the scene. The camera looks at the middle of the phone, and the picture is shifted
 * so that this middle falls where the DOM drew it: the coins and the phone are one space, though two layers.
 */
import * as THREE from "three"

export type View = ReturnType<typeof createView>

export function createView({ hero, canvas, stand, phone, slot }: {
  hero: HTMLElement
  canvas: HTMLCanvasElement
  stand: HTMLElement
  phone: HTMLElement
  slot: () => HTMLElement | null
}) {
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100)
  const view = {
    camera,
    /** The canvas, in CSS pixels. */
    width: 1,
    height: 1,
    /** CSS pixels in one unit of the scene. */
    unit: 100,
    /** The middle of the phone, in CSS pixels from the corner of the first screen. */
    middle: { x: 0, y: 0 },
    /** The slot over the card, in the scene. */
    slot: new THREE.Vector3(0, 1.8, 0),

    measure() {
      const area = hero.getBoundingClientRect()
      const place = stand.getBoundingClientRect()
      view.width = area.width
      view.height = canvas.clientHeight
      view.unit = place.width / 3
      view.middle = { x: place.left - area.left + place.width / 2, y: place.top - area.top + place.height / 2 }
      // From the phone's own box: while it slides in, the slot is still on its way too.
      const opening = slot()?.getBoundingClientRect()
      if (opening) view.slot.y = -(opening.top + opening.height / 2 - phone.getBoundingClientRect().top - place.height / 2) / view.unit
      camera.aspect = view.width / view.height
      camera.position.z = view.height / view.unit / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      camera.far = camera.position.z + 30
      camera.setViewOffset(view.width, view.height, view.width / 2 - view.middle.x, view.height / 2 - view.middle.y, view.width, view.height)
    },

    /** How far down the phone still is while it slides in, in units of the scene. */
    sliding: () => (stand.getBoundingClientRect().top - phone.getBoundingClientRect().top) / view.unit,

    /** Lays a drawing made in the first screen's CSS pixels (y down) at a depth, where it keeps their size. */
    layBehind(group: THREE.Group, z: number) {
      const pixel = (camera.position.z - z) / camera.position.z / view.unit
      group.position.set(-view.middle.x * pixel, view.middle.y * pixel, z)
      group.scale.set(pixel, -pixel, 1)
    },
  }
  return view
}
