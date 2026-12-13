/* A client's account as the operator reads it: the same words on a verified application and on an alert. */
import { formatMoney, partyName, type Account } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { formatMoment } from "./application/view.ts"

export const cardInWords = ({ card }: Account) => (card ? `${card.frozen ? "Frozen" : "In use"}, ending ${card.number.slice(-4)}` : "—")

export function OpenOrRestricted({ account }: { account: Account }) {
  return account.restriction ? <Badge variant="error">Restricted</Badge> : <Badge variant="success">Open</Badge>
}

/** The newest first. `own`: the transactions the case is about, in bold among the rest. */
export function LastTransactions({ account, most, own = [] }: { account: Account; most: number; own?: string[] }) {
  return (
    <ul aria-label="The last transactions" className="flex flex-col divide-y divide-line-subtle text-sm">
      {[...account.ledger].reverse().slice(0, most).map((t) => (
        <li key={t.id} className={`flex items-baseline justify-between gap-3 py-1.5 ${own.includes(t.id) ? "font-semibold" : ""}`}>
          <span className="min-w-0 truncate">
            {partyName(t.party)} <span className="text-fg-secondary">· {formatMoment(t.at)}</span>
          </span>
          <span className="shrink-0 tabular-nums">
            {t.kind === "received" || t.kind === "top-up" ? "+" : "−"}
            {formatMoney(t.amount)}
            {t.status === "failed" ? " (failed)" : ""}
          </span>
        </li>
      ))}
    </ul>
  )
}
