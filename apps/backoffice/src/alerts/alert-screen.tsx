/*
 * One alert: what happened, what the bank already knows from the verification, the account, the client's answer,
 * the history (`alert-cards.tsx`), and the decision (`alert-decision.tsx`).
 * One case per account and rule: every payment of the case is listed, a new one joins it while the page is open and
 * its history says so; a cleared case opens again and the decision bar returns; a restricted one is kept restricted
 * or lifted.
 */
import { useRef } from "react"
import { RULES } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { EmptyState } from "@neon/ui/components/empty-state"
import { formatMoment } from "../application/view.ts"
import { useAccounts, useHeld } from "../prototype.tsx"
import { AppBar, BackLink, SectionTabs, TextLink } from "../shell.tsx"
import { AccountCard, AlertHistory, ClientAnswer, WhatHappened, WhatTheBankKnows } from "./alert-cards.tsx"
import { AlertDecisionBar, useAlertDecision } from "./alert-decision.tsx"
import { alertRows, paymentsCount, statusOf, whatHappened } from "./alerts.ts"

export function AlertScreen({ id }: { id: string }) {
  const held = useHeld()
  const { accounts } = useAccounts()
  const row = alertRows(accounts, held).find((r) => r.review.id === id)
  const footer = useRef<HTMLElement>(null)
  const decision = useAlertDecision(row, footer)

  if (!row) {
    return (
      <div className="flex min-h-dvh flex-col bg-surface-page">
        <AppBar />
        <SectionTabs section="alerts" className="px-(--nb-page-px) pt-2" />
        <main className="border-t border-line-subtle bg-surface-card p-(--nb-page-px)">
          <EmptyState title={`There is no alert ${id}`} actions={<TextLink href="?alerts">All Alerts</TextLink>}>It may have been opened from an old link.</EmptyState>
        </main>
      </div>
    )
  }
  const { review: r, transaction: t, name } = row

  return (
    <div className="@container/alert flex min-h-dvh flex-col bg-surface-page">
      <AppBar />
      {/* As a case's: the Alerts tab is the way back, the facts at the right of the tabs, the title one row. */}
      <SectionTabs section="alerts" className="px-(--nb-page-px) pt-2" aside={`${name} · ${r.id} · opened ${formatMoment(r.at)}`} />
      <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-subtle bg-surface-card px-(--nb-page-px) py-2">
        <BackLink to="alerts" />
        <h1 className="min-w-0 text-xl font-semibold wrap-anywhere">{RULES[r.rule].label}: {whatHappened(t)}</h1>
        {paymentsCount(row) && <span className="text-sm text-fg-secondary">{paymentsCount(row)}</span>}
        <Badge variant={statusOf(r).tone}>{statusOf(r).label}</Badge>
      </header>

      {/* Its own width decides the columns, not the window's: in the demo it is a window beside the phone. */}
      <main className="mx-auto grid w-full max-w-400 flex-1 grid-cols-1 gap-(--nb-section-gap) p-(--nb-page-px) @min-[80rem]/alert:grid-cols-2 @min-[80rem]/alert:items-start">
        <div className="flex min-w-0 flex-col gap-(--nb-section-gap)">
          <WhatHappened row={row} />
          <WhatTheBankKnows row={row} />
          {r.answer && <ClientAnswer answer={r.answer} />}
        </div>
        <div className="flex min-w-0 flex-col gap-(--nb-section-gap)">
          <AccountCard row={row} />
          <AlertHistory row={row} />
        </div>
      </main>

      <AlertDecisionBar row={row} decision={decision} footerRef={footer} />
    </div>
  )
}
