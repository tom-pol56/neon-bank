/* The queue without rows: while it loads, and when nothing is there to show, with the way out of it. */
import { Button } from "@neon/ui/components/button"
import { EmptyState } from "@neon/ui/components/empty-state"
import { Skeleton } from "@neon/ui/components/skeleton"
import { STATUS_FILTERS, type Query } from "./queue.ts"

/** `held`: how many applications the bank has at all. */
export function NothingShown({ held, query, onChange }: { held: number; query: Query; onChange: (patch: Partial<Query>) => void }) {
  if (held === 0) return <EmptyState title="No applications yet">When a client sends an application, it appears here.</EmptyState>
  const search = query.search.trim()
  if (search) {
    return (
      <EmptyState tone="search" title={`No application matches «${search}»`} actions={<span data-density="s"><Button variant="secondary" onClick={() => onChange({ search: "" })}>Clear Search</Button></span>}>
        Check the spelling, or search by the number or the e-mail.
      </EmptyState>
    )
  }
  const status = STATUS_FILTERS.find((f) => f.value === query.status)!.label
  return (
    <EmptyState
      title={query.status === "in-review" ? "Nothing waits for review" : `No applications: ${status}`}
      actions={<span data-density="s"><Button variant="secondary" onClick={() => onChange({ status: "all", found: "any" })}>Show All</Button></span>}
    >
      Other applications are under other filters.
    </EmptyState>
  )
}

export function QueueSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col">
      <p role="status" className="sr-only">
        Loading the applications…
      </p>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line-subtle px-3 py-3 last:border-b-0">
          <span className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-3 w-24" />
          </span>
          <Skeleton className="hidden h-5 w-20 md:block" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="hidden h-5 w-32 md:block" />
        </div>
      ))}
    </div>
  )
}
