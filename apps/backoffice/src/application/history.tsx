/* The case's history as a timeline: each step a mark, what happened, who and when. */
import { optionLabel, PARTS, type HistoryEntry } from "@neon/case"
import { DetailList, type Detail } from "@neon/ui/components/detail-list"
import { Timeline, TimelineItem, type TimelineTone } from "@neon/ui/components/timeline"
import { useCase } from "./case.tsx"
import { Panel } from "./panel.tsx"
import { blockList, formatMoment, reasonRows } from "./view.ts"

/** Each event in words, and its colour on the line: what it did to the case. */
const EVENT: Record<HistoryEntry["type"], { title: string; tone: TimelineTone }> = {
  sent: { title: "Application received", tone: "neutral" },
  verify: { title: "Verified", tone: "success" },
  "request-info": { title: "More info requested", tone: "warning" },
  reject: { title: "Rejected", tone: "error" },
  resend: { title: "Sent again by the client", tone: "info" },
  appeal: { title: "The client asks for a review", tone: "info" },
  reopen: { title: "Opened again for review", tone: "warning" },
  "keep-rejected": { title: "Rejection kept", tone: "error" },
}

/** What an event says beyond its title: what was asked, approved, why, what the client reads, what stays inside. */
function details(entry: HistoryEntry): Detail[] {
  const rows: Detail[] = []
  if (entry.type === "request-info") rows.push(["Asked again", blockList(entry.blocks)])
  if (entry.type === "resend") rows.push(["Sent again", blockList(entry.blocks)])
  if (entry.type === "appeal") rows.push(["The client wrote", entry.note])
  if ((entry.type === "reopen" || entry.type === "keep-rejected") && entry.note) rows.push(["Internal note", entry.note])
  if (entry.type === "keep-rejected") rows.push(["The client reads", "We looked at your application again. The decision stands."])
  if (entry.type === "request-info" && entry.approved.length > 0) rows.push(["Approved", entry.approved.map((p) => optionLabel(PARTS, p)).join(", ")])
  rows.push(...reasonRows(entry))
  if ("comments" in entry) for (const { part, text } of entry.comments ?? []) rows.push([`Why ${optionLabel(PARTS, part)} was approved`, text])
  return rows
}

export function History() {
  const { application } = useCase()
  return (
    <Panel title="History">
      <Timeline>
        {application.history.map((entry, i) => {
          const rows = details(entry)
          return (
            <TimelineItem
              key={i}
              tone={EVENT[entry.type].tone}
              title={EVENT[entry.type].title}
              meta={<>{formatMoment(entry.at)}{"by" in entry && ` · ${entry.by.name} (${entry.by.id})`}</>}
            >
              {rows.length > 0 && <DetailList inline items={rows} className="wrap-anywhere" />}
            </TimelineItem>
          )
        })}
      </Timeline>
    </Panel>
  )
}
