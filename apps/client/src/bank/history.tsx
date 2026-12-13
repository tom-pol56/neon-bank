/*
 * History: every transaction, newest first, grouped by day, each day on a raised block.
 * A screen reached from Home's «See All», with Back, not a tab (the bar holds places, the history belongs to
 * Home). Filters as other banks have them: All · Money In · Money Out · Card. It loads through the prototype's
 * server: skeleton rows, an error with Try Again, the list, nothing yet, or nothing for this filter.
 */
import { useState } from "react"
import type { Account, Transaction } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { Segmented } from "@neon/ui/components/segmented"
import { Skeleton } from "@neon/ui/components/skeleton"
import { TransactionList } from "@/bank/transactions"
import { byDay } from "@/bank/words"
import { useLoad } from "@/prototype"
import { Screen } from "@/screen"

type Filter = "all" | "in" | "out" | "card"
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in", label: "Money In" },
  { value: "out", label: "Money Out" },
  { value: "card", label: "Card" },
]
const PASSES: Record<Filter, (t: Transaction) => boolean> = {
  all: () => true,
  in: (t) => t.kind === "top-up" || t.kind === "received",
  out: (t) => t.kind === "sent",
  card: (t) => t.kind === "card",
}

export function History({ account, hidden, onBack, onOpen, onAddMoney }: { account: Account; hidden: boolean; onBack: () => void; onOpen: (t: Transaction) => void; onAddMoney: () => void }) {
  const { state, again } = useLoad()
  const [filter, setFilter] = useState<Filter>("all")
  const shown = account.ledger.filter(PASSES[filter])

  return (
    <Screen onBack={onBack} barTitle="History">
      {state === "ready" && account.ledger.length > 0 && <Segmented label="Show" items={FILTERS} value={filter} onValueChange={setFilter} />}
      {state === "loading" && (
        <div aria-busy="true" aria-label="Loading your transactions" className="flex flex-col gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-11 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      )}
      {state === "error" && (
        <EmptyState tone="error" role="alert" title="Your history did not load" actions={<Button variant="secondary" onClick={again}>Try Again</Button>}>
          Your money is safe; only the list could not be shown.
        </EmptyState>
      )}
      {state === "ready" &&
        (account.ledger.length === 0 ? (
          <EmptyState title="No activity yet" actions={<Button onClick={onAddMoney}>Add Money</Button>}>
            Money you add, send or receive will show here.
          </EmptyState>
        ) : shown.length === 0 ? (
          <EmptyState tone="search" title="Nothing here">No transactions of this kind yet.</EmptyState>
        ) : (
          byDay(shown).map((group) => (
            // Each day on the raised surface of Home's Activity: the background's lines never cross the text.
            <Card variant="glass" key={group.day} as="section" aria-label={group.day} className="gap-1">
              <CardContent className="flex flex-col gap-1">
                <h2 className="text-sm text-fg-secondary">{group.day}</h2>
                <TransactionList items={group.items} onOpen={onOpen} hidden={hidden} />
              </CardContent>
            </Card>
          ))
        ))}
    </Screen>
  )
}
