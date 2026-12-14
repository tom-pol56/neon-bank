/*
 * pnpm shots: the README's pictures, taken from the live product in headless Chrome over the DevTools protocol with
 * the browser checks' driver (tools/check/lib.mjs), at device scale 2. The walks and the frames are in frames.mjs.
 *
 *   pnpm shots              every walk, against the live sites on Vercel
 *   pnpm shots --local      the same against the production builds (build first: pnpm build)
 *   pnpm shots bank demo    only the walks with these names
 *   pnpm shots --readme     also copies the pictures into docs/images
 *
 * Pictures go to tools/shots/out (ignored by git). One run at a time, and never beside a browser check: the ports are
 * fixed (4390–4392, 9390).
 */
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { launch, serveStatic, sleep, REPO } from "../check/lib.mjs"
import { WALKS } from "./frames.mjs"

const OUT = join(REPO, "tools", "shots", "out")
const IMAGES = join(REPO, "docs", "images")
const args = process.argv.slice(2)
const local = args.includes("--local")
const readme = args.includes("--readme")
const names = args.filter((a) => !a.startsWith("--"))
mkdirSync(OUT, { recursive: true })

const LIVE = { demo: "https://neon-bank-demo.vercel.app/", backoffice: "https://neon-bank-backoffice.vercel.app/", client: "https://neon-bank-client.vercel.app/", landing: "https://neon-bank-landing.vercel.app/" }
const walks = WALKS.filter((w) => !names.length || names.includes(w.name))
if (!walks.length) {
  console.log(`No walk named ${names.join(", ")}; there are ${WALKS.map((w) => w.name).join(", ")}`)
  process.exit(1)
}
const servers = []
const url = { ...LIVE }
if (local) {
  for (const [i, site] of ["demo", "backoffice", "client", "landing"].entries()) {
    const server = await serveStatic(`${REPO}/apps/${site}/dist`, 4390 + i)
    servers.push(server)
    url[site] = server.url
  }
}

const chrome = await launch(9390, OUT)
let failed = 0
for (const walk of walks) {
  const p = await chrome.page()
  const size = async (width, height) => {
    p.width = width; p.height = height
    await p.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false })
  }
  /**
   * One picture of the window, or with `full` of the whole page. `top`: the page at its top first (a press on the
   * demo's phone scrolls the page to it). The client's floating «Prototype» button (on a narrow screen the way into
   * the prototype's controls, not the product) is hidden for the picture only.
   */
  const shoot = async (file, alt, { full = false, top = false } = {}) => {
    if (top) { await p.eval("scrollTo({ top: 0, behavior: 'instant' }); true"); await sleep(500) }
    await p.park(); await sleep(400)
    await p.eval("[...document.querySelectorAll('[data-prototype-tab]')].forEach(b => { b.parentElement.style.visibility = 'hidden' }); true")
    const [w, h] = [p.width, p.height]
    if (full) { await size(w, Math.max(h, await p.eval("Math.ceil(document.documentElement.scrollHeight)"))); await sleep(500) }
    const shot = await p.send("Page.captureScreenshot", { format: "png" })
    if (full) await size(w, h)
    await p.eval("[...document.querySelectorAll('[data-prototype-tab]')].forEach(b => { b.parentElement.style.visibility = '' }); true")
    writeFileSync(join(OUT, file), Buffer.from(shot.data, "base64"))
    if (readme) copyFileSync(join(OUT, file), join(IMAGES, file))
    console.log(`shot ${file}${readme ? " → docs/images" : ""}: ${alt}`)
  }
  try {
    await size(...walk.size)
    await p.reduced(true)
    await walk.take(p, { url, size, shoot })
    console.log(`== ${walk.name}: done`)
  } catch (e) {
    failed++
    console.log(`FAIL ${walk.name}: ${e.message}`)
  } finally {
    await p.close()
  }
}
chrome.close()
for (const s of servers) s.close()
process.exit(failed ? 1 : 0)
