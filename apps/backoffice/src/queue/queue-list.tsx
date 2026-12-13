/* The queue's rows: a table in S from 768; on a phone the same rows one under another, each a link. Under them, pages. */
import { appealWaiting, countryName, docTitle, formatDay, type Application } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { Button } from "@neon/ui/components/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowLink, TableSort } from "@neon/ui/components/table"
import { duration, statusOf, verdict } from "../application/view.ts"
import { follow } from "../navigation.ts"
import { DEFAULT_QUERY, PAGE_SIZE, type Query, type Row, type Selection, type Sort } from "./queue.ts"

/** The count under the list describes it for a screen reader. */
const COUNT_ID = "queue-count"

const caseLink = (application: Application) => `?case=${application.id}`
const documentOf = ({ application: a }: Row) => `${docTitle(a.document.type)}, ${countryName(a.document.country)}`

/** «Waiting» in words, by status: for the operator, for the client, or the day of the decision. */
function waiting({ application, since }: Row, now: string) {
  if (application.status === "in-review") {
    const again = application.history.at(-1)?.type === "resend"
    return { text: duration(since, now), note: again ? "Sent again" : "" }
  }
  if (application.status === "need-info") return { text: duration(since, now), note: "For the client" }
  // A rejection the client asked to look at again waits for the operator since the request.
  if (appealWaiting(application)) return { text: duration(since, now), note: "" }
  return { text: formatDay(since.slice(0, 10)), note: statusOf(application).label }
}

/** What was found: the verdict, and the first reason in words, so the operator can sort the work by eye. */
function Found({ row }: { row: Row }) {
  if (row.found.length === 0) return <span className="text-fg-secondary">Nothing found</span>
  const result = verdict(row.found)
  const first = row.found.find((f) => f.level === "problem") ?? row.found[0]!
  return (
    <span className="flex min-w-0 flex-col items-start gap-1">
      <Badge variant={result.tone}>{result.label}</Badge>
      <span className="text-xs text-fg-secondary wrap-anywhere">
        {first.text}
        {row.found.length > 1 ? ` and ${row.found.length - 1} more` : ""}
      </span>
    </span>
  )
}

const turned = (direction: Query["direction"]) => (direction === "ascending" ? "descending" : "ascending")

/** Document is a column from 1024; below it stands under the name. */
export function QueueTable({ rows, now, query, onChange }: { rows: Row[]; now: string; query: Query; onChange: (patch: Partial<Query>) => void }) {
  // The column sorted by turns round; another one starts from its own first order.
  const sortBy = (sort: Sort) => onChange({ sort, direction: query.sort === sort ? turned(query.direction) : DEFAULT_QUERY.direction })
  const direction = (sort: Sort) => (query.sort === sort ? query.direction : null)
  return (
    <div data-density="s" className="hidden md:block">
      <Table aria-label="Applications" aria-describedby={COUNT_ID}>
        <TableHeader>
          <TableRow>
            <TableSort direction={direction("name")} onSort={() => sortBy("name")}>Applicant</TableSort>
            <TableHead>Status</TableHead>
            <TableSort direction={direction("waiting")} onSort={() => sortBy("waiting")}>Waiting</TableSort>
            <TableHead className="hidden lg:table-cell">Document</TableHead>
            <TableHead>What was found</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const { application: a } = row
            const wait = waiting(row, now)
            return (
              <TableRow key={a.id} data-case={a.id}>
                <TableCell className="max-w-72 min-w-48">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <TableRowLink href={caseLink(a)} onClick={follow} className="wrap-anywhere">{row.name}</TableRowLink>
                    <span className="text-xs text-fg-secondary tabular-nums">{a.id}</span>
                    <span className="text-xs text-fg-secondary lg:hidden">{documentOf(row)}</span>
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={statusOf(a).tone}>{statusOf(a).label}</Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <span className="flex flex-col gap-0.5">
                    <span className="tabular-nums">{wait.text}</span>
                    {wait.note && <span className="text-xs text-fg-secondary">{wait.note}</span>}
                  </span>
                </TableCell>
                <TableCell className="hidden lg:table-cell">{documentOf(row)}</TableCell>
                <TableCell className="max-w-80 min-w-40">
                  <Found row={row} />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export function QueueCards({ rows, now }: { rows: Row[]; now: string }) {
  return (
    <ul aria-label="Applications" aria-describedby={COUNT_ID} className="flex flex-col md:hidden">
      {rows.map((row) => {
        const { application: a } = row
        const wait = waiting(row, now)
        const closed = a.status === "verified" || a.status === "rejected"
        return (
          <li key={a.id} data-case={a.id} className="relative flex flex-col gap-1.5 border-b border-line-subtle px-3 py-3 last:border-b-0 has-[a:focus-visible]:focus-ring has-[a:focus-visible]:-outline-offset-2">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <a href={caseLink(a)} onClick={follow} className="min-w-0 font-semibold wrap-anywhere outline-none after:absolute after:inset-0">{row.name}</a>
              <span className="text-sm whitespace-nowrap tabular-nums">{wait.text}</span>
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-secondary">
              <span className="tabular-nums">{a.id}</span>
              <Badge variant={statusOf(a).tone}>{statusOf(a).label}</Badge>
              {/* A closed one's note is its status again. */}
              {wait.note && !closed && <span>{wait.note}</span>}
            </span>
            <span className="text-xs text-fg-secondary">{documentOf(row)}</span>
            <Found row={row} />
          </li>
        )
      })}
    </ul>
  )
}

export function Pages({ shown, query, onChange }: { shown: Selection; query: Query; onChange: (patch: Partial<Query>) => void }) {
  const from = (shown.page - 1) * PAGE_SIZE + 1
  const to = from + shown.rows.length - 1
  const filtered = query.status !== DEFAULT_QUERY.status || query.found !== DEFAULT_QUERY.found || query.search.trim() !== ""
  return (
    <div data-density="s" className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle p-3">
      <p id={COUNT_ID} role="status" className="text-sm text-fg-secondary tabular-nums">
        {shown.pages > 1 ? `${from}–${to} of ${shown.total}` : `${shown.total} ${shown.total === 1 ? "application" : "applications"}`}
        {filtered && " · filtered"}
      </p>
      {shown.pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-2">
          <Button variant="secondary" disabled={shown.page === 1} onClick={() => onChange({ page: shown.page - 1 })}>Previous</Button>
          <span className="text-sm text-fg-secondary tabular-nums">Page {shown.page} of {shown.pages}</span>
          <Button variant="secondary" disabled={shown.page === shown.pages} onClick={() => onChange({ page: shown.page + 1 })}>Next</Button>
        </nav>
      )}
    </div>
  )
}
