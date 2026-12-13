/* The card: it leans after the hand until it is frozen; then ice runs over it and nothing moves it. */
import { useCallback, useEffect, useId, useRef, useState } from "react"
import { balance, formatMoney, type Account } from "@neon/case"
import { BankCard } from "@neon/ui/components/bank-card"
import { Switch } from "@neon/ui/components/switch"
import { useSeen, useShow } from "../page/seen"
import { Title, turn } from "../page/words"
import { createIce, ROOM } from "./ice"

/** The canvas is larger than the card: the ice grows out of it. */
const SHEET = {
  inset: `${-ROOM.top}px ${-ROOM.side}px ${-ROOM.bottom}px`,
  width: `calc(100% + ${ROOM.side * 2}px)`,
  height: `calc(100% + ${ROOM.top + ROOM.bottom}px)`,
}
/** The card begins to bend when the ice has closed over this part of it. */
const BENDS = 0.4

export function Freezing({ account }: { account: Account }) {
  const [ref, seen] = useSeen<HTMLElement>()
  const sheet = useRef<HTMLCanvasElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const bend = useRef<SVGFEDisplacementMapElement>(null)
  const ice = useRef<Awaited<ReturnType<typeof createIce>>>(null)
  const [frozen, setFrozen] = useState(false)
  /** The switch may be pressed before the ice is made. */
  const wanted = useRef(false)
  const id = useId()

  useShow(ref, useCallback(async () => {
    const made = await createIce(sheet.current!, ref.current!, (by) => {
      bend.current?.setAttribute("scale", String(Math.max(0, by - BENDS) * 14))
      if (card.current) card.current.style.filter = by > BENDS ? `url(#${CSS.escape(id)})` : ""
    })
    ice.current = made
    if (wanted.current) made?.freeze(true)
    return made
  }, [ref, id]))
  useEffect(() => {
    wanted.current = frozen
    ice.current?.freeze(frozen)
  }, [frozen])

  useEffect(() => {
    const area = ref.current!
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const box = area.getBoundingClientRect()
      area.style.setProperty("--x", String((e.clientX - box.left) / box.width - 0.5))
      area.style.setProperty("--y", String((e.clientY - box.top) / box.height - 0.5))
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
          <canvas ref={sheet} aria-hidden style={SHEET} />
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
