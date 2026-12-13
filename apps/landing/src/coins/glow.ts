/* Light in the scenes: added to what is behind it, and to nothing else. */
import * as THREE from "three"

/** Adds the colour and leaves the canvas as clear as it was: the page under it shines through the light. */
export const ADDED = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const

/** Light round a tube, for a torus: full where one looks through its middle and gone at its outline. */
export const glow = (colour: THREE.Color, power: number) =>
  new THREE.ShaderMaterial({
    ...ADDED,
    uniforms: { colour: { value: colour }, power: { value: power } },
    vertexShader: /* glsl */ `
      varying vec3 n;
      varying vec3 v;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        n = normalMatrix * normal;
        v = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 colour;
      uniform float power;
      varying vec3 n;
      varying vec3 v;
      void main() {
        float through = max(0.0, dot(normalize(n), normalize(v)));
        gl_FragColor = vec4(colour * pow(through, 3.2) * power, 0.0);
      }`,
  })

/** A pool of light on a floor, for a flat square: full in its middle, gone at its edge. `on` is how strong it is. */
export const pool = (colour: THREE.Color) =>
  new THREE.ShaderMaterial({
    ...ADDED,
    uniforms: { colour: { value: colour }, on: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 colour;
      uniform float on;
      varying vec2 p;
      void main() {
        gl_FragColor = vec4(colour * on * 0.34 * pow(max(0.0, 1.0 - length(p)), 2.4), 0.0);
      }`,
  })
