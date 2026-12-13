/*
 * The queue, newest first: who is waiting, and who has waited longest (the operator's first question). A toolbar over
 * the list (`queue-list.tsx`). The query stays in the URL, so Back from a case returns to the same view. States:
 * loading, an error with Try Again, no applications at all, none in this status, none matching the search.
 */
import { useEffect, useMemo, useState } from "react"
import { Alert } from "@neon/ui/components/alert"
import { Button } from "@neon/ui/components/button"
import { Card } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { SearchIcon } from "@neon/ui/components/icons"
import { Input } from "@neon/ui/components/input"
import { Select } from "@neon/ui/components/select"
import { useHeld, useScreenLoad, useStore, useTime } from "../prototype.tsx"
import { AppBar, QUEUE_KEY, SectionTabs } from "../shell.tsx"
import { NothingShown, QueueSkeleton } from "./queue-empty.tsx"
import { Pages, QueueCards, QueueTable } from "./queue-list.tsx"
import { DEFAULT_QUERY, FOUND_FILTERS, readQuery, select, STATUS_FILTERS, toRow, writeQuery, type Query } from "./queue.ts"

export function QueueScreen({ missing }: { missing?: string }) {
  const held = useHeld()
  const { now } = useTime()
  // Another data set asks the server again; in the demo a change in the store is news, not a new load.
  const { state, again } = useScreenLoad(useStore() ? "store" : held)
  const [query, setQuery] = useState<Query>(() => readQuery(new URLSearchParams(window.location.search)))

  // The query in the URL (Back from a case returns to it) and for the case screen's link back.
  useEffect(() => {
    const search = writeQuery(query)
    // An unknown case keeps its address while it is said above the queue: rewriting it would redraw the plain queue.
    if (!missing) window.history.replaceState(null, "", search || window.location.pathname)
    try {
      sessionStorage.setItem(QUEUE_KEY, search)
    } catch {
      // Without storage the link back opens the default queue.
    }
  }, [query, missing])

  // Judged at the scene's moment alone, at the real one in the demo; a minute's difference does not change a finding.
  const minute = now.slice(0, 16)
  const rows = useMemo(() => held.map((a) => toRow(a, `${minute}:00.000Z`)), [held, minute])
  const shown = select(rows, query)
  // Any change but the page starts again at page 1.
  const change = (patch: Partial<Query>) => setQuery((q) => ({ ...q, page: 1, ...patch }))

  const content = () => {
    if (state === "loading") return <QueueSkeleton />
    if (state === "error") {
      return (
        <EmptyState role="alert" tone="error" title="The applications did not load" actions={<Button onClick={again}>Try Again</Button>}>
          NEON BANK answered with an error. Try again in a moment.
        </EmptyState>
      )
    }
    if (shown.total === 0) return <NothingShown held={held.length} query={query} onChange={change} />
    return (
      <>
        <QueueTable rows={shown.rows} now={now} query={query} onChange={change} />
        <QueueCards rows={shown.rows} now={now} />
        <Pages shown={shown} query={query} onChange={change} />
      </>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface-page">
      <AppBar />
      <main className="flex flex-1 px-(--nb-page-px) pt-2 pb-(--nb-page-px)">
        <div className="mx-auto flex w-full max-w-400 min-w-0 flex-col gap-(--nb-section-gap)">
          {/* The chosen tab names the page; the heading stays for a screen reader. */}
          <h1 className="sr-only">Applications</h1>
          {missing && (
            <Alert tone="info" title={`There is no application ${missing}`}>
              It may have been opened from an old link. Choose one below.
            </Alert>
          )}
          <div className="flex min-w-0 flex-col">
            <SectionTabs
              section="applications"
              aside={state === "ready" && held.length > 0 ? `${shown.counts["in-review"]} in review · ${shown.counts["need-info"]} waiting for the client` : undefined}
            />
            <Card as="section" aria-label="Applications" className="gap-0 py-0">
              <Toolbar query={query} counts={shown.counts} onChange={change} />
              {content()}
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}

function Toolbar({ query, counts, onChange }: { query: Query; counts: Record<Query["status"], number>; onChange: (patch: Partial<Query>) => void }) {
  return (
    <div data-density="s" className="flex flex-wrap items-center gap-2 border-b border-line-subtle p-3">
      <div className="min-w-0 basis-full lg:flex-[0_1_26rem]">
        <Input
          inRow
          icon={<SearchIcon />}
          label="Search by name, number or e-mail"
          value={query.search}
          onChange={(event) => onChange({ search: event.target.value })}
          onClear={() => onChange({ search: DEFAULT_QUERY.search })}
        />
      </div>
      <div className="min-w-0 flex-1 lg:flex-[0_0_13rem]">
        <Select
          inRow
          label="Status"
          items={STATUS_FILTERS.map((f) => ({ value: f.value, label: `${f.label} (${counts[f.value]})` }))}
          value={query.status}
          onValueChange={(status) => onChange({ status: status as Query["status"] })}
        />
      </div>
      <div className="min-w-0 flex-1 lg:flex-[0_0_13rem]">
        <Select inRow label="What was found" items={FOUND_FILTERS} value={query.found} onValueChange={(found) => onChange({ found: found as Query["found"] })} />
      </div>
    </div>
  )
}
