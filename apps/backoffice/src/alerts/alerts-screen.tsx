/*
 * Alerts: the second section of the back-office. A review per row: the client, what happened, the rule in words, when,
 * its state; the ones that wait for a decision first. «Needs a Decision» or All. A row opens the alert's screen.
 */
import { useState } from "react"
import { formatMoney, needsDecision, RULES } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { Button } from "@neon/ui/components/button"
import { Card } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { Segmented } from "@neon/ui/components/segmented"
import { Skeleton } from "@neon/ui/components/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowLink } from "@neon/ui/components/table"
import { formatMoment } from "../application/view.ts"
import { follow } from "../navigation.ts"
import { useAccounts, useHeld, useScreenLoad, useStore } from "../prototype.tsx"
import { AppBar, SectionTabs } from "../shell.tsx"
import { alertLink, alertRows, paymentsCount, ruleLabel, statusOf, whatHappened, type AlertRow } from "./alerts.ts"

type Show = "needs" | "all"
const SHOWS: { value: Show; label: string }[] = [
  { value: "needs", label: "Needs a Decision" },
  { value: "all", label: "All" },
]

export function AlertsScreen() {
  const held = useHeld()
  const { accounts } = useAccounts()
  const { state, again } = useScreenLoad(useStore() ? "store" : "alone")
  const [show, setShow] = useState<Show>("needs")
  const all = alertRows(accounts, held)
  const waiting = all.filter((r) => needsDecision(r.review))
  const rows = show === "needs" ? waiting : all

  const content = () => {
    if (state === "loading") return <div className="flex flex-col gap-3 p-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
    if (state === "error") {
      return (
        <EmptyState role="alert" tone="error" title="The alerts did not load" actions={<Button onClick={again}>Try Again</Button>}>
          NEON BANK answered with an error. Try again in a moment.
        </EmptyState>
      )
    }
    if (all.length === 0) return <EmptyState title={show === "needs" ? "Nothing needs a decision" : "No alerts yet"}>When a payment trips a rule, it appears here.</EmptyState>
    if (rows.length === 0) {
      return (
        <EmptyState title="Nothing needs a decision" actions={<Button variant="secondary" onClick={() => setShow("all")}>Show All</Button>}>
          Every alert is decided or waits for its client.
        </EmptyState>
      )
    }
    return (
      <>
        <AlertsTable rows={rows} />
        <AlertsCards rows={rows} />
      </>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface-page">
      <AppBar />
      <main className="flex flex-1 px-(--nb-page-px) pt-2 pb-(--nb-page-px)">
        <div className="mx-auto flex w-full max-w-400 min-w-0 flex-col">
          <h1 className="sr-only">Alerts</h1>
          <SectionTabs section="alerts" aside={state === "ready" ? `${waiting.length} ${waiting.length === 1 ? "needs" : "need"} a decision · ${all.length} in all` : undefined} />
          <Card as="section" aria-label="Alerts" className="gap-0 py-0">
            <div data-density="s" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line-subtle p-3">
              <Segmented label="Show" items={SHOWS} value={show} onValueChange={setShow} />
              <p className="min-w-0 text-sm text-fg-secondary">
                An alert opens on {formatMoney(RULES["large-in"].threshold)} or more from another customer, or {formatMoney(RULES["new-payee-large"].threshold)} or more to a new payee.
              </p>
            </div>
            {content()}
          </Card>
        </div>
      </main>
    </div>
  )
}

const HEADS = ["Client", "What happened", "Rule", "When", "State"]

function Status({ row }: { row: AlertRow }) {
  const { tone, label } = statusOf(row.review)
  return <Badge variant={tone}>{label}</Badge>
}

/** «2 payments» under the newest one, when the case holds more than one. */
function Payments({ row }: { row: AlertRow }) {
  const count = paymentsCount(row)
  return count ? <span data-payments className="text-xs text-fg-secondary">{count}</span> : null
}

function AlertsTable({ rows }: { rows: AlertRow[] }) {
  return (
    <div data-density="s" className="hidden md:block">
      <Table aria-label="Alerts">
        <TableHeader>
          <TableRow>{HEADS.map((head) => <TableHead key={head}>{head}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.review.id} data-alert={row.review.id}>
              <TableCell className="max-w-72 min-w-48">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <TableRowLink href={alertLink(row.review)} onClick={follow} className="wrap-anywhere">{row.name}</TableRowLink>
                  <span className="text-xs text-fg-secondary tabular-nums">{row.application?.id ?? row.account.owner}</span>
                </span>
              </TableCell>
              <TableCell className="min-w-56 wrap-anywhere tabular-nums">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span>{whatHappened(row.transaction)}</span>
                  <Payments row={row} />
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">{ruleLabel(row.review)}</TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">{formatMoment(row.review.last)}</TableCell>
              <TableCell><Status row={row} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** On a phone the same rows one under another, as the queue's. */
function AlertsCards({ rows }: { rows: AlertRow[] }) {
  return (
    <ul aria-label="Alerts" className="flex flex-col md:hidden">
      {rows.map((row) => (
        <li key={row.review.id} data-alert={row.review.id} className="relative flex flex-col gap-1.5 border-b border-line-subtle px-3 py-3 last:border-b-0 has-[a:focus-visible]:focus-ring has-[a:focus-visible]:-outline-offset-2">
          <a href={alertLink(row.review)} onClick={follow} className="min-w-0 font-semibold wrap-anywhere outline-none after:absolute after:inset-0">{row.name}</a>
          <span className="text-sm tabular-nums">{whatHappened(row.transaction)}</span>
          <Payments row={row} />
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-secondary">
            <span>{ruleLabel(row.review)}</span>
            <Status row={row} />
          </span>
        </li>
      ))}
    </ul>
  )
}
