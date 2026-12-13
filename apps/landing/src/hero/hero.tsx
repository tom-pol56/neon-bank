/*
 * The first screen: the promise at the left, the phone at the right, the coins in front of it and behind it.
 * A coin goes into the phone by hand (drag) or by its button under the text; both end in the same place, the card.
 * The scene is loaded after the page: without WebGL the buttons still work.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { balance, formatMoney, type Account } from "@neon/case"
import { Button, buttonVariants } from "@neon/ui/components/button"
import { Wordmark } from "@/wordmark"
import { asWritten, CURRENCIES, inDollars, type Currency } from "../coins/currencies"
import { DEMO } from "../page/links"
import { Lede, Title, turn } from "../page/words"
import { Phone, type Drop } from "./phone"
import type { Scene } from "./scene"

/** Asked for at once, beside the page itself. */
const sceneCode = import("./scene")
/** The screen comes in together with the coins, but the text never waits for them longer than this. */
const PATIENCE = 1200
/** The phone as the app draws it, and how small and how large it may be shown. */
const PHONE = { width: 390, height: 844, least: 0.3, most: 1.15 }

/** Makes the phone as large as its place lets it be: writes --fit on `stand`. */
function useFit(tall: boolean) {
  const place = useRef<HTMLDivElement>(null)
  const stand = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const area = place.current!
    const fit = () => {
      // The rest of the place is the coins'.
      const byHeight = (area.clientHeight * 0.88) / PHONE.height
      const byWidth = (area.clientWidth * (tall ? 0.5 : 0.48)) / PHONE.width
      stand.current!.style.setProperty("--fit", String(Math.max(PHONE.least, Math.min(PHONE.most, byHeight, byWidth))))
    }
    fit()
    const resize = new ResizeObserver(fit)
    resize.observe(area)
    return () => resize.disconnect()
  }, [tall])
  return { place, stand }
}

export function Hero({ account, tall }: { account: Account; tall: boolean }) {
  const hero = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  const { place, stand } = useFit(tall)
  const [on, setOn] = useState(false)

  /** The newest first. */
  const [drops, setDrops] = useState<Drop[]>([])
  const land = useCallback((code: string) => {
    const currency = CURRENCIES.find((c) => c.code === code)!
    setDrops((before) => [{ id: before.length + 1, currency }, ...before])
  }, [])
  const pick = ({ code }: Currency) => {
    if (scene.current) scene.current.drop(code)
    else land(code)
  }

  useEffect(() => {
    let gone = false
    const late = setTimeout(() => setOn(true), PATIENCE)
    void sceneCode.then(async ({ createScene }) => {
      if (gone || !hero.current || !canvas.current || !phone.current || !stand.current) return
      const made = await createScene({
        hero: hero.current,
        canvas: canvas.current,
        stand: stand.current,
        phone: phone.current,
        slot: () => slot.current,
        onLand: land,
      })
      if (gone) return made?.dispose()
      scene.current = made
      setOn(true)
      made?.enter()
    })
    return () => {
      gone = true
      clearTimeout(late)
      scene.current?.dispose()
      scene.current = null
    }
  }, [land, stand])

  const recent = useMemo(() => [...account.ledger].reverse(), [account])
  const total = balance(account) + drops.reduce((sum, d) => sum + inDollars(d.currency), 0)
  const last = drops[0]?.currency

  return (
    <section ref={hero} data-hero data-on={on || undefined} data-mood="hero" className="relative isolate">
      <header data-top>
        <Wordmark className="h-14" />
        <p data-come style={turn(0)} className="text-sm text-fg-secondary">A concept bank by Artem Poliakov</p>
      </header>
      <div data-words>
        <Title as="h1" lines={["Any coin.", "One card."]} />
        <Lede at={3}>Throw in euros, pounds or yen. They land on your NEON BANK card in dollars.</Lede>
        <div data-come style={turn(4)}>
          <a href={DEMO} className={buttonVariants()}>Open the Demo</a>
        </div>
        <div data-pick data-come style={turn(5)}>
          <p className="text-sm text-fg-secondary">Drag a coin into the phone, or pick one</p>
          <div className="flex gap-2" data-density="m">
            {CURRENCIES.map((c) => (
              <Button
                key={c.code}
                variant="tonal"
                size="icon"
                aria-label={`Add ${asWritten(c)}`}
                style={{ "--tone": `var(--nb-color-${c.tone})` } as CSSProperties}
                className="text-(color:--tone)"
                onClick={() => pick(c)}
              >
                {c.sign}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div ref={place} data-stage>
        <div ref={stand} data-fit>
          <Phone ref={phone} slot={slot} balance={total} number={account.card!.number} expires={account.card!.expires} recent={recent} drops={drops} />
        </div>
      </div>
      <canvas ref={canvas} data-coins aria-hidden />
      <p data-small data-come style={turn(7)} className="text-xs text-fg-placeholder">The money is invented and the rates are samples.</p>
      <p role="status" className="sr-only">{last ? `${asWritten(last)} added. The balance is ${formatMoney(total)}.` : ""}</p>
    </section>
  )
}
