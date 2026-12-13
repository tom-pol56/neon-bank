/*
 * The first screen: the promise at the left, the phone at the right, the coins in front of it and behind it.
 * A coin goes into the phone by hand (drag) or by its button under the text; both end in the same place, the card.
 * The scene is loaded after the page: without WebGL the buttons still work.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { balance, formatMoney, type Account } from "@neon/case"
import { Button, buttonVariants } from "@neon/ui/components/button"
import { Wordmark } from "@/wordmark"
import { asWritten, CURRENCIES, inDollars } from "./currencies"
import { DEMO } from "./links"
import { Phone, type Drop } from "./phone"
import type { Scene } from "./scene"
import { useTall } from "./sizes"

/** Asked for at once, beside the page itself. */
const sceneCode = import("./scene")
/** The screen comes in together with the coins, but the text never waits for them longer than this. */
const PATIENCE = 1200
/** The order in which things come in. */
const turn = (i: number) => ({ "--turn": i }) as CSSProperties

export function Hero({ account }: { account: Account }) {
  const recent = useMemo(() => [...account.ledger].reverse(), [account])
  const [drops, setDrops] = useState<Drop[]>([])
  const hero = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const stand = useRef<HTMLDivElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  const slot = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)

  const land = useCallback((code: string) => {
    const currency = CURRENCIES.find((c) => c.code === code)!
    setDrops((d) => [{ id: (d[0]?.id ?? 0) + 1, currency }, ...d])
  }, [])

  useEffect(() => {
    let gone = false
    const late = setTimeout(() => setOn(true), PATIENCE)
    void sceneCode.then(async ({ createScene }) => {
      if (gone || !hero.current || !canvas.current || !phone.current || !stand.current) return
      const made = await createScene({ hero: hero.current, canvas: canvas.current, stand: stand.current, phone: phone.current, slot: () => slot.current, onLand: land })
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
  }, [land])

  // The phone is as large as its place lets it be, with room left for the coins beside it.
  const tall = useTall()
  useLayoutEffect(() => {
    const place = stage.current!
    const fit = () => stand.current!.style.setProperty("--fit", String(Math.max(0.3, Math.min((place.clientHeight * 0.88) / 844, (place.clientWidth * (tall ? 0.5 : 0.48)) / 390, 1.15))))
    fit()
    const resize = new ResizeObserver(fit)
    resize.observe(place)
    return () => resize.disconnect()
  }, [tall])

  const total = balance(account) + drops.reduce((sum, d) => sum + inDollars(d.currency), 0)
  const last = drops[0]?.currency

  return (
    <section ref={hero} data-hero data-on={on || undefined} data-mood="hero" className="relative isolate">
      <header data-top>
        <Wordmark className="h-14" />
        <p data-come style={turn(0)} className="text-sm text-fg-secondary">A concept bank by Artem Poliakov</p>
      </header>
      <div data-words>
        <h1 aria-label="Any coin. One card.">
          <span data-line-up aria-hidden><span style={turn(0)}>Any coin.</span></span>
          <span data-line-up aria-hidden><span style={turn(1)}>One card.</span></span>
        </h1>
        <p data-lede data-come style={turn(3)} className="text-fg-secondary">Throw in euros, pounds or yen. They land on your NEON BANK card in dollars.</p>
        <div data-come style={turn(4)} className="flex flex-wrap gap-4">
          <a href={DEMO} className={buttonVariants()}>Open the Demo</a>
        </div>
        <div data-pick data-come style={turn(5)}>
          <p className="text-sm text-fg-secondary">Drag a coin into the phone, or pick one</p>
          <div className="flex gap-2" data-density="m">
            {CURRENCIES.map((c) => (
              <Button key={c.code} variant="tonal" size="icon" aria-label={`Add ${asWritten(c)}`} style={{ "--tone": `var(--nb-color-${c.tone})` } as React.CSSProperties} className="text-(color:--tone)" onClick={() => { if (scene.current) scene.current.drop(c.code); else land(c.code) }}>
                {c.sign}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div ref={stage} data-stage>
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
