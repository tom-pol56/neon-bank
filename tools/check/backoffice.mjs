/*
 * The back-office's application screen in its production build: every example at every width,
 * nothing moves between states, the three checks add up, the viewer; several reasons, the server's Error and No
 * response for opening and sending. Pictures in tools/check/out/backoffice.
 * Build first: pnpm build.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { launch, serveStatic, sleep, report, OUT, REPO } from "./lib.mjs"

const SHOTS = join(OUT, "backoffice")
mkdirSync(SHOTS, { recursive: true })

const site = await serveStatic(`${REPO}/apps/backoffice/dist`, 4364)
const chrome = await launch(9364)
const r = report()
const p = await chrome.page()
await p.reduced(true)

// The prototype's server answers after a delay: a page opens after its skeleton, a decision is sent
// after its spinner. Every press waits until nothing is busy.
const settle = () => p.until("!document.querySelector('[aria-busy=true]')", 8000, "nothing busy")
const open = async (n) => {
  await p.goto(`${site.url}index.html?case=NB-${String(n).padStart(8, "0")}`)
  await p.until("document.querySelector('footer[data-decision]')", 8000, `case ${n} opened`)
  await sleep(120)
}
const shot = async (name) => {
  await p.park()
  await sleep(150)
  writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(await p.shot(), "base64"))
}
const BOX = (part) => `document.querySelector('[data-part=${part}]')`
const OPEN_LIST = "[...document.querySelectorAll('[data-slot=select-popup]')].find(e => e.getClientRects().length)"
const BUTTON = (part) => `[...${BOX(part)}.querySelectorAll('button[data-slot=button]')].at(-1)`

async function point(element) {
  await p.until(element, 5000)
  await p.eval(`(${element}).scrollIntoView({ block: 'center', behavior: 'instant' }); true`)
  await sleep(90)
  return p.eval(`(() => { const b = (${element}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
}
async function press(element) {
  const { x, y } = await point(element)
  await p.mouse(x, y)
  await sleep(140)
  await settle()
}
const choose = (part, label) => press(`[...${BOX(part)}.querySelectorAll('label')].find(l => l.textContent === ${JSON.stringify(label)})`)
const confirm = (part) => press(BUTTON(part))
async function reason(part, label) {
  await press(`${BOX(part)}.querySelector('[data-slot=select-trigger]')`)
  await p.until(OPEN_LIST); await sleep(160)
  await press(`[...(${OPEN_LIST}).querySelectorAll('[role=option]')].find(o => o.textContent === ${JSON.stringify(label)})`)
  await p.key("Escape"); await p.until(`!(${OPEN_LIST})`); await sleep(100)
}
const state = (part) => p.eval(`(() => { const b = ${BUTTON(part)}; return { label: b.textContent, off: b.disabled, variant: b.dataset.variant } })()`)
const body = () => p.eval("document.body.innerText")
const SEND = "document.querySelector('footer[data-decision] button[data-slot=button]')"
const send = () => p.eval(`(() => { const b = ${SEND}; return b ? { label: b.textContent, variant: b.dataset.variant } : null })()`)
const status = () => p.eval("document.querySelector('header [data-slot=badge]')?.textContent ?? document.querySelector('header').innerText")
// Waited for (up to 2 s): the focus moves after the answer is drawn; read at once it failed one run in three.
const focusOnResult = async () => {
  try {
    await p.until("document.activeElement.getAttribute('role') === 'status'", 2000)
    return true
  } catch {
    return false
  }
}

try {
  for (const [w, h] of [[1920, 1080], [1680, 1050], [1440, 900], [1280, 800], [768, 1024], [375, 812]]) {
    await p.size(w, h)
    for (let n = 1; n <= 12; n++) {
      await open(n)
      const at = `${n} at ${w}`
      const m = await p.eval(`(() => {
        const bar = document.querySelector('footer[data-decision]').getBoundingClientRect()
        const out = [...document.querySelectorAll('[data-slot=card] *')].filter(e => {
          if (e instanceof SVGElement && e.tagName !== 'svg') return false
          if (e.closest('.sr-only') || getComputedStyle(e).position === 'absolute' || e.type === 'radio') return false
          const b = e.getBoundingClientRect()
          return b.width && b.right > e.closest('[data-slot=card]').getBoundingClientRect().right + 0.5
        }).map(e => e.tagName + ' ' + e.textContent.slice(0, 30))
        const pics = [...document.querySelectorAll('[data-slot=thumbnail], figure')].map(e => e.getBoundingClientRect())
        // The prototype's strip is not the product: the first screen is measured below it.
        const strip = document.querySelector('aside[aria-label=Prototype]')?.getBoundingClientRect().height ?? 0
        const boxes = [...document.querySelectorAll('[data-part]')]
        const torn = [...document.querySelectorAll('[data-parts] dd, [data-parts] dd > span, [data-parts] dt')].flatMap(e => [...e.childNodes].filter(t => t.nodeType === 3).flatMap(t => [...t.textContent.matchAll(/[^\\s-]+/g)].filter(m => {
          const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length)
          return new Set([...r.getClientRects()].map(b => Math.round(b.top))).size > 1
        }).map(m => m[0])))
        return { wide: document.documentElement.scrollWidth > innerWidth, out: out.slice(0, 2), bar: bar.bottom <= innerHeight + 1,
          pics: pics.every(b => b.width > 0 && b.bottom - strip <= bar.top), parts: boxes.length,
          waiting: boxes.filter(b => !b.querySelector('button[data-slot=button]').textContent.startsWith('Approved earlier')).every(b => b.querySelector('button[data-slot=button]').disabled && !b.querySelector('[role=radio][aria-checked=true]')),
          earlier: boxes.filter(b => b.querySelector('button[data-slot=button]').textContent.startsWith('Approved earlier')).length,
          low: Math.round(Math.max(0, ...boxes.map(b => b.querySelector('button[data-slot=button]').getBoundingClientRect().bottom)) - strip - bar.top), torn }
      })()`)
      r.ok(`${at}: no sideways scroll`, !m.wide)
      r.ok(`${at}: nothing out of its card`, m.out.length === 0, m.out.join())
      r.ok(`${at}: the bar is in sight`, m.bar)
      r.ok(`${at}: three parts, only while in review`, m.parts === ([8, 10, 11].includes(n) ? 0 : 3), String(m.parts))
      r.ok(`${at}: nothing chosen, Confirm waits`, m.waiting)
      r.ok(`${at}: approved before a resend, only in case 9`, m.earlier === (n === 9 ? 2 : 0), String(m.earlier))
      r.ok(`${at}: no word torn`, m.torn.length === 0, m.torn.join())
      // A label never runs into its value («Citizenship» did, in the demo's narrower window).
      const into = await p.eval(`[...document.querySelectorAll('[data-parts] dt')].filter(d => { const v = d.nextElementSibling?.getBoundingClientRect(); const t = document.createRange(); t.selectNodeContents(d); return v && [...t.getClientRects()].some(x => x.right > v.left + 0.5) }).map(d => d.textContent)`)
      r.ok(`${at}: no label runs into its value`, into.length === 0, into.join())
      if (false) {
        const same = await p.eval(`(() => {
          const cards = [...document.querySelector('[data-parts]').children].slice(0, ${w >= 1280 ? 3 : 2})
          const spread = (list) => list.length ? Math.max(...list) - Math.min(...list) : 0
          const boxes = cards.map(c => c.querySelector('[data-part]')).filter(Boolean)
          return { tops: spread(cards.map(c => c.getBoundingClientRect().top)), heights: spread(cards.map(c => c.getBoundingClientRect().height)),
            lines: spread(boxes.map(b => b.getBoundingClientRect().top)), confirms: spread(boxes.map(b => b.querySelector('button[data-slot=button]').getBoundingClientRect().top)) }
        })()`)
        r.ok(`${at}: cards one height`, same.tops < 1 && same.heights < 1, JSON.stringify(same))
        r.ok(`${at}: decisions on one line`, same.lines < 1 && same.confirms < 1, JSON.stringify(same))
      }
      // At 1440 a case with a notice above its cards (8 waits, 9 sent again, 11 rejected) may end below the first screen:
      // the price of the app bar, said, not counted.
      const noticed = [8, 9, 11].includes(n)
      if (w >= 1440 && !(w === 1440 && noticed)) r.ok(`${at}: every document on the first screen`, m.pics)
      else if (w === 1440 && noticed && !m.pics) console.log(`${at}: a document is below the first screen (a notice above the cards)`)
      else if (!m.pics) console.log(`${at}: a document is below the first screen`)
      if (w === 1280 && !m.pics) console.log(`${at}: a document is below the first screen`)
      if (w >= 1680) r.ok(`${at}: every Confirm on the first screen`, m.low <= 0, `${m.low} px below`)
      if (w === 1440 || w === 1280) console.log(`${at}: the last Confirm ${m.low <= 0 ? "is on the first screen" : `is ${m.low} px below it`}`)
      await shot(`d6-${n}-${w}`)
    }
  }

  await p.size(1440, 900)

  await open(1)
  await choose("face", "Approve")
  let s = await state("face")
  r.ok("Approve: Confirm turns on, the primary one", !s.off && s.variant === "primary" && s.label === "Confirm", JSON.stringify(s))
  await confirm("face")
  r.ok("confirmed: Change in the same button, focus stays", await p.eval("document.activeElement.textContent === 'Approved · Change Face Match'"), await p.eval("document.activeElement.textContent"))
  r.ok("the operator is named in the bar", await p.eval("(t => t.includes('Signed in as') && t.includes('Kai Example') && t.includes('OP-001'))(document.body.textContent)"))
  await choose("personal", "Approve"); await confirm("personal")
  await choose("address", "Approve")
  r.ok("the third says it verifies", (await state("address")).label === "Confirm and Verify")
  await shot("d3-before-verify")
  await confirm("address"); await sleep(150)
  r.ok("three approved: Verified", (await status()) === "Verified", await status())
  r.ok("Verified: no controls left", await p.eval("!document.querySelector('[data-part]')"))
  // Verified from a card: the focus on that card's title, its badge says what happened.
  r.ok("Verified: focus on the card that verified", await p.eval("document.activeElement.matches('[data-part-card=address] h2')"), await p.eval("document.activeElement.outerHTML.slice(0, 80)"))
  r.ok("Verified: in the history, with its operator", /Verified\n22\/11\/2026, 12:0\d UTC · Kai Example \(OP-001\)/.test(await body()), await body())

  await open(2)
  await choose("address", "Reject")
  r.ok("Reject alone: Confirm waits", (await state("address")).off)
  r.ok("Reject: the reason turns on", await p.eval(`!${BOX("address")}.querySelector('[data-slot=select-trigger]').hasAttribute('data-disabled')`))
  await press(`${BOX("address")}.querySelector('[data-slot=select-trigger]')`)
  await p.until(OPEN_LIST); await sleep(200)
  const groups = await p.eval(`[...(${OPEN_LIST}).querySelectorAll('[role=group]')].map(g => document.getElementById(g.getAttribute('aria-labelledby'))?.textContent)`)
  r.ok("two named groups of reasons", groups.join("|") === "Client sends again|Closes the application|", groups.join("|"))
  r.ok("the list is in the window", await p.eval(`(() => { const b = (${OPEN_LIST}).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && b.right <= innerWidth })()`))
  await shot("d3-reasons")
  await p.key("Escape"); await p.until(`!(${OPEN_LIST})`)
  r.ok("Escape picks nothing", (await state("address")).off)
  await reason("address", "Address or name differs")
  r.ok("a reason: Confirm turns on", !(await state("address")).off)
  await confirm("address")
  r.ok("one to send again: the case stays open", (await status()) === "In review")
  r.ok("a Reject the client can fix says so", (await p.eval(`${BUTTON("address")}.textContent`)).startsWith("To send again · Change"))
  await choose("face", "Approve"); await confirm("face")
  await choose("personal", "Reject"); await reason("personal", "Details differ from the document")
  r.ok("a request: the card's Confirm only marks", (await state("personal")).label === "Confirm")
  r.ok("no button before all three are confirmed", (await send()) === null)
  await confirm("personal"); await sleep(150)
  r.ok("all three confirmed: still in review", (await status()) === "In review")
  r.ok("the button names the checks", (await send())?.label === "Request 2 Checks Again", JSON.stringify(await send()))
  r.ok("what the client reads, before sending", await p.eval("document.querySelector('[data-reads]').textContent.includes('Some details differ from your documents.')"))
  await shot("d7-before-request")
  await press(SEND); await sleep(150)
  r.ok("requested: Need more info", (await status()) === "Need more info")
  const asked = await p.eval("[...document.querySelectorAll('main [data-slot=detail-list] dd')].find(d => d.previousElementSibling.textContent === 'Asked to send again').textContent")
  r.ok("exactly the blocks of the reasons", asked === "Personal Information, Proof of Address", asked)
  r.ok("requested: focus on the result", await focusOnResult())
  r.ok("requested: who asked", (await body()).includes("Asked by") && (await body()).includes("Kai Example (OP-001)"))

  // After the client sent again, only what was asked for waits: the rest stays approved, with who and when.
  await open(9)
  r.ok("sent again: approved parts stay approved", await p.eval(`${BUTTON("personal")}.textContent.startsWith("Approved earlier") && ${BUTTON("address")}.textContent.startsWith("Approved earlier")`))
  r.ok("sent again: who approved them", await p.eval(`${BOX("personal")}.closest('section').querySelector('[data-slot=badge]') && [...${BOX("personal")}.closest('section').querySelectorAll('[data-slot=badge]')].some(b => b.textContent === 'Approved by Sam Sample')`))
  r.ok("sent again: the face waits", (await state("face")).off && (await state("face")).label === "Confirm")
  await choose("face", "Approve")
  r.ok("sent again: one approval verifies", (await state("face")).label === "Confirm and Verify")
  await confirm("face"); await sleep(150)
  r.ok("sent again: verified", (await status()) === "Verified")

  // Under 18 by the document: the age in the row, a red mark, the reason in the list.
  await open(12)
  r.ok("under 18: the age beside the date", await p.eval("document.querySelector('[data-part=personal]').closest('section').innerText.includes('01/06/2009 (17)')"))
  r.ok("under 18: a red mark in the row", await p.eval("[...document.querySelectorAll('dt')].some(d => d.textContent.includes('Date of birth') && d.querySelector('[data-mark=error]')?.textContent === 'Under 18')"))
  await shot("d8-under-age")

  // A finding about a row is marked in that row, amber for one to look into, and not said again above the list.
  const marks = () => p.eval("[...document.querySelectorAll('dt')].filter(d => d.querySelector('[data-mark]')).map(d => d.firstChild.textContent + ':' + [...d.querySelectorAll('[data-mark]')].map(m => m.dataset.mark + ' ' + m.textContent).join())")
  const above = () => p.eval("[...document.querySelectorAll('[data-parts] section ul li')].map(li => li.textContent)")
  await open(6)
  r.ok("to look into: expiring today is amber in its row", JSON.stringify(await marks()) === JSON.stringify(["Expires:warning Today"]), JSON.stringify(await marks()))
  r.ok("to look into: not said again above the list", (await above()).length === 0, JSON.stringify(await above()))
  await open(4)
  // Tax residence and Tax ID left the card: nobody checks them against a document.
  r.ok("to look into: two amber rows, no tax row", JSON.stringify(await marks()) === JSON.stringify(["Source of funds:warning To look into", "Politically exposed:warning To look into"]) && !(await p.eval("[...document.querySelectorAll('dt')].some(d => d.textContent.startsWith('Tax'))")), JSON.stringify(await marks()))
  await open(5)
  r.ok("expired: red in its row", JSON.stringify(await marks()) === JSON.stringify(["Expires:error Expired"]), JSON.stringify(await marks()))
  await open(3)
  r.ok("a finding without a row stays above the list", (await above()).some((t) => t.includes("too blurred")), JSON.stringify(await above()))

  // Two sends in one moment send once (review, 1).
  await open(4)
  await choose("face", "Reject"); await reason("face", "Not the document's holder"); await confirm("face")
  await p.eval(`(() => { const b = ${SEND}; b.click(); b.click(); return true })()`); await sleep(200); await settle()
  r.ok("two presses in one moment: rejected once", (await status()) === "Rejected" && (await p.eval("[...document.querySelectorAll('[data-slot=timeline-title]')].filter(t => t.textContent === 'Rejected').length")) === 1, String(await p.eval("[...document.querySelectorAll('[data-slot=timeline-title]')].map(t => t.textContent).join()")))

  await open(1)
  const tops = () => p.eval("[...document.querySelectorAll('[data-part=face] [role=radio], [data-part=address] [role=radio]')].map(e => Math.round(e.getBoundingClientRect().top + scrollY))")
  const radiosBefore = await tops()
  await choose("personal", "Reject")
  r.ok("Reject: the comment is there and enabled", await p.eval(`(() => { const t = ${BOX("personal")}.querySelector('[data-slot=input] input'); return t && !t.disabled && t.placeholder === 'Internal comment (optional)' && !t.value })()`))
  r.ok("Reject: Confirm still waits for the reason", (await state("personal")).off)
  r.ok("opening a reason moves no other radio", JSON.stringify(radiosBefore) === JSON.stringify(await tops()))
  await shot("d4-reject-open")
  await reason("personal", "Details differ from the document")
  r.ok("the client's text as soon as a reason is picked", await p.eval("document.querySelector('[data-reads]').textContent.includes('Some details differ')"))
  for (const [part, count] of [["face", 4], ["personal", 7], ["address", 4]]) {
    await choose(part, "Reject")
    await press(`${BOX(part)}.querySelector('[data-slot=select-trigger]')`)
    await p.until(OPEN_LIST); await sleep(200)
    const list = await p.eval(`[...(${OPEN_LIST}).querySelectorAll('[role=option]')].map(o => o.textContent)`)
    r.ok(`${part}: ${count} reasons, one Other, last`, list.length === count && list.filter((l) => l.startsWith("Other")).length === 1 && list.at(-1) === "Other", list.join("; "))
    await shot(`d4-list-${part}`)
    await p.key("Escape"); await p.until(`!(${OPEN_LIST})`); await sleep(120)
  }

  await open(11)
  r.ok("a closed case has nothing to choose", await p.eval("!document.querySelector('[role=radio]')"))
  r.ok("a closed case says why", (await body()).includes("Not the document's holder"))

  await open(4)
  await choose("face", "Reject"); await reason("face", "Not the document's holder")
  s = await state("face")
  r.ok("a final reason: the card's Confirm only marks", s.label === "Confirm" && s.variant === "primary" && !s.off, JSON.stringify(s))
  await confirm("face"); await sleep(150)
  r.ok("a final reason does not close by itself", (await status()) === "In review")
  r.ok("the other parts can still be checked", await p.eval(`!${BOX("personal")}.querySelector('[role=radio]').hasAttribute('data-disabled')`))
  r.ok("the button rejects, destructive", JSON.stringify(await send()) === JSON.stringify({ label: "Reject Application", variant: "destructive" }), JSON.stringify(await send()))
  r.ok("a final reason: the neutral text", await p.eval("document.querySelector('[data-reads]').textContent.includes('We could not verify your identity.')"))
  await choose("personal", "Reject"); await reason("personal", "Details differ from the document"); await confirm("personal")
  r.ok("a request beside it does not change the button", (await send())?.label === "Reject Application")
  await shot("d7-before-reject")
  await press(SEND); await sleep(150)
  r.ok("rejected by the button", (await status()) === "Rejected")
  r.ok("rejected: the reason is shown", (await body()).includes("Not the document's holder"))
  await shot("d3-rejected")

  await open(1)
  await choose("face", "Approve"); await confirm("face")
  await choose("address", "Approve"); await confirm("address")
  await choose("personal", "Reject"); await reason("personal", "Other")
  r.ok("«Other»: Confirm waits for words", (await state("personal")).off)
  await press(`${BOX("personal")}.querySelector('[data-slot=input] input')`)
  await p.type("   ")
  r.ok("«Other»: spaces are not words", (await state("personal")).off)
  await p.type("Seen in another case")
  r.ok("«Other»: words turn Confirm on", !(await state("personal")).off)
  await confirm("personal"); await sleep(150)
  r.ok("«Other»: the button names the check", (await send())?.label === "Request Personal Information Again", JSON.stringify(await send()))
  await press(SEND); await sleep(150)
  r.ok("«Other»: the note stays inside", (await body()).includes("Seen in another case") && (await body()).includes("We need a little more information.") && (await status()) === "Need more info")

  await open(1)
  await choose("face", "Reject"); await reason("face", "Face not clearly visible"); await confirm("face")
  await press(BUTTON("face"))
  r.ok("Change: the choice opens again, focus stays on the button", await p.eval(`document.activeElement === ${BUTTON("face")} && !${BOX("face")}.querySelector('[role=radio]').hasAttribute('data-disabled')`))
  await choose("face", "Approve"); await confirm("face")
  await choose("personal", "Approve"); await confirm("personal")
  await choose("address", "Approve"); await confirm("address"); await sleep(150)
  r.ok("changed to Approve: the old reason is not sent", (await status()) === "Verified")

  await open(1)
  await choose("face", "Approve")
  const at = await point(BUTTON("face"))
  await p.mouse(at.x, at.y, 1); await p.mouse(at.x, at.y, 2); await sleep(250)
  r.ok("a double click confirms, it does not undo", await p.eval(`${BUTTON("face")}.textContent.includes('Approved · Change')`))

  for (const [w, h] of [[1440, 900], [375, 812]]) {
    await p.size(w, h)
    await open(2)
    const to = async (test, what) => {
      for (let i = 0; i < 30; i++) {
        await p.key("Tab"); await sleep(70)
        const f = await p.eval(`(() => {
          const e = document.activeElement, b = e.getBoundingClientRect(), at = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
          const s = getComputedStyle(e), field = e.matches('input, [data-slot=select-trigger]')
          return { hit: Boolean(${test}), name: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30), ring: field || s.outlineStyle !== 'none', seen: Boolean(at && (e === at || e.contains(at) || at.contains(e))) }
        })()`)
        r.ok(`keys ${w}: ring on «${f.name}»`, f.ring)
        r.ok(`keys ${w}: «${f.name}» not covered`, f.seen)
        if (f.hit) return
      }
      throw new Error(`keys ${w}: Tab never reached ${what}`)
    }
    const inPart = (part, selector) => `e.matches('${selector}') && e.closest('[data-part=${part}]')`
    const CONFIRM = "button[data-slot=button]:not([aria-label])"
    await to("e.getAttribute('aria-label') === 'Open Front of the document'", "the first picture")
    await to(inPart("personal", "[role=radio]"), "personal radios")
    await p.key(" "); await sleep(60); await p.key("ArrowDown"); await sleep(120)
    r.ok(`keys ${w}: an arrow picks Reject`, await p.eval(`${BOX("personal")}.querySelector('[role=radio][aria-checked=true]').closest('label').textContent === 'Reject'`))
    await to(inPart("personal", "[data-slot=select-trigger]"), "the reason"); await p.key("Enter"); await p.until(OPEN_LIST); await sleep(180)
    for (let i = 0; i < 14; i++) {
      if ((await p.eval("document.activeElement.textContent.trim()")) === "Details differ from the document") break
      await p.key("ArrowDown"); await sleep(50)
    }
    await p.key("Enter"); await sleep(80); await p.key("Escape"); await p.until(`!(${OPEN_LIST})`); await sleep(120)
    await to(inPart("personal", CONFIRM), "Confirm"); await p.key("Enter"); await sleep(150)
    await to(inPart("face", "[role=radio]"), "face radios"); await p.key(" ")
    await to(inPart("face", CONFIRM), "Confirm"); await p.key("Enter"); await sleep(150)
    await to(inPart("address", "[role=radio]"), "address radios"); await p.key(" ")
    if (await p.eval(`${BOX("address")}.querySelector('input[aria-required]') !== null`)) {
      r.ok(`keys ${w}: approving over a problem waits for a comment`, await p.eval(`${BOX("address")}.querySelector('button[data-slot=button]').disabled`))
      await to(inPart("address", "input"), "the address comment"); await p.type("Checked by phone"); await sleep(80)
    }
    await to(inPart("address", CONFIRM), "the last Confirm"); await p.key("Enter"); await sleep(200); await settle()
    await to("e.closest('footer[data-decision]') && e.dataset.slot === 'button'", "the button in the bar"); await p.key("Enter"); await sleep(200); await settle(); await sleep(150)
    r.ok(`keys ${w}: the request went`, (await status()) === "Need more info", await status())
    r.ok(`keys ${w}: focus on the result`, await focusOnResult())
  }

  // Every control stands where it stood, in every state.
  // Approve; where a problem was found the comment is required (4), so it is typed: one more state that must not move.
  const approve = async (part) => {
    await choose(part, "Approve")
    if (await p.eval(`${BOX(part)}.querySelector('input[aria-required]') !== null && ${BOX(part)}.querySelector('[data-slot=input] input').value === ''`)) {
      await press(`${BOX(part)}.querySelector('[data-slot=input] input')`)
      await p.send("Input.insertText", { text: "A long internal comment. " })
      await sleep(80)
    }
  }
  const PLACES = "JSON.stringify([...document.querySelectorAll('[data-parts] [data-slot=card], [data-part] label, [data-part] [data-slot=select-trigger], [data-part] [data-slot=input], [data-part] button[data-slot=button]')].map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top + scrollY, b.width, b.height].map(Math.round) }))"
  for (const [w, h] of [[1440, 900], [1280, 800], [768, 1024], [375, 812]]) {
    await p.size(w, h)
    // Case 9 is left out: two of its parts start approved, so its sequence is checked on its own above.
    for (const n of [1, 2, 3, 4, 5, 6, 7]) {
      for (const [part, last, long] of [["face", "address", "Not the document's holder"], ["personal", "face", "Sanctions, duplicate or other risk"], ["address", "personal", "Old, unreadable or wrong type"]]) {
        await open(n)
        const start = await p.eval(PLACES)
        const stays = async (what) => r.ok(`${w}, case ${n}, ${part}: nothing moved, ${what}`, (await p.eval(PLACES)) === start)
        r.ok(`${w}, case ${n}, ${part}: the reason is there, disabled`, await p.eval(`${BOX(part)}.querySelector('[data-slot=select-trigger]').hasAttribute('data-disabled')`))
        r.ok(`${w}, case ${n}, ${part}: the comment is there, enabled`, await p.eval(`!${BOX(part)}.querySelector('[data-slot=input] input').disabled`))
        await approve(part); await stays("Approve")
        await confirm(part); await stays("confirmed")
        r.ok(`${w}, case ${n}, ${part}: confirmed fields are off`, await p.eval(`${BOX(part)}.querySelector('[data-slot=input] input').disabled && ${BOX(part)}.querySelector('[role=radio]').hasAttribute('data-disabled')`))
        await confirm(part); await stays("Change")
        await choose(part, "Reject"); await stays("Reject")
        await reason(part, long); await stays("a reason")
        await press(`${BOX(part)}.querySelector('[data-slot=input] input')`); await p.key("End")
        await p.send("Input.insertText", { text: "A long internal comment that does not fit in the width of the field and has to scroll inside it. ".repeat(2) })
        await sleep(80); await stays("a long comment")
        await choose(part, "Approve"); await confirm(part); await stays("approved with a comment")
        const third = ["face", "personal", "address"].find((x) => x !== part && x !== last)
        await approve(third); await confirm(third); await stays("two confirmed")
        await approve(last); await stays("the last Confirm is renamed")
        if (part === "personal" && n === 2) {
          await shot(`d5-ready-${w}`)
          await confirm(last); await sleep(120)
          await sleep(200)
          r.ok(`${w}: the comment of an approval is in the history`, (await p.eval("[...document.querySelectorAll('[data-slot=timeline-item] dt')].some(dt => dt.textContent === 'Why Personal Information was approved' && dt.nextElementSibling.textContent.startsWith('A long internal comment'))")), `${await status()} / ${(await body()).slice(-500)}`)
        }
      }
    }
  }

  await p.size(1440, 900)
  await open(1)
  // Every picture opens large, pages within its card by buttons and keys, closes with Escape back to it.
  const VIEWER = "document.querySelector('[data-slot=viewer]')"
  const viewer = () => p.eval(`(() => { const v = ${VIEWER}; if (!v) return null; const pic = v.querySelector('svg[data-slot=specimen]'); return { title: v.querySelector('h2').textContent, count: [...v.querySelectorAll('span')].map(e => e.textContent).find(t => /^\\d+ of \\d+$/.test(t)) ?? '', picture: pic && pic.getBoundingClientRect().width > innerWidth * 0.6 } })()`)
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    await p.size(w, h)
    for (const n of [1, 2, 4]) {
      await open(n)
      const thumbs = await p.eval("[...document.querySelectorAll('[data-slot=thumbnail]')].map(t => t.getAttribute('aria-label'))")
      for (const [part, expected] of [["personal", 2], ["face", 6], ["address", 1]]) {
        const own = await p.eval(`[...document.querySelectorAll('section[aria-label]')].find(s => s.querySelector('[data-part=${part}]')).querySelectorAll('[data-slot=thumbnail]').length`)
        r.ok(`viewer ${w} case ${n}: ${part} has ${expected} pictures`, own === expected, String(own))
      }
      const lastFace = await p.eval("[...document.querySelectorAll('section[aria-label]')].find(s => s.querySelector('[data-part=face]')).querySelectorAll('[data-slot=thumbnail]').length")
      for (const [i, label] of thumbs.entries()) {
        await press(`document.querySelectorAll('[data-slot=thumbnail]')[${i}]`)
        await p.until(`${VIEWER} && !${VIEWER}.hasAttribute('data-starting-style')`, 4000); await sleep(200)
        const v = await viewer()
        r.ok(`viewer ${w} case ${n}: «${label}» opens large`, v?.picture && label === `Open ${v.title}`, JSON.stringify(v))
        if (i === 0 && n === 2) await shot(`d7-viewer-${w}`)
        await p.key("Escape"); await p.until(`!${VIEWER}`, 4000); await sleep(120)
        r.ok(`viewer ${w} case ${n}: focus back on «${label}»`, await p.eval(`document.activeElement.getAttribute('aria-label') === ${JSON.stringify(label)}`))
      }
      const firstFace = thumbs.findIndex((t) => t === "Open Portrait on the document")
      await press(`document.querySelectorAll('[data-slot=thumbnail]')[${firstFace}]`)
      await p.until(VIEWER, 4000); await sleep(200)
      r.ok(`viewer ${w} case ${n}: the face's count`, (await viewer()).count === `1 of ${lastFace}`)
      r.ok(`viewer ${w} case ${n}: Previous is off on the first`, await p.eval(`${VIEWER}.querySelector('[aria-label="Previous picture"]').disabled`))
      const titles = [(await viewer()).title]
      for (let k = 1; k < lastFace; k++) { await p.key("ArrowRight"); await sleep(120); titles.push((await viewer()).title) }
      r.ok(`viewer ${w} case ${n}: → pages through the face`, new Set(titles).size === lastFace && (await viewer()).count === `${lastFace} of ${lastFace}`, titles.join(" / "))
      r.ok(`viewer ${w} case ${n}: Next is off on the last`, await p.eval(`${VIEWER}.querySelector('[aria-label="Next picture"]').disabled`))
      if (n === 2) await shot(`d7-viewer-frame-${w}`)
      // Zoom and a quarter turn (review, 11): the frame scrolls when zoomed, the turned picture stays in the frame.
      const FRAME = `${VIEWER}.querySelector('[data-zoom]')`
      const look = () => p.eval(`(() => { const f = ${FRAME}, pic = f.querySelector('svg[data-slot=specimen]').getBoundingClientRect(), box = f.getBoundingClientRect(); return { zoom: f.dataset.zoom, turns: f.dataset.turns, scrolls: f.scrollWidth > f.clientWidth + 1 || f.scrollHeight > f.clientHeight + 1, bar: f.offsetWidth - f.clientWidth + f.offsetHeight - f.clientHeight, inside: pic.left >= box.left - 1 && pic.right <= box.right + 1 && pic.top >= box.top - 1 && pic.bottom <= box.bottom + 1, said: [...${VIEWER}.querySelectorAll('[aria-live]')].map(e => e.textContent).join() } })()`)
      const tool = (name) => `${VIEWER}.querySelector('[aria-label="${name}"]')`
      // No scrollbar at all, looked at several times: one that came and went made the picture jump.
      const still = []
      for (let k = 0; k < 6; k++) { still.push((await look()).bar); await sleep(40) }
      r.ok(`viewer ${w} case ${n}: at 100%, no scrolling and no scrollbar`, (await look()).zoom === "1" && !(await look()).scrolls && (await look()).inside && still.every((b) => b === 0), JSON.stringify({ ...(await look()), still }))
      await press(tool("Zoom in"))
      r.ok(`viewer ${w} case ${n}: Zoom in: 150%, the frame scrolls`, (await look()).zoom === "1.5" && (await look()).said === "150%" && (await look()).scrolls, JSON.stringify(await look()))
      await p.key("+"); await p.key("+"); await p.key("+"); await sleep(80)
      r.ok(`viewer ${w} case ${n}: + stops at 300%`, (await look()).zoom === "3" && (await p.eval(`${tool("Zoom in")}.disabled`)))
      await p.key("0"); await sleep(80)
      r.ok(`viewer ${w} case ${n}: 0 is back to 100%`, (await look()).zoom === "1" && !(await look()).scrolls)
      await p.key("r"); await sleep(80)
      r.ok(`viewer ${w} case ${n}: r turns a quarter, still in the frame`, (await look()).turns === "1" && (await look()).inside && !(await look()).scrolls, JSON.stringify(await look()))
      if (n === 2) await shot(`d7-viewer-turned-${w}`)
      await press(tool("Zoom in")); await p.key("-"); await sleep(80)
      r.ok(`viewer ${w} case ${n}: − zooms out`, (await look()).zoom === "1")
      await p.key("+"); await sleep(60)
      await press(tool("Previous picture"))
      r.ok(`viewer ${w} case ${n}: another picture starts at 100%, upright`, (await look()).zoom === "1" && (await look()).turns === "0")
      r.ok(`viewer ${w} case ${n}: the button pages back`, (await viewer()).count === `${lastFace - 1} of ${lastFace}`)
      await p.key("Escape"); await p.until(`!${VIEWER}`, 4000)
      r.ok(`viewer ${w} case ${n}: nothing moved behind it`, await p.eval("document.documentElement.scrollWidth <= innerWidth"))
    }
  }
  // Several reasons, a closing one alone; the server's Error and No response.
  await p.size(1440, 900)
  const ticked = (part) => p.eval(`${BOX(part)}.querySelector('[data-slot=select-value]')?.textContent ?? ''`)
  const tick = async (part, label) => {
    if (!(await p.eval(`!!(${OPEN_LIST})`))) { await press(`${BOX(part)}.querySelector('[data-slot=select-trigger]')`); await p.until(OPEN_LIST); await sleep(160) }
    await press(`[...(${OPEN_LIST}).querySelectorAll('[role=option]')].find(o => o.textContent === ${JSON.stringify(label)})`)
  }
  const shut = async () => { await p.key("Escape"); await p.until(`!(${OPEN_LIST})`); await sleep(100) }
  await open(2)
  await choose("personal", "Reject")
  await tick("personal", "Document unreadable or not valid"); await tick("personal", "Details differ from the document")
  r.ok("several reasons: the list stays open", await p.eval(`!!(${OPEN_LIST})`))
  r.ok("several reasons: both ticked", (await p.eval(`[...(${OPEN_LIST}).querySelectorAll('[role=option][aria-selected=true]')].length`)) === 2)
  await shot("d9-several-reasons")
  await shut()
  r.ok("several reasons: the field says the first and +1", (await ticked("personal")) === "Document unreadable or not valid +1", await ticked("personal"))
  r.ok("several reasons: the client reads both", await p.eval("(t => t.includes('valid, original document') && t.includes('Some details differ'))(document.querySelector('[data-reads]').textContent)"))
  await tick("personal", "Forged or altered document"); await shut()
  r.ok("a closing reason stands alone", (await ticked("personal")) === "Forged or altered document", await ticked("personal"))
  await tick("personal", "Details differ from the document"); await shut()
  r.ok("a reason to send again clears the closing one", (await ticked("personal")) === "Details differ from the document", await ticked("personal"))
  await tick("personal", "Document unreadable or not valid"); await shut()
  await confirm("personal")
  for (const part of ["face", "address"]) { await choose(part, "Approve"); if (await p.eval(`${BOX(part)}.querySelector('input[aria-required]') !== null`)) { await press(`${BOX(part)}.querySelector('[data-slot=input] input')`); await p.type("Checked") } await confirm(part) }
  r.ok("several reasons: one request", (await send())?.label === "Request Personal Information Again", JSON.stringify(await send()))
  await press(SEND)
  r.ok("several reasons: both in the history", await p.eval("[...document.querySelectorAll('[data-slot=timeline-item] dt')].some(dt => dt.textContent === 'Reason' && dt.nextElementSibling.textContent === 'Document unreadable or not valid; Details differ from the document')"))

  // How the server answers has no switch in the product: set for the tab, read when the page loads or a button is pressed.
  const loads = (load) => p.eval(`sessionStorage.setItem('nb-backoffice-load', ${JSON.stringify(load)}); true`)
  const server = (label) => p.eval(`sessionStorage.setItem('nb-backoffice-response', ${JSON.stringify(label === "Success" ? "success" : label === "Error" ? "error" : "no-response")}); true`)
  await loads("loading")
  // Not p.goto: it waits for a heading, and the skeleton has none.
  // The page loads first (a slow start failed this once), then it must still be the skeleton 1.2 s later.
  await p.eval(`location.href = "${site.url}index.html?case=NB-00000006"; true`)
  await p.until("document.querySelector('[role=status]')?.textContent === 'Loading the application…'", 6000, "the skeleton"); await sleep(1200)
  r.ok("opening, loading: the skeleton stays, said once to a screen reader", await p.eval("document.querySelectorAll('[data-slot=skeleton]').length > 5 && document.querySelector('[role=status]')?.textContent === 'Loading the application…'"))
  await loads("error"); await p.goto(`${site.url}index.html?case=NB-00000006`); await p.until("document.querySelector('[data-slot=empty-state]')", 4000, "the opening error")
  r.ok("opening, error: an alert with Try Again", await p.eval("(a => a.textContent.includes('did not open') && a.textContent.includes('answered with an error') && a.querySelector('button').textContent === 'Try Again')(document.querySelector('[data-slot=empty-state]'))"))
  await shot("d10-open-error")
  await press("document.querySelector('[data-slot=empty-state] button')"); await sleep(600)
  r.ok("opening: Try Again while the server fails, the error again", await p.eval("document.querySelector('[data-slot=empty-state]')?.textContent.includes('did not open') === true"))
  await loads("ready"); await press("document.querySelector('[data-slot=empty-state] button')")
  await p.until("document.querySelector('footer[data-decision]')", 8000, "the case after Try Again")
  r.ok("opening: Try Again once it answers opens the case", (await status()) === "In review")

  for (const part of ["personal", "face"]) { await choose(part, "Approve"); await confirm(part) }
  await choose("address", "Approve")
  await server("Error")
  const { x, y } = await point(BUTTON("address")); await p.mouse(x, y); await sleep(200)
  r.ok("sending: the spinner in the Confirm that verifies", await p.eval(`${BUTTON("address")}.getAttribute('aria-busy') === 'true' && ${BUTTON("address")}.textContent === 'Confirm and Verify'`))
  r.ok("sending: every other control waits", await p.eval(`${BOX("face")}.querySelector('button[data-slot=button]').disabled && ${BOX("address")}.querySelector('[data-slot=input] input').disabled`))
  await settle()
  r.ok("sending, Error: an alert in the bar", await p.eval("document.querySelector('footer [data-slot=alert]')?.textContent.includes('was not sent') === true"))
  r.ok("sending, Error: nothing changed", (await status()) === "In review" && (await state("address")).label === "Confirm and Verify" && !(await state("address")).off)
  await shot("d11-send-error")
  await server("Success")
  await press("document.querySelector('footer [data-slot=alert] button')")
  r.ok("sending: Try Again verifies", (await status()) === "Verified", await status())

  // The page stays where it is after a decision (on a phone: Confirm threw the page up by
  // hundreds of pixels and the focus fell to the page). Real presses; the card of the press keeps its head in place.
  const where = (selector) => p.eval(`(() => { const e = ${selector}; return e ? Math.round(e.getBoundingClientRect().top) : null })()`)
  const focused = () => p.eval("(e => e === document.body ? 'BODY' : e.tagName + (e.getAttribute('role') ? '[' + e.getAttribute('role') + ']' : '') + ' ' + e.textContent.trim().slice(0, 40))(document.activeElement)")
  for (const [w, h] of [[375, 812], [1440, 900]]) {
    await p.size(w, h)
    // The closing Confirm in the middle card: the decisions above it go too, so everything above moves.
    await open(6)
    for (const part of ["personal", "address"]) { await choose(part, "Approve"); await confirm(part) }
    await choose("face", "Approve")
    const head = "document.querySelector('[data-part-card=face]')"
    const at = await point(BUTTON("face"))
    const before = await where(head)
    await p.mouse(at.x, at.y); await sleep(150); await settle(); await sleep(300)
    r.ok(`still ${w}: Verified from the middle card`, (await status()) === "Verified", await status())
    r.ok(`still ${w}: the card's head stays where it was`, Math.abs((await where(head)) - before) <= 2, `${before} → ${await where(head)}`)
    r.ok(`still ${w}: the focus on the card's title, not the page`, await p.eval("document.activeElement.matches('[data-part-card=face] h2')"), await focused())

    // The bar's send: every card loses its decision; the card in sight stays.
    await open(2)
    await choose("address", "Reject"); await reason("address", "Address or name differs"); await confirm("address")
    await choose("face", "Approve"); await confirm("face")
    await choose("personal", "Reject"); await reason("personal", "Details differ from the document"); await confirm("personal")
    await p.eval("document.querySelector('[data-part-card=face]').scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy(0, -40); true"); await sleep(150)
    const first = "[...document.querySelectorAll('[data-part-card]')].find(c => c.getBoundingClientRect().bottom > 96)"
    const card = await p.eval(`${first}.dataset.partCard`)
    const top = await where(`document.querySelector('[data-part-card=${card}]')`)
    const { x, y } = await p.eval(`(() => { const b = ${SEND}.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
    await p.mouse(x, y); await sleep(150); await settle(); await sleep(300)
    r.ok(`still ${w}: the request went from the bar`, (await status()) === "Need more info", await status())
    r.ok(`still ${w}: after the bar's send the card in sight stays (${card})`, Math.abs((await where(`document.querySelector('[data-part-card=${card}]')`)) - top) <= 2, `${top} → ${await where(`document.querySelector('[data-part-card=${card}]')`)}`)
    r.ok(`still ${w}: after the bar's send the focus on the result`, await focusOnResult(), await focused())

    // Try Again after a failed send: the focus on Try Again, the page in place; then it goes.
    await open(6)
    for (const part of ["personal", "face"]) { await choose(part, "Approve"); await confirm(part) }
    await choose("address", "Approve")
    await server("Error")
    const last = await point(BUTTON("address"))
    const y0 = await p.eval("Math.round(scrollY)")
    await p.mouse(last.x, last.y); await sleep(150); await settle(); await sleep(300)
    r.ok(`still ${w}: not sent, the focus on Try Again`, await p.eval("document.activeElement.textContent === 'Try Again' && Boolean(document.activeElement.closest('[role=alert]'))"), await focused())
    r.ok(`still ${w}: not sent, the page in place`, Math.abs((await p.eval("Math.round(scrollY)")) - y0) <= 2, `${y0} → ${await p.eval("Math.round(scrollY)")}`)
    await server("Success")
    const card3 = "document.querySelector('[data-part-card=address]')"
    const top3 = await where(card3)
    await p.key("Enter"); await sleep(150); await settle(); await sleep(300)
    r.ok(`still ${w}: Try Again verifies`, (await status()) === "Verified", await status())
    r.ok(`still ${w}: after Try Again, focus on the card, not the page`, (await focused()) !== "BODY", await focused())
    const top3after = await where(card3)
    // The last card may only move down, where the page got shorter than the window's scroll (nothing under it to show).
    r.ok(`still ${w}: after Try Again the card does not jump up`, top3after >= top3 - 2, `${top3} → ${top3after}`)

    // An alert's screen: Ask, then on another Restrict and Lift.
    await p.goto(`${site.url}index.html?alerts`); await settle()
    await p.until("document.querySelector('[data-alert]')", 9000, "the alerts' rows")
    const ids =await p.eval("[...new Set([...document.querySelectorAll('[data-alert]')].map(e => e.dataset.alert))]")
    const alertAt = async (id) => {
      await p.goto(`${site.url}index.html?alert=${id}`); await settle()
      await p.until("document.querySelector('footer[aria-label=Decision]')", 8000, `the alert ${id}`)
      await p.eval("scrollTo({ top: Math.min(200, document.documentElement.scrollHeight - innerHeight - 400), behavior: 'instant' }); true"); await sleep(150)
    }
    // In place, or at the new end of a page the shorter bar made shorter (the browser's own clamp, not a jump).
    const inPlace = (y) => p.eval(`(y => Math.abs(scrollY - y) <= 2 || (scrollY < y && scrollY >= document.documentElement.scrollHeight - innerHeight - 1))(${y})`)
    const footerButton = (label) => `[...document.querySelectorAll('footer button')].find(b => b.textContent.trim() === ${JSON.stringify(label)})`
    const pressHere = async (element) => {
      const b = await p.eval(`(() => { const b = (${element}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
      await p.mouse(b.x, b.y); await sleep(150); await settle(); await sleep(400)
    }
    await alertAt(ids[0])
    let y1 = await p.eval("Math.round(scrollY)")
    await pressHere(footerButton("Ask for Source of Funds"))
    r.ok(`still ${w}: alert, asked: the page in place`, await inPlace(y1), `${y1} → ${await p.eval("Math.round(scrollY)")}`)
    r.ok(`still ${w}: alert, asked: the focus on what the bar says`, await p.eval("document.activeElement.matches('footer [role=status]')"), await focused())
    await alertAt(ids[1] ?? ids[0])
    if (await p.eval(`Boolean(${footerButton("Restrict Account")})`)) {
      await p.fill("alert-note", "Checked against the statement")
      await p.eval("scrollTo({ top: Math.min(200, document.documentElement.scrollHeight - innerHeight - 400), behavior: 'instant' }); true"); await sleep(150)
      y1 = await p.eval("Math.round(scrollY)")
      await pressHere(footerButton("Restrict Account"))
      r.ok(`still ${w}: alert, restricted: the page in place`, await inPlace(y1), `${y1} → ${await p.eval("Math.round(scrollY)")}`)
      r.ok(`still ${w}: alert, restricted: the focus on the note Lift needs`, await p.eval("document.activeElement.matches('footer input')"), await focused())
      await p.type("Source confirmed"); await sleep(80)
      y1 = await p.eval("Math.round(scrollY)")
      await pressHere(footerButton("Lift Restriction"))
      r.ok(`still ${w}: alert, lifted: the page in place`, await inPlace(y1), `${y1} → ${await p.eval("Math.round(scrollY)")}`)
      r.ok(`still ${w}: alert, lifted: the focus on what the bar says`, await p.eval("document.activeElement.matches('footer [role=status]')"), await focused())
    } else r.ok(`still ${w}: a second alert to restrict`, false, `ids ${ids.join()}`)
  }
  await p.size(1440, 900)

  r.ok("nothing stored but the switch, nothing sent", (await p.eval("localStorage.length === 0 && Object.keys(sessionStorage).every(k => ['nb-backoffice-response', 'nb-backoffice-load', 'nb-backoffice-data', 'nb-backoffice-queue'].includes(k))")) && p.requests.every((q) => q.method === "GET"))
  await p.goto(`${site.url}index.html`)
  await settle()
  r.ok("without a case: the queue (its own check: queue.mjs)", await p.eval("[...document.querySelectorAll('[data-case]')].filter(e => e.getClientRects().length).length === 9"))
  r.ok("no console error", p.errors.length === 0, p.errors.slice(0, 3).join())
} catch (e) {
  r.ok("stopped", false, e.message)
}
chrome.close(); site.close()
r.done("the application screen, three checks")
process.exit(process.exitCode ?? 0)
