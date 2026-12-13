/*
 * The page under the first screen: four things the bank does and the way in, a screen each, over one background
 * (moods.tsx). The ID, the card and the operator's screen are the apps' own; what is done to them is drawn here.
 */
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { balance, formatMoney, type Account } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { BankCard } from "@neon/ui/components/bank-card"
import { buttonVariants } from "@neon/ui/components/button"
import { Switch } from "@neon/ui/components/switch"
import { CARD, DocumentCard } from "@/kyc/document-card"
import deskDark from "./assets/desk-dark.webp"
import deskLight from "./assets/desk-light.webp"
import { createIce, ROOM } from "./ice"
import { CASE, CODE, DEMO, LINKEDIN } from "./links"
import { loupe, type Stop } from "./loupe"
import { useSeen, useShow } from "./seen"
import { useTall } from "./sizes"
import type { Stack } from "./stacks"
import { turner } from "./turner"

const turn = (i: number) => ({ "--turn": i }) as CSSProperties

function Title({ lines }: { lines: string[] }) {
  return (
    <h2 aria-label={lines.join(" ")}>
      {lines.map((l, i) => (
        <span key={l} data-line-up aria-hidden><span style={turn(i)}>{l}</span></span>
      ))}
    </h2>
  )
}
const Text = ({ children }: { children: ReactNode }) => <p data-lede data-come style={turn(2)} className="text-fg-secondary">{children}</p>

/** Opening an account: the app's specimen ID is read, turned over, read again; then the visitor may turn it. */
function Opening() {
  const [ref, seen] = useSeen<HTMLElement>()
  const card = useRef<HTMLDivElement>(null)
  const hand = useRef<ReturnType<typeof turner> | null>(null)
  const [scan, setScan] = useState<0 | 1 | 2>(0)
  useEffect(() => {
    hand.current = turner(card.current!, ref.current!, setScan)
    return () => { hand.current?.dispose(); hand.current = null }
  }, [ref])
  useEffect(() => { if (seen) hand.current?.start() }, [seen])
  const box = `0 0 ${CARD.width} ${CARD.height}`
  return (
    <section ref={ref} data-part="opening" data-mood="opening" data-on={seen || undefined}>
      <div data-scan={scan || undefined}>
        <div data-hold>
          <div ref={card} data-id role="img" aria-label="A specimen ID card: drag it to turn it over">
            {/* Its thickness: the same outline, a few times through. */}
            {[-3, -2, -1, 0, 1, 2, 3].map((z) => <i key={z} style={{ "--z": z } as CSSProperties} />)}
            <div data-side="front"><svg viewBox={box}><DocumentCard side="front" type="id-card" /></svg></div>
            <div data-side="back"><svg viewBox={box}><DocumentCard side="back" type="id-card" /></svg></div>
          </div>
        </div>
        <i data-frame aria-hidden><b /><b /><b /><b /></i>
        <i data-beam key={scan} aria-hidden />
      </div>
      <div data-say>
        <Title lines={["Hold still.", "That’s it."]} />
        <Text>An ID, a selfie and your address: about five minutes. The scanner takes the photos by itself, both sides.</Text>
      </div>
    </section>
  )
}

