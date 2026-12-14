/*
 * The README's pictures (shots.mjs): each walk reaches its frames on the live product with real mouse and key events,
 * as the browser checks do, and `shoot(file, alt)` takes one, named as it is in docs/images. Synthetic data only: the
 * prototype's own examples and Fill This Screen.
 */
import { sleep } from "../check/lib.mjs"

/* ---------- the client, on a phone ---------- */

const fill = (p) => p.panel("Fill This Screen")
const jump = async (p, to, title) => { await p.panel(to); await p.screen(title) }
// The bar is icons only: its buttons are named by aria-label.
async function tapNav(p, label, title) {
  const at = await p.eval(`(b => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })([...document.querySelectorAll('nav[aria-label=Main] button')].find(b => b.getAttribute('aria-label') === ${JSON.stringify(label)}))`)
  await p.mouse(at.x, at.y)
  await p.screen(title)
}

/* ---------- the demo and the back-office ---------- */

const FRAME = "document.querySelector('iframe').contentDocument"
const settle = (p) => p.until("!document.querySelector('[aria-busy=true]')", 10000, "nothing busy")
/** Presses an element of the page (`top`) or of the demo's phone (`phone`): the phone's rect through the frame's scale. */
async function press(p, where, element) {
  const doc = where === "phone" ? FRAME : "document"
  const el = `(${element.replaceAll("DOC", doc)})`
  await p.until(el, 20000, element)
  await p.eval(`${el}.scrollIntoView({ block: 'center', behavior: 'instant' }); true`); await sleep(140)
  const { x, y } = await p.eval(`(() => {
    const b = ${el}.getBoundingClientRect()
    if (${JSON.stringify(where)} !== 'phone') return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    const f = document.querySelector('iframe'), fr = f.getBoundingClientRect(), k = fr.width / f.offsetWidth
    return { x: fr.x + (b.x + b.width / 2) * k, y: fr.y + (b.y + b.height / 2) * k }
  })()`)
  await p.mouse(x, y); await sleep(180)
}
// Visible ones only: the client's prototype controls also live in a hidden aside on a narrow screen.
const button = (label) => `[...DOC.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(label)} && !b.disabled && b.getClientRects().length)`
const phoneScreen = (p, title, timeout = 25000) => p.until(`${FRAME}.querySelector('main h1')?.textContent === ${JSON.stringify(title)}`, timeout, `the phone at ${title}`)
const BOX = (part) => `DOC.querySelector('[data-part=${part}]')`
const OPEN_LIST = "[...DOC.querySelectorAll('[data-slot=select-popup]')].find(e => e.getClientRects().length)"
const choose = (p, part, label) => press(p, "top", `[...${BOX(part)}.querySelectorAll('label')].find(l => l.textContent === ${JSON.stringify(label)})`)
async function confirmPart(p, part) {
  await press(p, "top", `[...${BOX(part)}.querySelectorAll('button[data-slot=button]')].at(-1)`)
  await settle(p); await sleep(250)
}
async function reason(p, part, label) {
  await press(p, "top", `${BOX(part)}.querySelector('[data-slot=select-trigger]')`)
  await p.until(OPEN_LIST.replaceAll("DOC", "document")); await sleep(180)
  await press(p, "top", `[...(${OPEN_LIST}).querySelectorAll('[role=option]')].find(o => o.textContent === ${JSON.stringify(label)})`)
  await p.key("Escape"); await p.until(`!(${OPEN_LIST.replaceAll("DOC", "document")})`); await sleep(120)
}
const toSection = (p, name) => press(p, "top", `[...document.querySelectorAll('nav[aria-label=Sections] a')].find(a => a.textContent.startsWith(${JSON.stringify(name)}))`)
const alertsCount = (p) => p.eval("Number(document.querySelector('nav[aria-label=Sections] a[href=\"?alerts\"]')?.innerText.replace(/\\D/g, '') || 0)")

/* ---------- the walks ---------- */

