/*
 * Ice over the card: hoarfrost runs in from the edges in feathers, closes over the middle, swells past the outline and
 * hangs in icicles. A clear sheet on a canvas larger than the card; the light in it follows the hand. Plain WebGL, one
 * rectangle, so the card itself stays the kit's component in the DOM (it is bent a little by an SVG filter meanwhile).
 */
import { calm, type Show } from "../page/show"
import { relief, sheet, vertex } from "./ice-shaders"

/** Room round the card for what grows out of it, in the card's own pixels. */
export const ROOM = { side: 26, top: 22, bottom: 64 }
/** The card's corner, in the same pixels. */
const CORNER = 12
/** Seconds: it takes its time to freeze and lets go quickly. */
const FREEZES = 2.3
const THAWS = 0.9
/** Pixels of the picture for one of the card's: more than this is not seen and costs a lot. */
const SHARPEST = 3
/** The side of the noise picture. */
const GRAIN = 256

/** Always the same throw of the dice, so the ice is the same one every time. */
function dice() {
  const dots = new Uint8Array(GRAIN * GRAIN * 4)
  let seed = 7
  for (let i = 0; i < dots.length; i++) {
    seed = (seed * 48271) % 2147483647
    dots[i] = seed >> 8
  }
  return dots
}

function build(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, "at")
  gl.linkProgram(program)
  return program
}

/** The driver builds the programs beside the page where it can; asked for their state too early, the page would wait. */
async function built(gl: WebGL2RenderingContext, programs: WebGLProgram[]) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile")
  while (parallel && !programs.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) {
    await new Promise((done) => setTimeout(done, 30))
  }
  if (!import.meta.env.DEV) return
  for (const p of programs) {
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) continue
    console.error(gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join("\n"))
  }
}

/** Picks the uniforms of a program by name, and tells it what does not change: which pictures it reads, the card's corner. */
function uniforms(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const at = (name: string) => gl.getUniformLocation(program, name)
  gl.useProgram(program)
  gl.uniform1i(at("grain"), 0)
  gl.uniform1i(at("field"), 1)
  gl.uniform1f(at("corner"), CORNER)
  return { program, card: at("card"), room: at("room"), scale: at("scale"), grow: at("grow"), hand: at("hand") }
}

function picture(gl: WebGL2RenderingContext, width: number, height: number, filter: number, pixels: Uint8Array | null) {
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
}

/** `bent` is told how far the ice has grown, 0 to 1: the card under it is bent by it. */
export async function createIce(canvas: HTMLCanvasElement, area: HTMLElement, bent: (by: number) => void): Promise<(Show & { freeze: (on: boolean) => void }) | null> {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const programs = [build(gl, relief), build(gl, sheet)]
  await built(gl, programs)
  const [once, always] = programs.map((p) => uniforms(gl, p))

  // One triangle over the whole canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  picture(gl, GRAIN, GRAIN, gl.LINEAR, dice())
  const field = gl.createTexture()
  const intoField = gl.createFramebuffer()

  const paint = ({ program, card, room, scale }: typeof once) => {
    const [width, height] = [canvas.offsetWidth, canvas.offsetHeight]
    gl.useProgram(program)
    gl.uniform2f(card, width - ROOM.side * 2, height - ROOM.top - ROOM.bottom)
    gl.uniform4f(room, ROOM.side, ROOM.top, ROOM.side, ROOM.bottom)
    gl.uniform1f(scale, canvas.width / width)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  /** As many pixels as it takes on the screen, where the card is shown larger than it is. The relief is drawn for each size. */
  const fit = () => {
    const shown = canvas.getBoundingClientRect().width / canvas.offsetWidth || 1
    const sharp = Math.min(SHARPEST, shown * Math.min(2, window.devicePixelRatio || 1))
    const [width, height] = [canvas.offsetWidth, canvas.offsetHeight].map((side) => Math.round(side * sharp))
    if (canvas.width === width && canvas.height === height) return
    canvas.width = width
    canvas.height = height
    gl.viewport(0, 0, width, height)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, field)
    picture(gl, width, height, gl.NEAREST, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, intoField)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field, 0)
    // Not to be read while it is written to.
    gl.bindTexture(gl.TEXTURE_2D, null)
    paint(once)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, field)
  }

  let on = false
  let ice = 0
  let aim = { x: -0.3, y: -0.5 }
  const light = { ...aim }
  const draw = () => {
    bent(ice)
    fit()
    gl.useProgram(always.program)
    gl.uniform1f(always.grow, ice)
    gl.uniform2f(always.hand, light.x, light.y)
    paint(always)
  }

  // Frames only while something moves: ice that lies still costs nothing.
  let frame = 0
  let last = 0
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    ice = on ? Math.min(1, ice + dt / FREEZES) : Math.max(0, ice - dt / THAWS)
    const follow = Math.min(1, dt * 6)
    light.x += (aim.x - light.x) * follow
    light.y += (aim.y - light.y) * follow
    draw()
    const growing = on ? ice < 1 : ice > 0
    const following = Math.hypot(aim.x - light.x, aim.y - light.y) > 0.004
    frame = growing || following ? requestAnimationFrame(tick) : 0
  }
  const wake = () => {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  const move = (e: PointerEvent) => {
    const box = area.getBoundingClientRect()
    aim = { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 }
    if (ice > 0) wake()
  }
  area.addEventListener("pointermove", move)
  draw()
  return {
    freeze(next) {
      on = next
      if (!calm()) return wake()
      ice = Number(on)
      draw()
    },
    dispose() {
      cancelAnimationFrame(frame)
      area.removeEventListener("pointermove", move)
    },
  }
}
