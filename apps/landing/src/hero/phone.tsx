/*
 * The phone of the page: the bank's Home from the kit's own parts and the model's example account, so it is the
 * product and not a picture of it. Over the card, the slot the coins go into. Only looked at: `inert`.
 */
import { useEffect, useRef, useState, type Ref } from "react"
import { formatMoney, type Cents, type Transaction } from "@neon/case"
import { ActionTile } from "@neon/ui/components/action-tile"
import { Avatar } from "@neon/ui/components/avatar"
import { BankCard } from "@neon/ui/components/bank-card"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { RequestIcon, SendIcon, WalletIcon } from "@neon/ui/components/icons"
import { List, ListRow } from "@neon/ui/components/list-row"
import statusBar from "@/assets/status-bar.svg"
import { BackgroundLines } from "@/background-lines"
import { TransactionList } from "@/bank/transactions"
import { asWritten, inDollars, type Currency } from "../coins/currencies"

export type Drop = { id: number; currency: Currency }

/** The number runs to its new value instead of jumping. */
function useRunning(value: Cents) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    let frame = 0
    const step = (now: number) => {
      const t = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : Math.min(1, (now - start) / 700)
      from.current = Math.round(a + (value - a) * (1 - (1 - t) ** 3))
      setShown(from.current)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return shown
}

export function Phone({ ref, slot, balance, number, expires, recent, drops }: {
  ref: Ref<HTMLDivElement>
  slot: Ref<HTMLDivElement>
  balance: Cents
  number: string
  expires: string
  recent: Transaction[]
  /** The newest first. */
  drops: Drop[]
}) {
  const running = useRunning(balance)
  return (
    <div ref={ref} data-phone inert className="group/app relative isolate flex h-211 w-97.5 flex-col overflow-hidden bg-surface-page">
      <BackgroundLines />
      <img src={statusBar} alt="" className="h-11 w-full shrink-0" />
      <div className="flex h-18 shrink-0 items-center gap-3 px-(--nb-page-px)">
        <Avatar size="lg" initials="A" />
        <div className="flex flex-col">
          <p className="text-base text-fg-secondary">Hello, Alex</p>
          <p className="text-xl font-semibold">Nice to see you!</p>
        </div>
      </div>
      <div ref={slot} data-slot-line key={drops[0]?.id ?? 0} data-lit={drops.length > 0 || undefined} />
      <div className="flex flex-col gap-4 px-(--nb-page-px) pt-4">
        <BankCard number={number} balance={formatMoney(running)} expires={expires} />
        <div className="flex justify-around">
          <ActionTile tone="add" label="Add Money" icon={<WalletIcon />} />
          <ActionTile tone="send" label="Send" icon={<SendIcon />} />
          <ActionTile tone="request" label="Request" icon={<RequestIcon />} />
        </div>
        <Card variant="glass" className="gap-2">
          <CardContent><CardTitle className="text-lg">History</CardTitle></CardContent>
          <CardContent>
            <List>
              {drops.slice(0, 4).map(({ id, currency: c }) => (
                <ListRow
                  key={id}
                  className="drop-row"
                  lead={<span data-coin-mark style={{ "--tone": `var(--nb-color-${c.tone})` } as React.CSSProperties}>{c.sign}</span>}
                  title={`Added from ${c.name}`}
                  detail={c.rate === 1 ? "No exchange needed" : `${asWritten(c)} at ${c.rate}`}
                  end={<span className="text-base font-semibold text-money-positive tabular-nums">{formatMoney(inDollars(c), { signed: true })}</span>}
                />
              ))}
            </List>
            {drops.length < 4 && <TransactionList items={recent.slice(0, 4 - drops.length)} onOpen={() => {}} dated />}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
