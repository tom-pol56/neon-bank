/* Words and formats of the application screen. */
import {
  appealWaiting, clientReads, docTitle, formatDay, optionLabel, REJECT_PRESETS, REQUEST_PRESETS,
  type Application, type Block, type HistoryEntry, type Moment, type Status,
} from "@neon/case"
import type { Look, SpecimenDocument } from "@neon/ui/components/specimen"
import type { Finding } from "./checks.ts"

export const BLOCK_TITLE: Record<Block, string> = {
  document: "Identity Document",
  face: "Face Match",
  personal: "Personal Information",
  address: "Proof of Address",
  background: "Background and Risk",
}

export const blockList = (blocks: Block[]) => blocks.map((b) => BLOCK_TITLE[b]).join(", ")

/** A request or a rejection in words: why, what the client reads, what stays inside. Other events have none. */
export function reasonRows(entry: HistoryEntry): [label: string, value: string][] {
  if (entry.type !== "request-info" && entry.type !== "reject") return []
  const rejected = entry.type === "reject"
  const why = rejected ? optionLabel(REJECT_PRESETS, entry.reason.preset) : entry.reasons.map((r) => optionLabel(REQUEST_PRESETS, r.preset)).join("; ")
  const texts = rejected ? clientReads({ reject: entry.reason.preset }) : clientReads({ request: entry.reasons.map((r) => r.preset) })
  const notes = (rejected ? [entry.reason] : entry.reasons).map((r) => r.note.trim()).filter(Boolean).join(" ")
  const rows: [string, string][] = [["Reason", why], ["The client reads", texts.join(" ")]]
  return notes ? [...rows, ["Internal note", notes]] : rows
}

/** The status as the back-office shows it: a rejection with the client's request waiting reads as such. */
export const statusOf = (a: Application) => (appealWaiting(a) ? { label: "Asks for review", tone: "warning" as const } : STATUS[a.status])

export const STATUS: Record<Status, { label: string; tone: "info" | "warning" | "success" | "error" }> = {
  "in-review": { label: "In review", tone: "info" },
  "need-info": { label: "Need more info", tone: "warning" },
  verified: { label: "Verified", tone: "success" },
  rejected: { label: "Rejected", tone: "error" },
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

/** One short verdict for a block or a whole case. */
export function verdict(found: Finding[]): { label: string; tone: "error" | "warning" | "success" } {
  const problems = found.filter((f) => f.level === "problem").length
  if (problems) return { label: plural(problems, "problem"), tone: "error" }
  if (found.length) return { label: `${found.length} to look into`, tone: "warning" }
  return { label: "Nothing found", tone: "success" }
}

export function duration(from: Moment, to: Moment) {
  const minutes = Math.floor((Date.parse(to) - Date.parse(from)) / 60_000)
  if (minutes < 1) return "less than a minute"
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h`
  return plural(Math.floor(hours / 24), "day")
}

export const formatMoment = (at: Moment) => `${formatDay(at.slice(0, 10))}, ${at.slice(11, 16)} UTC`

/** A file's size as people say it: never less than 1 KB. */
export const formatBytes = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

/* ---------- what the specimen pictures need ---------- */

const SEX = { female: "F", male: "M", unspecified: "X" } as const
const machine = (day: string) => day.slice(2).replaceAll("-", "")

export function specimenDocument({ document: d }: Application): SpecimenDocument {
  const [year, month] = d.expires.split("-")
  return {
    title: docTitle(d.type),
    surname: d.read.lastName,
    givenNames: [d.read.firstName, d.read.middleName].filter(Boolean).join(" "),
    dateOfBirth: formatDay(d.read.dateOfBirth).replaceAll("/", "."),
    sex: SEX[d.read.gender],
    number: d.number,
    expiry: `${month}.${year}`,
    machineDates: [machine(d.read.dateOfBirth), machine(d.expires)],
  }
}

const LOOK = { female: "a", male: "b", unspecified: "c" } as const

export const portraitLook = ({ document }: Application): Look => LOOK[document.read.gender]
export const faceLook = (application: Application): Look => (application.face.image === "specimen-other-person" ? "d" : portraitLook(application))
