/*
 * Ice over the card: hoarfrost runs in from the edges in feathers, closes over the middle, swells past the outline and
 * hangs in icicles. A clear sheet on a canvas larger than the card; the light in it follows the hand. Plain WebGL, one
 * rectangle, so the card itself stays the kit's component in the DOM (it is bent a little by an SVG filter meanwhile).
 */
import { calm, type Show } from "./show"

/** Room round the card for what grows out of it, in the card's own pixels: sides and top, bottom. */
export const ROOM = { side: 26, top: 22, bottom: 64 }

const vertex = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }`
/*
 * In two parts, and the noise is a picture. As one shader with the noise in formulas it took the graphics driver nine
 * seconds to build, and the whole page stood still meanwhile. The relief of the ice does not change while it grows, so
 * it is drawn once, into a picture of its own: its height in two bytes, the feathers, the distance to a crack.
 */
const head = /* glsl */ `#version 300 es
  precision highp float;
  uniform sampler2D grain; uniform vec2 card; uniform vec4 room; uniform float scale; out vec4 result;
  vec4 dice(vec2 p) { return texelFetch(grain, ivec2(p) & 255, 0); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return texture(grain, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return v; }
  // Where a pixel is on the card, from its middle, in the card's own pixels; y goes down.
  vec2 here() { return vec2(gl_FragCoord.x, (card.y + room.y + room.w) * scale - gl_FragCoord.y) / scale - vec2(room.x, room.y) - card * 0.5; }
`
const relief = /* glsl */ `${head}
  // Thin crests that fork, like frost on a window.
  float feather(vec2 p) {
    p += 9.0 * vec2(fbm(p * 0.035), fbm(p * 0.035 + 4.7));
    float v = 0.0, a = 0.55;
    vec2 q = p * 0.055;
    for (int i = 0; i < 4; i++) { float r = 1.0 - abs(2.0 * noise(q) - 1.0); v += a * r * r * r; q = mat2(1.5, 1.35, -1.35, 1.5) * q + 3.1; a *= 0.52; }
    return v;
  }
  // Broken plates: x the distance to a crack, yz a tilt of its own for each.
  vec3 plates(vec2 p) {
    vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; vec2 who = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y); vec2 r = g + dice(i + g).xy - f; float d = dot(r, r);
      if (d < a) { b = a; a = d; who = i + g; } else if (d < b) b = d;
    }
    return vec3(sqrt(b) - sqrt(a), dice(who + 3.0).zw - 0.5);
  }
  void main() {
    vec2 p = here();
    float f = feather(p);
    vec3 c = plates(p * 0.021 + fbm(p * 0.02) * 0.8);
    float h = clamp((dot(c.yz, p) * 0.10 + f * 2.6 + fbm(p * 0.12) * 1.8 + 12.0) / 32.0, 0.0, 1.0) * 255.0;
    result = vec4(floor(h) / 255.0, fract(h), f * 0.6, min(1.0, c.x * 4.0));
  }`
const fragment = /* glsl */ `${head}
  uniform sampler2D field; uniform float grow; uniform vec2 hand; uniform float round_;
  float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

  // How far outside the ice a point is (negative inside), for what has grown so far. y goes down.
  float outline(vec2 p) {
    vec2 h = card * 0.5;
    float swell = (2.5 + 7.0 * fbm(p * 0.06 + 2.0)) * smoothstep(0.1, 0.8, grow);
    float d = box(p, h, round_) - swell;
    float late = smoothstep(0.45, 1.0, grow);
    for (int k = -1; k <= 1; k++) {
      float cell = floor(p.x / 17.0) + float(k);
      vec2 ab = dice(vec2(cell, 5.0)).xy; float a = ab.x, b = ab.y;
      if (a < 0.3) continue;
      float x = (cell + 0.5 + (b - 0.5) * 0.7) * 17.0;
      if (abs(x) > h.x - round_ * 0.6) continue;
      float len = (7.0 + 34.0 * a * a) * late, y = p.y - h.y + 2.0, wide = 3.0 + 4.5 * b;
      float t = clamp(y / max(len, 0.01), 0.0, 1.0);
      float i = max(abs(p.x - x - sin(y * 0.16 + b * 9.0) * 0.7) - wide * pow(1.0 - t, 0.75), y - len);
      if (y > -4.0) { float s = clamp(0.5 + 0.5 * (d - i) / 5.0, 0.0, 1.0); d = mix(d, i, s) - 5.0 * s * (1.0 - s); }
    }
    return d;
  }
  float height(ivec2 at) { vec2 h = texelFetch(field, clamp(at, ivec2(0), textureSize(field, 0) - 1), 0).rg; return (h.x * 255.0 + h.y) / 255.0 * 32.0; }

  void main() {
    vec2 p = here();
    ivec2 at = ivec2(gl_FragCoord.xy);
    vec4 kept = texelFetch(field, at, 0);
    float d = outline(p);

    // The front: from the rim inward, feathers first.
    float f = kept.b / 0.6;
    float inward = clamp(-box(p, card * 0.5, round_) / (card.y * 0.5), 0.0, 1.0);
    // Needles ahead of it, drawn out along the way in.
    vec2 q = p / (card * 0.5);
    vec2 way = abs(q.x) * card.x > abs(q.y) * card.y + card.x - card.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    float needles = fbm(vec2(dot(p, way.yx) * 0.42, dot(p, way) * 0.07) + way * 31.0);
    float front = grow * 1.95 - 0.42 - inward * 0.95 + (needles - 0.45) * 0.55 + (f - 0.45) * 0.3 + (fbm(p * 0.022) - 0.5) * 0.55;
    float there = smoothstep(0.0, 0.34, front);
    float rime = smoothstep(0.0, 0.12, front) * (1.0 - smoothstep(0.16, 0.62, front));

    // The slope: of the relief, over two pixels each way, and of the rounded rim.
    float e = 2.0 / scale;
    vec2 slope = vec2(height(at + ivec2(2, 0)) - height(at - ivec2(2, 0)), height(at - ivec2(0, 2)) - height(at + ivec2(0, 2))) / (2.0 * e);
    float fall = exp(min(d, 0.0) / 7.0) * 5.0 / 7.0;
    slope = clamp(slope, -2.4, 2.4) - fall * clamp(vec2(dFdx(d), -dFdy(d)) * scale, -1.0, 1.0);
    vec3 n = normalize(vec3(-slope, 1.5));
    vec3 light = normalize(vec3(hand * card * 0.8 - p, 120.0));
    vec3 eye = vec3(0.0, 0.0, 1.0);
    float gloss = pow(max(0.0, dot(reflect(-light, n), eye)), 46.0);
    float sheen = pow(max(0.0, dot(reflect(-normalize(vec3(-0.5, -0.8, 0.9)), n), eye)), 14.0);
    float rim = pow(1.0 - n.z, 1.4);
    float crack = (1.0 - smoothstep(0.0, 0.14, kept.a)) * 0.5;
    vec4 spark = dice(floor(p * 1.6));
    float glitter = step(0.985, spark.x) * pow(max(0.0, dot(normalize(vec3(spark.yz - 0.5, 0.7)), light)), 24.0);

    vec3 deep = vec3(0.30, 0.62, 0.86), pale = vec3(0.80, 0.94, 1.0);
    float white = clamp(f * 0.85 + rime * 0.8 + crack * 0.5, 0.0, 1.0);
    vec3 colour = mix(deep, pale, clamp(0.35 + white * 0.7 + rim * 0.3, 0.0, 1.0));
    colour += vec3(1.0) * (gloss * 1.1 + sheen * 0.35 + glitter * 1.4) + vec3(0.75, 0.9, 1.0) * crack * 0.3;
    float thick = exp(min(d, 0.0) / 16.0);
    float a = there * clamp(0.26 + thick * 0.45 + white * 0.4 + rim * 0.3, 0.0, 0.94);
    a = max(a, (gloss + glitter) * there);
    a *= 1.0 - smoothstep(-0.6, 0.6, d);
    result = grow > 0.0 ? vec4(min(colour, 1.6) * a, a) : vec4(0.0);
  }`

export async function createIce(canvas: HTMLCanvasElement, area: HTMLElement, bent: (by: number) => void): Promise<(Show & { freeze: (on: boolean) => void }) | null> {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const parallel = gl.getExtension("KHR_parallel_shader_compile")
  const build = (text: string) => {
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, text]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source)
      gl.compileShader(s)
      gl.attachShader(program, s)
    }
    gl.bindAttribLocation(program, 0, "at")
    gl.linkProgram(program)
    return program
  }
  const [once, program] = [build(relief), build(fragment)]
  // The driver builds them beside the page where it can; asked too early, the page would wait.
  while (parallel && ![once, program].every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 30))
  if (import.meta.env.DEV) for (const p of [once, program]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join("\n"))
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  const dots = new Uint8Array(256 * 256 * 4)
  // Always the same throw of the dice, so the ice is the same one every time.
  let seed = 7
  for (let i = 0; i < dots.length; i++) { seed = (seed * 48271) % 2147483647; dots[i] = seed >> 8 }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, dots)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  const field = gl.createTexture()
  const frameOf = gl.createFramebuffer()
  const both = [once, program].map((p) => {
    gl.useProgram(p)
    const at = (name: string) => gl.getUniformLocation(p, name)
    gl.uniform1i(at("grain"), 0)
    gl.uniform1i(at("field"), 1)
    return { card: at("card"), room: at("room"), scale: at("scale"), grow: at("grow"), hand: at("hand"), round: at("round_") }
  })
  const size = (u: (typeof both)[0], wide: number, high: number, k: number) => {
    gl.uniform2f(u.card, wide - ROOM.side * 2, high - ROOM.top - ROOM.bottom)
    gl.uniform4f(u.room, ROOM.side, ROOM.top, ROOM.side, ROOM.bottom)
    gl.uniform1f(u.scale, k)
  }

  let on = false, ice = 0, frame = 0, last = 0
  let aim = { x: -0.3, y: -0.5 }, light = { ...aim }
  const draw = () => {
    const wide = canvas.offsetWidth, high = canvas.offsetHeight
    // As many pixels as it takes on the screen, where the card is shown larger than it is.
    const k = Math.min(3, (canvas.getBoundingClientRect().width / wide) * Math.min(2, window.devicePixelRatio || 1) || 1)
    const [w, h] = [Math.round(wide * k), Math.round(high * k)]
    gl.viewport(0, 0, w, h)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, field)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frameOf)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field, 0)
      // Not while it is written to.
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.useProgram(once)
      size(both[0], wide, high, w / wide)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindTexture(gl.TEXTURE_2D, field)
    }
    gl.useProgram(program)
    size(both[1], wide, high, w / wide)
    gl.uniform1f(both[1].grow, ice)
    gl.uniform2f(both[1].hand, light.x, light.y)
    gl.uniform1f(both[1].round, 12)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    // It takes its time to freeze and lets go quickly.
    ice = on ? Math.min(1, ice + dt / 2.3) : Math.max(0, ice - dt / 0.9)
    light = { x: light.x + (aim.x - light.x) * Math.min(1, dt * 6), y: light.y + (aim.y - light.y) * Math.min(1, dt * 6) }
    const going = (on ? ice < 1 : ice > 0) || Math.hypot(aim.x - light.x, aim.y - light.y) > 0.004
    bent(ice)
    draw()
    frame = going ? requestAnimationFrame(tick) : 0
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick) } }
  const move = (e: PointerEvent) => {
    const r = area.getBoundingClientRect()
    aim = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }
    if (ice > 0) wake()
  }
  area.addEventListener("pointermove", move)
  draw()
  return {
    freeze(next) {
      on = next
      if (calm()) { ice = on ? 1 : 0; bent(ice); draw() } else wake()
    },
    dispose() {
      cancelAnimationFrame(frame)
      area.removeEventListener("pointermove", move)
    },
  }
}
