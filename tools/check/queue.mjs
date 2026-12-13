/*
 * The back-office's queue in its production build: at 1440, 768 and 375 with Typical, Many and None
 * data; nothing past an edge; the order; search, filters, pages; a case and back to the same view; the server's
 * Error; the keyboard. Pictures in tools/check/out/queue. Build first: pnpm build.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { launch, serveStatic, sleep, report, OUT, REPO } from "./lib.mjs"

const SHOTS = join(OUT, "queue")
mkdirSync(SHOTS, { recursive: true })

const site = await serveStatic(`${REPO}/apps/backoffice/dist`, 4366)
const chrome = await launch(9366)
const r = report()
const p = await chrome.page()
await p.reduced(true)

const settle = () => p.until("!document.querySelector('[aria-busy=true]')", 8000, "nothing busy")
const QUEUE = `${site.url}index.html`
const open = async (search = "") => {
  await p.goto(`${QUEUE}${search}`)
  await settle(); await sleep(120)
}
const shot = async (name) => {
  await p.park(); await sleep(150)
  writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(await p.shot(), "base64"))
}
/** A press that does not wait until nothing is busy: a server set to «loading» keeps the skeleton busy on purpose. */
async function tap(element) {
  await p.until(element, 5000)
  await p.eval(`(${element}).scrollIntoView({ block: 'center', behavior: 'instant' }); true`); await sleep(80)
  const { x, y } = await p.eval(`(() => { const b = (${element}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
  await p.mouse(x, y); await sleep(160)
}
async function press(element) {
  await p.until(element, 5000)
  await p.eval(`(${element}).scrollIntoView({ block: 'center', behavior: 'instant' }); true`); await sleep(80)
  const { x, y } = await p.eval(`(() => { const b = (${element}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
  await p.mouse(x, y); await sleep(140); await settle()
}
const inGroup = (group, label) => `[...document.querySelectorAll('aside[aria-label=Prototype] [role=group]')].find(g => document.getElementById(g.getAttribute('aria-labelledby')).textContent === ${JSON.stringify(group)}).querySelector('button') && [...[...document.querySelectorAll('aside[aria-label=Prototype] [role=group]')].find(g => document.getElementById(g.getAttribute('aria-labelledby')).textContent === ${JSON.stringify(group)}).querySelectorAll('button')].find(b => b.textContent === ${JSON.stringify(label)})`
const strip = (group, label) => tap(inGroup(group, label))
/** How the page's next load ends: ready, loading (it never does) or error. It has no switch in the product. */
const server = (load) => p.eval(`sessionStorage.setItem('nb-backoffice-load', ${JSON.stringify(load)}); true`)
const OPEN_LIST = "[...document.querySelectorAll('[data-slot=select-popup]')].find(e => e.getClientRects().length)"
async function choose(label, option) {
  await press(`[...document.querySelectorAll('[data-slot=select-trigger]')].find(t => t.getAttribute('aria-label') === ${JSON.stringify(label)})`)
  await p.until(OPEN_LIST); await sleep(160)
  await press(`[...(${OPEN_LIST}).querySelectorAll('[role=option]')].find(o => o.textContent.startsWith(${JSON.stringify(option)}))`)
  await p.until(`!(${OPEN_LIST})`); await sleep(100)
}
async function search(text) {
  await press("document.querySelector('[data-slot=input] input')")
  await p.eval("(i => { i.select(); return true })(document.querySelector('[data-slot=input] input'))")
  if (text === "") await p.key("Backspace"); else await p.type(text)
  await sleep(150)
}
// The ids in the order shown, from the table or the phone's list, whichever is on screen.
const ids = () => p.eval("[...document.querySelectorAll('[data-case]')].filter(e => e.getClientRects().length).map(e => e.dataset.case)")
const count = () => p.eval("document.getElementById('queue-count')?.textContent ?? ''")
const text = () => p.eval("document.querySelector('main').innerText")

try {
  await open()
  r.ok("the strip chooses the data and nothing else", (await p.eval("[...document.querySelectorAll('aside[aria-label=Prototype] button')].map(b => b.textContent).join()")) === "Typical,Many,None")
  for (const [w, h] of [[1440, 900], [768, 1024], [375, 812]]) {
    await p.size(w, h)
    for (const data of ["Typical", "Many", "None"]) {
      await open(); await strip("Data", data); await settle(); await sleep(120)
      const at = `${data} at ${w}`
      const m = await p.eval(`(() => {
        const card = document.querySelector('main section[aria-label=Applications]').getBoundingClientRect()
        const out = [...document.querySelectorAll('main section[aria-label=Applications] *')].filter(e => {
          if (e instanceof SVGElement && e.tagName !== 'svg') return false
          if (e.closest('.sr-only') || getComputedStyle(e).position === 'absolute' || getComputedStyle(e).position === 'fixed' || e.closest('[data-slot=table-container]') && e.closest('[data-slot=table-container]').scrollWidth > e.closest('[data-slot=table-container]').clientWidth) return false
          const b = e.getBoundingClientRect()
          return b.width && (b.right > card.right + 0.5 || b.left < card.left - 0.5)
        }).map(e => e.tagName + ' ' + e.textContent.slice(0, 30))
        const box = document.querySelector('[data-slot=table-container]')
        return { wide: document.documentElement.scrollWidth > innerWidth, out: out.slice(0, 2), inner: box && box.getClientRects().length ? box.scrollWidth - box.clientWidth : 0 }
      })()`)
      r.ok(`${at}: no sideways scroll of the page`, !m.wide)
      r.ok(`${at}: nothing out of the card`, m.out.length === 0, m.out.join())
      r.ok(`${at}: the table fits, no scroll inside it`, m.inner <= 0, `${m.inner} px`)
      if (data === "Typical") {
        const shown = await ids()
        r.ok(`${at}: nine in review, the newest first`, shown.length === 9 && shown[0] === "NB-00000006" && shown.at(-1) === "NB-00000002", shown.join())
        r.ok(`${at}: one view, the table or the list`, await p.eval(`document.querySelectorAll('[data-case]').length === 9 * 2 && [...document.querySelectorAll('table, main ul[aria-label]')].filter(e => e.getClientRects().length).length === 1`))
      }
      if (data === "Many") r.ok(`${at}: pages of 25`, (await count()) === "1–25 of 90" && (await ids()).length === 25, await count())
      if (data === "None") r.ok(`${at}: no applications yet`, (await text()).includes("No applications yet"))
      await shot(`q-${data.toLowerCase()}-${w}`)
    }
  }

  await p.size(1440, 900)
  await open(); await strip("Data", "Typical"); await settle()
  const labels = await p.eval("[...document.querySelectorAll('[data-slot=select-trigger]')].map(t => t.innerText.trim())")
  r.ok("the status says how many", labels[0] === "In review (9)", labels.join())
  await search("sintetica")
  r.ok("search: accents and capitals do not matter", JSON.stringify(await ids()) === JSON.stringify(["NB-00000009"]), (await ids()).join())
  r.ok("search: in the URL", (await p.eval("location.search")) === "?q=sintetica", await p.eval("location.search"))
  await search("alex morgan")
  r.ok("search: two words, the namesakes both", (await ids()).join() === "NB-00000001,NB-00000007", (await ids()).join())
  await search("zzz")
  r.ok("search: nothing matches, said with the words", (await text()).includes("No application matches «zzz»"))
  await shot("q-no-match")
  await press("[...document.querySelectorAll('main button')].find(b => b.textContent === 'Clear Search')")
  r.ok("Clear Search: the nine again", (await ids()).length === 9 && (await p.eval("document.querySelector('[data-slot=input] input').value")) === "")
  await choose("Status", "Closed")
  r.ok("Closed: verified and rejected", (await ids()).sort().join() === "NB-00000010,NB-00000011", (await ids()).join())
  await choose("Status", "All")
  await choose("What was found", "Problems")
  r.ok("Problems: only cases with a problem", (await ids()).sort().join() === "NB-00000002,NB-00000003,NB-00000005,NB-00000008,NB-00000011,NB-00000012", (await ids()).join())
  await choose("What was found", "Anything")
  await press("[...document.querySelectorAll('th button')].find(b => b.textContent.startsWith('Applicant'))")
  const byName = await p.eval("[...document.querySelectorAll('tbody [data-slot=table-row-link]')].map(a => a.textContent)")
  r.ok("by name, A to Z", byName[0] === "A O" && byName.join() === [...byName].sort((a, b) => a.localeCompare(b, "en")).join(), byName.slice(0, 3).join())
  r.ok("the sorted header says so", (await p.eval("[...document.querySelectorAll('th')].find(t => t.textContent.startsWith('Applicant')).getAttribute('aria-sort')")) === "ascending")
  await press("[...document.querySelectorAll('th button')].find(b => b.textContent.startsWith('Applicant'))")
  r.ok("by name again: Z to A", (await p.eval("document.querySelector('tbody [data-slot=table-row-link]').textContent")) === "Robin Fiction")
  // Newest first by default; first in, first out is one press on «Waiting».
  await open()
  await press("[...document.querySelectorAll('th button')].find(b => b.textContent.startsWith('Waiting'))")
  r.ok("Waiting turned once: waited longest first, said in the URL", (await ids())[0] === "NB-00000002" && (await p.eval("location.search")) === "?dir=descending", `${(await ids())[0]} ${await p.eval("location.search")}`)

  // A case and back: the same view.
  await open(); await strip("Data", "Many"); await settle()
  await press("[...document.querySelectorAll('nav[aria-label=Pages] button')].find(b => b.textContent === 'Next')")
  r.ok("Next: page 2", (await count()) === "26–50 of 90" && (await p.eval("location.search")) === "?page=2", `${await count()} ${await p.eval("location.search")}`)
  const second = (await ids())[0]
  await press(`document.querySelector('[data-case="${second}"] [data-slot=table-row-link]')`)
  await p.until("document.querySelector('footer[data-decision]')", 8000, "the case")
  r.ok("a row opens its case", (await p.eval("location.search")) === `?case=${second}`)
  await p.eval("history.back(); true"); await sleep(400); await settle(); await sleep(150)
  r.ok("Back: the same page of the queue", (await count()) === "26–50 of 90" && (await ids())[0] === second, await count())
  await p.goto(`${QUEUE}?case=${second}`); await p.until("document.querySelector('footer[data-decision]')", 8000)
  await press("[...document.querySelectorAll('nav[aria-label=Sections] a')].find(a => a.textContent.startsWith('Applications'))")
  await p.until("document.getElementById('queue-count')", 8000, "the queue after the link"); await sleep(150)
  r.ok("the Applications tab in the case: back to the view it was opened from", (await count()) === "26–50 of 90", await count())
  // The sections as folder tabs in the page: out of the app bar, the chosen one joined to its card, the same
  // tabs on a case with Applications marked, Alerts one click away.
  const tabs = () => p.eval("(n => n && { inMain: Boolean(n.closest('main')), current: n.querySelector('[aria-current=page]')?.textContent ?? '', labels: [...n.querySelectorAll('a')].map(a => a.firstChild.textContent).join() })(document.querySelector('nav[aria-label=Sections]'))")
  await open()
  const onList = await tabs()
  r.ok("tabs: Applications and Alerts, in the page, not in the bar", onList?.labels === "Applications,Alerts" && onList.inMain, JSON.stringify(onList))
  r.ok("tabs: the chosen one joins its card", await p.eval("(t => Math.abs(t.getBoundingClientRect().bottom - document.querySelector('main section[aria-label=Applications]').getBoundingClientRect().top) <= 1 && getComputedStyle(t).backgroundColor === getComputedStyle(document.querySelector('main section[aria-label=Applications]')).backgroundColor)(document.querySelector('nav[aria-label=Sections] [aria-current=page]'))"))
  await open(`?case=${second}`); await p.until("document.querySelector('footer[data-decision]')", 8000)
  r.ok("tabs: on a case, the same tabs, Applications marked", (await tabs())?.current === "Applications", JSON.stringify(await tabs()))
  await press("[...document.querySelectorAll('nav[aria-label=Sections] a')].find(a => a.textContent.startsWith('Alerts'))")
  await p.until("document.querySelector('main section[aria-label=Alerts]')", 8000, "the alerts")
  r.ok("tabs: Alerts opens in the page, marked", (await tabs())?.current.startsWith("Alerts") && (await p.eval("location.search")) === "?alerts", JSON.stringify(await tabs()))

  await open("?case=NB-99999999")
  r.ok("an unknown case: said, and the queue under it", (await text()).includes("There is no application NB-99999999") && (await ids()).length > 0)

  // How the queue loads: the skeleton, the error, and Try Again, without a reload.
  await server("loading"); await p.goto(QUEUE); await sleep(900)
  r.ok("loading: skeleton rows, said once", await p.eval("document.querySelectorAll('[data-slot=skeleton]').length > 4 && document.querySelector('main [role=status]')?.textContent === 'Loading the applications…'"))
  await server("error"); await p.goto(QUEUE); await settle(); await sleep(600)
  await p.eval("window.__kept = true")
  r.ok("error: an alert with Try Again", (await text()).includes("The applications did not load") && (await text()).includes("answered with an error"))
  await shot("q-error")
  await press("document.querySelector('[data-slot=empty-state] button')"); await sleep(600)
  r.ok("Try Again while the server fails: the error again", (await text()).includes("The applications did not load"))
  await server("ready"); await press("document.querySelector('[data-slot=empty-state] button')"); await sleep(600)
  r.ok("Try Again once it answers: the queue, without a reload", (await ids()).length === 25 && (await p.eval("window.__kept === true")))

  // Keyboard: the search, the two filters, the sort buttons, then one stop per row with a visible ring.
  await open(); await strip("Data", "Typical"); await settle()
  await p.eval("document.querySelector('main section [data-slot=input] input').focus(); true")
  const stops = []
  for (let i = 0; i < 8; i++) {
    await p.key("Tab"); await sleep(60)
    stops.push(await p.eval("(e => e.dataset.slot || e.tagName)(document.activeElement)"))
  }
  r.ok("keys: filters, sorting, then the first row", stops.slice(0, 5).join() === "select-trigger,select-trigger,table-sort,table-sort,table-row-link", stops.join())
  r.ok("keys: a row with the focus has a ring", await p.eval("getComputedStyle(document.activeElement.closest('tr')).outlineStyle !== 'none'"))
  await p.key("Enter"); await p.until("document.querySelector('footer[data-decision]')", 8000, "the case by Enter")
  r.ok("keys: Enter opens the case", (await p.eval("location.search")).startsWith("?case="))

  r.ok("no console error", p.errors.length === 0, p.errors.slice(0, 3).join())
} catch (e) {
  r.ok("stopped", false, e.message)
}
chrome.close(); site.close()
r.done("the queue")
process.exit(process.exitCode ?? 0)