/** The card: it leans after the hand until it is frozen; then ice runs over it and nothing moves it. */
function Freezing({ account }: { account: Account }) {
  const [ref, seen] = useSeen<HTMLElement>()
  const sheet = useRef<HTMLCanvasElement>(null)
  const ice = useRef<Awaited<ReturnType<typeof createIce>>>(null)
  const wanted = useRef(false)
  const bend = useRef<SVGFEDisplacementMapElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const [frozen, setFrozen] = useState(false)
  const id = useId()
  useShow(ref, useCallback(async () => {
    const made = await createIce(sheet.current!, ref.current!, (by) => {
      bend.current?.setAttribute("scale", String(Math.max(0, by - 0.4) * 14))
      if (card.current) card.current.style.filter = by > 0.4 ? `url(#${CSS.escape(id)})` : ""
    })
    ice.current = made
    if (wanted.current) made?.freeze(true)
    return made
  }, [ref, id]))
  useEffect(() => { wanted.current = frozen; ice.current?.freeze(frozen) }, [frozen])
  useEffect(() => {
    const area = ref.current!
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = area.getBoundingClientRect()
      area.style.setProperty("--x", String((e.clientX - r.left) / r.width - 0.5))
      area.style.setProperty("--y", String((e.clientY - r.top) / r.height - 0.5))
    }
    area.addEventListener("pointermove", follow)
    return () => area.removeEventListener("pointermove", follow)
  }, [ref])
  return (
    <section ref={ref} data-part="freezing" data-mood={frozen ? "frozen" : "freezing"} data-on={seen || undefined} data-frozen={frozen || undefined}>
      <Title lines={["Lost it? Freeze it."]} />
      <div data-come style={turn(2)} data-card-stand>
        <div data-card>
          <div ref={card}>
            <BankCard number={account.card!.number} balance={formatMoney(balance(account))} expires={account.card!.expires} frozen={frozen} />
          </div>
          <canvas ref={sheet} aria-hidden style={{ inset: `${-ROOM.top}px ${-ROOM.side}px ${-ROOM.bottom}px`, width: `calc(100% + ${ROOM.side * 2}px)`, height: `calc(100% + ${ROOM.top + ROOM.bottom}px)` }} />
        </div>
        {/* What is under the ice is seen through it: a little out of place. */}
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.02 0.026" numOctaves="2" seed="4" result="ice" />
            <feDisplacementMap ref={bend} in="SourceGraphic" in2="ice" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      </div>
      <div data-come style={turn(3)} className="flex flex-col items-center gap-4">
        <label className="flex items-center gap-4 text-xl font-semibold">
          <Switch checked={frozen} onCheckedChange={setFrozen} />
          Freeze card
        </label>
        <p role="status" className="text-center text-base text-balance text-fg-secondary">
          {frozen ? "Card payments are declined. Transfers still work." : "One switch. And one back, when it turns up in a coat."}
        </p>
      </div>
    </section>
  )
}

/** An invented month. The stacks are true to it: a coin for every forty dollars (or twenty), or near it. */
const MONTH: Omit<Stack, "coins">[] = [
  { name: "Subscriptions", sum: 72_97, tone: "tile-send-to", neon: false },
  { name: "Cafés", sum: 118_40, tone: "tile-add-to", neon: true },
  { name: "Transport", sum: 196_30, tone: "action-primary", neon: false },
  { name: "Travel", sum: 284_00, tone: "tile-add-from", neon: true },
  { name: "Groceries", sum: 402_65, tone: "brand-strong", neon: true },
]
const SPENT = MONTH.reduce((sum, s) => sum + s.sum, 0)