export const WALKS = [
  {
    name: "client",
    site: "client",
    size: [390, 844],
    async take(p, { url, shoot }) {
      // The scanner, mid-scan: verification reached through the prototype's Jump to, the document chosen.
      await p.goto(url.client)
      await jump(p, "Verification", "Verify Your Identity")
      await p.click("Scan"); await p.screen("Choose Your Document")
      await fill(p); await sleep(300)
      await p.click("Continue"); await p.screen("Camera Access"); await p.click("Camera"); await p.click("Continue")
      await p.screen("Scan Front Side"); await p.text("Hold still", 8000)
      await shoot("client-scan.png", "Identity verification on the phone: the scanner finds a specimen ID card and takes the photo itself")
    },
  },
  {
    name: "bank",
    site: "client",
    size: [390, 844],
    async take(p, { url, shoot }) {
      await p.goto(url.client)
      await jump(p, "Bank", "Hello, Alex")
      await shoot("bank-home.png", "The bank on the phone: Home with the card, the actions Add Money, Send and Request, requests and history")
      await p.click("Send"); await p.screen("Choose Recipient"); await sleep(500)
      if (await p.eval("[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Skip for Now')")) { await p.click("Skip for Now"); await sleep(500) }
      await p.fill("recipient", "jord"); await p.click("Send to Jordan Rivers"); await p.screen("Send Money")
      await fill(p); await sleep(200)
      await shoot("bank-send.png", "Send Money: $200.00 to a contact, with the most one transfer can be and its fee")
      await p.click("Back"); await sleep(300); await p.click("Back"); await p.screen("Hello, Alex")
      await tapNav(p, "Card", "Card")
      await p.click("Show CVV"); await p.until("document.querySelector('[data-slot=bank-card] button[aria-pressed=true]')", 6000, "the CVV")
      await shoot("bank-card.png", "The Card tab: an invented card number, the expiry and the CVV on the card, freeze and the monthly limit")
    },
  },
  {
    name: "backoffice",
    site: "backoffice",
    size: [1440, 900],
    async take(p, { url, shoot }) {
      await p.goto(url.backoffice); await p.until("document.getElementById('queue-count')", 15000, "the queue"); await settle(p)
      await shoot("queue.png", "The back-office queue: the applications in review, the newest first, what was found in each and how long each has waited")
      // Case 2: several findings, every picture sharp, all three checks open.
      await p.goto(`${url.backoffice}?case=NB-00000002`)
      await p.until("document.querySelector('footer[data-decision]')", 15000, "the case"); await settle(p); await sleep(200)
      await shoot("application.png", "The application screen: every document in sight, findings marked in their rows, three checks each with Approve or Reject, the history and the decision bar", { full: true })
    },
  },
  {
    name: "landing",
    site: "landing",
    size: [1440, 820],
    async take(p, { url, shoot }) {
      // Without motion the coins hang in their places from the start.
      await p.goto(url.landing)
      await p.until("document.querySelector('[data-hero]').dataset.on !== undefined", 30000, "the first screen"); await sleep(4000)
      await shoot("landing.png", "The bank's page: coins of six currencies around the phone, to be thrown into it")
    },
  },
  {
    name: "demo",
    site: "demo",
    size: [1920, 1080],
    async take(p, { url, size, shoot }) {
      await p.goto(`${url.demo}?tips=off`)
      await p.until(`${FRAME}?.querySelector('main h1')`, 20000, "the phone"); await settle(p)
      // The phone sends; the operator asks for the face check again; the phone says so.
      await press(p, "top", button("Check Your Details").replace("DOC", "document")); await phoneScreen(p, "Check Your Details")
      await press(p, "phone", "DOC.querySelector('main [role=checkbox]')")
      await press(p, "phone", button("Submit")); await phoneScreen(p, "Nice Job!")
      await press(p, "phone", button("Go to Home")); await phoneScreen(p, "Hello, Alex")
      await p.until("window.neonStore.all().length === 6", 8000, "the phone's application in the store")
      const id = await p.eval("window.neonStore.all().at(-1).id")
      await p.until(`document.querySelector('[data-case="${id}"]')`, 8000, "in the queue")
      await press(p, "top", `document.querySelector('[data-case="${id}"] [data-slot=table-row-link]')`)
      await p.until("document.querySelector('footer[data-decision]')", 10000, "the case"); await settle(p)
      await choose(p, "face", "Reject"); await reason(p, "face", "Face not clearly visible"); await confirmPart(p, "face")
      for (const part of ["personal", "address"]) { await choose(p, part, "Approve"); await confirmPart(p, part) }
      await press(p, "top", "document.querySelector('footer[data-decision] button[data-slot=button]')"); await settle(p)
      await p.until(`${FRAME}.querySelector('main').innerText.includes('We could not see your face clearly.')`, 8000, "the phone asked"); await sleep(400)
      await shoot("demo.png", "The demo: the client's phone beside the back-office; the operator has asked for the face check again and the phone says so", { top: true })
      // The phone sends the face again, one approval verifies, and a contact's $2,000.00 trips the bank's monitoring.
      await press(p, "phone", button("Send Again")); await phoneScreen(p, "Send Again")
      await press(p, "phone", button("Redo Face Check")); await phoneScreen(p, "Before the Face Check")
      await press(p, "phone", button("Start Face Check")); await phoneScreen(p, "Send Again", 30000)
      await press(p, "phone", "DOC.querySelector('main [role=checkbox]')")
      await press(p, "phone", button("Send Again")); await phoneScreen(p, "Nice Job!")
      await press(p, "phone", button("Go to Home")); await phoneScreen(p, "Hello, Alex"); await settle(p)
      await toSection(p, "Applications"); await p.until("document.getElementById('queue-count')", 8000, "the queue"); await settle(p)
      await press(p, "top", `document.querySelector('[data-case="${id}"] [data-slot=table-row-link]')`)
      await p.until("document.querySelector('footer[data-decision]')", 10000); await settle(p)
      await choose(p, "face", "Approve"); await confirmPart(p, "face")
      await p.until(`${FRAME}.querySelector('[data-slot=bank-card]')?.getAttribute('aria-label').includes('ending')`, 8000, "the account opened")
      const before = await alertsCount(p)
      for (let i = 0; i < 4 && (await p.eval(`Boolean(${FRAME}.querySelector('[data-slot=toast] button[aria-label=Close]'))`)); i++) {
        await press(p, "phone", "DOC.querySelector('[data-slot=toast] button[aria-label=Close]')"); await sleep(400)
      }
      await press(p, "phone", "DOC.querySelector('[data-slot=action-tile][data-tone=request]:not(:disabled)')"); await sleep(1200)
      if (await p.eval(`[...${FRAME}.querySelectorAll('button')].some(b => b.textContent.trim() === 'Skip for Now' && b.getClientRects().length)`)) { await press(p, "phone", button("Skip for Now")); await sleep(600) }
      await press(p, "phone", "[...DOC.querySelectorAll('button[aria-label^=\"Request from\"]')].find(b => (r => b.contains(DOC.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))(b.getBoundingClientRect()))"); await sleep(600)
      await press(p, "phone", "DOC.getElementById('amount')"); await p.eval(`${FRAME}.getElementById('amount').select(); true`); await p.type("2000")
      await press(p, "phone", button("Request")); await press(p, "phone", button("Request $2,000.00")); await press(p, "phone", button("Done"))
      await p.until(`Number(document.querySelector('nav[aria-label=Sections] a[href="?alerts"]').innerText.replace(/\\D/g, '') || 0) > ${before}`, 15000, "the alert counted")
      await toSection(p, "Alerts"); await p.until("document.querySelector('main section[aria-label=Alerts]')", 8000, "the alerts"); await sleep(400)
      await press(p, "top", "[...document.querySelectorAll('[data-alert]')].find(e => e.getClientRects().length && e.innerText.includes('2,000.00'))?.querySelector('a')")
      await p.until("document.querySelector('footer[aria-label=Decision]')", 10000, "the alert's screen"); await sleep(400)
      await press(p, "top", button("Ask for Source of Funds").replace("DOC", "document")); await sleep(1400)
      await press(p, "phone", button("Answer")); await phoneScreen(p, "Where Did the Money Come From?")
      await press(p, "top", button("Fill This Screen").replace("DOC", "document")); await sleep(300)
      await press(p, "phone", button("Send Answer"))
      await p.until("document.querySelector('section[aria-labelledby=answer]')", 8000, "the answer in the back-office")
      await size(1920, 1200); await sleep(800)
      await shoot("alert.png", "Monitoring in the demo: a $2,000.00 payment from another customer opened an alert; the client has answered on the phone, and the operator sees what happened, the account and its history", { top: true })
    },
  },
]
