/*
 * The room the coins' metal reflects: a long lamp above, a tall cool one at the left, a soft one at the eye, a low warm
 * edge at the right. Not part of the page: studio.html blurs it for every roughness and saves light.bin, which the page
 * loads (scene.ts).
 */
import * as THREE from "three"

/** The size of one face; each next level of roughness is half of it, down to 8. */
export const FACE = 64

export async function bake() {
  const renderer = new THREE.WebGLRenderer()
  const s = new THREE.Scene()
  s.background = new THREE.Color("#08080a")
  const lamp = (colour: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(...at)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  lamp("#ffffff", 7, 9, 3, [0, 8, 4])
  lamp("#dcd9ff", 4, 2.4, 10, [-8, 1, 3])
  lamp("#ffffff", 1.1, 14, 7, [2, 6, 10])
  lamp("#e8ffd0", 2.5, 1.2, 9, [9, -1, 1])
  lamp("#9fb4ff", 1.6, 10, 2, [0, -8, 2])
  // Cubes made from files are read mirrored, so the room is built mirrored.
  s.scale.x = -1
  const target = new THREE.PMREMGenerator(renderer).fromScene(s, 0.03, 0.1, 100, { size: FACE })
  const read = new THREE.ShaderMaterial({
    uniforms: { map: { value: target.texture }, side: { value: 0 }, level: { value: 0 }, size: { value: 1 } },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform samplerCube map; uniform int side; uniform float level; uniform float size;
      void main() {
        vec2 p = gl_FragCoord.xy / size * 2.0 - 1.0;
        vec3 d = side == 0 ? vec3(1.0, -p.y, -p.x) : side == 1 ? vec3(-1.0, -p.y, p.x) : side == 2 ? vec3(p.x, 1.0, p.y)
          : side == 3 ? vec3(p.x, -1.0, -p.y) : side == 4 ? vec3(p.x, -p.y, 1.0) : vec3(-p.x, -p.y, -1.0);
        gl_FragColor = vec4(textureLod(map, d, level).rgb, 1.0);
      }`,
  })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), read)
  const parts: Uint16Array[] = []
  for (let side = 0; side < 6; side++) {
    for (let level = 0, size = FACE; size >= 8; level++, size /= 2) {
      const copy = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType })
      Object.assign(read.uniforms, { side: { value: side }, level: { value: level }, size: { value: size } })
      renderer.setRenderTarget(copy)
      renderer.render(screen, new THREE.Camera())
      const part = new Uint16Array(size * size * 4)
      await renderer.readRenderTargetPixelsAsync(copy, 0, 0, size, size, part)
      parts.push(part)
      copy.dispose()
    }
  }
  renderer.dispose()
  return new Blob(parts as BlobPart[]).arrayBuffer()
}