/** Spending: the month in stacks of coins. */
function Spending({ tall }: { tall: boolean }) {
  // An upright screen has height to spare and no width: its coins are worth half, so the stacks stand twice as high.
  const worth = tall ? 20 : 40
  const [ref, seen] = useSeen<HTMLElement>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<HTMLUListElement>(null)
  const words = useRef<HTMLDivElement>(null)
  const show = useRef<{ start: () => void } | null>(null)
  const wanted = useRef(false)
  const [pointed, setPointed] = useState(-1)
  useShow(ref, useCallback(async () => {
    const { createStacks } = await import("./stacks")
    if (!canvas.current || !ref.current || !labels.current || !words.current) return null
    const made = await createStacks({ canvas: canvas.current, area: ref.current, words: words.current, labels: [...labels.current.children] as HTMLElement[], stacks: MONTH.map((s) => ({ ...s, coins: Math.round(s.sum / worth / 100) })), onPoint: setPointed })
    show.current = made
    if (wanted.current) made?.start()
    return made
  }, [ref, worth]))
  useEffect(() => { if (seen) { wanted.current = true; show.current?.start() } }, [seen])
  return (
    <section ref={ref} data-part="spending" data-mood="spending" data-on={seen || undefined}>
      <canvas ref={canvas} aria-hidden />
      <div ref={words} data-say>
        <Title lines={["See where", "it went."]} />
        <Text>{formatMoney(SPENT)} in a month, sorted by the bank as you spend. Here a coin is about ${worth}.</Text>
      </div>
      <ul ref={labels} data-labels data-come style={turn(6)}>
        {MONTH.map((s, i) => (
          <li key={s.name} data-now={i === pointed || undefined} style={{ "--tone": `var(--nb-color-${s.tone})` } as CSSProperties}>
            <span>{s.name}</span>
            <b className="tabular-nums">{formatMoney(s.sum)}</b>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Where the typed data and the documents part on the operator's screen, in parts of its width and height. */
const STOPS: Stop[] = [
  { x: 0.316, y: 0.306, word: "Typed Jon, the document says Jonathan" },
  { x: 0.316, y: 0.36, word: "A middle name was left out" },
  { x: 0.322, y: 0.481, word: "The day and the month are swapped" },
  { x: 0.806, y: 0.589, word: "8 or 18 Example Road?" },
]

/** The other side: the operator's dark screen, and the loupe that shows it in daylight. */
function Desk({ tall }: { tall: boolean }) {
  const [ref, seen] = useSeen<HTMLElement>()
  const [view, glass, picture] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLImageElement>(null)]
  const way = useRef<ReturnType<typeof loupe> | null>(null)
  const [stop, setStop] = useState(-1)
  useEffect(() => {
    way.current = loupe({ area: ref.current!, view: view.current!, glass: glass.current!, picture: picture.current!, stops: STOPS, zoom: tall ? 1.15 : 1.5, slides: tall, onStop: setStop })
    return () => { way.current?.dispose(); way.current = null }
  }, [ref, view, glass, picture, tall])
  useEffect(() => { if (seen) way.current?.start() }, [seen])
  return (
    <section ref={ref} data-part="desk" data-mood="desk" data-on={seen || undefined}>
      <div data-say>
        <Title lines={["Someone", "really looks."]} />
        <Text>On the other side of the app sits a person. They see what you typed beside what your documents say.</Text>
      </div>
      <div data-window>
        <div ref={view} data-view>
          <img src={deskDark} alt="The back-office: an application with the ID, the face check and the proof of address" draggable={false} />
          <div ref={glass} data-glass aria-hidden>
            <div><img ref={picture} src={deskLight} alt="" draggable={false} /></div>
            <p data-now={stop >= 0 || undefined}><Badge variant="error">{STOPS[Math.max(0, stop)].word}</Badge></p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Way() {
  const [ref, seen] = useSeen<HTMLElement>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const show = useRef<{ start: () => void } | null>(null)
  const wanted = useRef(false)
  useShow(ref, useCallback(async () => {
    const { createRing } = await import("./ring")
    if (!canvas.current || !ref.current) return null
    const made = await createRing({ canvas: canvas.current, area: ref.current })
    show.current = made
    if (wanted.current) made?.start()
    return made
  }, [ref]))
  useEffect(() => { if (seen) { wanted.current = true; show.current?.start() } }, [seen])
  return (
    <section ref={ref} data-part="way" data-mood="way" data-on={seen || undefined}>
      <div data-ring>
        <canvas ref={canvas} aria-hidden />
        <Title lines={["Come in."]} />
        <a href={DEMO} data-come style={turn(2)} className={buttonVariants()}>Open the Demo</a>
      </div>
      <p data-lede data-come style={turn(3)} className="text-center text-fg-secondary">The client’s phone and the bank’s desk, side by side, live.</p>
      <footer data-foot data-come style={turn(5)}>
        <nav aria-label="About the project">
          <a href={CASE}>Case Study</a>
          <a href={CODE}>Code</a>
          <a href={LINKEDIN}>LinkedIn</a>
        </nav>
        <p className="text-sm text-fg-secondary">NEON BANK is a concept. Every person, document and sum here is invented.</p>
      </footer>
    </section>
  )
}

export function Sections({ account }: { account: Account }) {
  // Turned to the other shape, these two are laid out anew.
  const tall = useTall()
  const shape = tall ? "tall" : "wide"
  return (
    <>
      <Opening />
      <Freezing account={account} />
      <Spending key={`spending-${shape}`} tall={tall} />
      <Desk key={`desk-${shape}`} tall={tall} />
      <Way />
    </>
  )
}
