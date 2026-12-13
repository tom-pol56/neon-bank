/*
 * The queue as plain logic: which applications show, in what order, on which page. Pure, with a
 * self-test; the screen only draws what this returns. The query lives in the URL, so a case opened from the queue
 * and Back returns to the same filter, search, order and page.
 *   - Status: In review by default, the operator's work, with a rejection the client asked to look at again;
 *     Need more info waits for the client; Closed is verified or rejected; All.
 *   - What was found: the screen's own findings (checks.ts), judged as the application screen judges them.
 *   - Search: name, number or e-mail; capitals, spaces and accents do not matter («sintetica» finds «Sintética»).
 *   - Order: newest first by default (new things come in at the top, as in Alerts), the shortest
 *     wait first; «Waiting» turned once gives the oldest first, a KYC team's usual first-in, first-out; or by name.
 *     «Waiting» means for the operator, for the client, or since the decision, as the status says.
 */
import { appealWaiting, type Application, type Moment } from "@neon/case"
import { findings, fullName, waitingSince, type Finding } from "../application/checks.ts"

export type StatusFilter = "in-review" | "need-info" | "closed" | "all"
export const STATUS_FILTERS: { value: StatusFilter; label: string; has: (a: Application) => boolean }[] = [
  { value: "in-review", label: "In review", has: (a) => a.status === "in-review" || appealWaiting(a) !== null },
  { value: "need-info", label: "Need more info", has: (a) => a.status === "need-info" },
  { value: "closed", label: "Closed", has: (a) => (a.status === "verified" || a.status === "rejected") && appealWaiting(a) === null },
  { value: "all", label: "All", has: () => true },
]

export type FoundFilter = "any" | "problems" | "look" | "nothing"
export const FOUND_FILTERS: { value: FoundFilter; label: string }[] = [
  { value: "any", label: "Anything found" },
  { value: "problems", label: "Problems" },
  { value: "look", label: "To look into only" },
  { value: "nothing", label: "Nothing found" },
]

export type Sort = "waiting" | "name"
export type Direction = "ascending" | "descending"
export type Query = { status: StatusFilter; found: FoundFilter; search: string; sort: Sort; direction: Direction; page: number }
// «Waiting» ascending is the shortest wait first: the newest on top.
export const DEFAULT_QUERY: Query = { status: "in-review", found: "any", search: "", sort: "waiting", direction: "ascending", page: 1 }
export const PAGE_SIZE = 25

export type Row = {
  application: Application
  name: string
  /** Since when it waits (for the operator or the client), or when it was decided. */
  since: Moment
  found: Finding[]
}

export function since(application: Application): Moment {
  if (application.status === "in-review") return waitingSince(application)
  return application.history.at(-1)!.at
}

export const toRow = (application: Application, now: Moment): Row => ({ application, name: fullName(application.personal), since: since(application), found: findings(application, now) })

/** Lower case, one space, no accents: what search compares. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim()

function matches(row: Row, search: string) {
  const words = plain(search).split(" ").filter(Boolean)
  if (words.length === 0) return true
  const where = plain(`${row.name} ${row.application.id} ${row.application.email}`)
  return words.every((word) => where.includes(word))
}

function foundAs(row: Row, filter: FoundFilter) {
  const problems = row.found.some((f) => f.level === "problem")
  if (filter === "problems") return problems
  if (filter === "look") return !problems && row.found.length > 0
  if (filter === "nothing") return row.found.length === 0
  return true
}

export type Selection = {
  rows: Row[]
  /** How many match the query on every page. */
  total: number
  page: number
  pages: number
  /** How many there are in each status, before search and the found filter: the choices' counts. */
  counts: Record<StatusFilter, number>
}

export function select(all: Row[], query: Query): Selection {
  const counts = Object.fromEntries(STATUS_FILTERS.map((f) => [f.value, all.filter((r) => f.has(r.application)).length])) as Record<StatusFilter, number>
  const has = STATUS_FILTERS.find((f) => f.value === query.status)!.has
  const matching = all.filter((r) => has(r.application) && foundAs(r, query.found) && matches(r, query.search))
  const sign = query.direction === "ascending" ? 1 : -1
  const sorted = [...matching].sort((a, b) => {
    // Waiting longest is the earliest moment; ties by number, so the order never depends on the input's.
    const by = query.sort === "name" ? a.name.localeCompare(b.name, "en") : Date.parse(b.since) - Date.parse(a.since)
    return sign * by || a.application.id.localeCompare(b.application.id)
  })
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(Math.max(1, query.page), pages)
  return { rows: sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: sorted.length, page, pages, counts }
}

/* ---------- the query in the URL ---------- */

const one = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback)

export function readQuery(params: URLSearchParams): Query {
  return {
    status: one(params.get("status"), STATUS_FILTERS.map((f) => f.value), DEFAULT_QUERY.status),
    found: one(params.get("found"), FOUND_FILTERS.map((f) => f.value), DEFAULT_QUERY.found),
    search: params.get("q") ?? "",
    sort: one(params.get("sort"), ["waiting", "name"] as const, DEFAULT_QUERY.sort),
    direction: one(params.get("dir"), ["ascending", "descending"] as const, DEFAULT_QUERY.direction),
    page: Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1),
  }
}

/** Only what differs from the default, so a plain queue is a plain URL. */
export function writeQuery(query: Query): string {
  const params = new URLSearchParams()
  if (query.status !== DEFAULT_QUERY.status) params.set("status", query.status)
  if (query.found !== DEFAULT_QUERY.found) params.set("found", query.found)
  if (query.search.trim()) params.set("q", query.search)
  if (query.sort !== DEFAULT_QUERY.sort) params.set("sort", query.sort)
  if (query.direction !== DEFAULT_QUERY.direction) params.set("dir", query.direction)
  if (query.page !== 1) params.set("page", String(query.page))
  const text = params.toString()
  return text ? `?${text}` : ""
}
