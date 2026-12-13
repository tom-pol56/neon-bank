/*
 * What the bar says once a case is decided or waits for the client. One thing may still be decided there: the client
 * asked to look again at a rejection. Reopen puts the case back in review (the three checks again); Keep Rejected
 * needs a note and is final.
 */
import { useState } from "react"
import { appealWaiting, type HistoryEntry } from "@neon/case"
import { Alert } from "@neon/ui/components/alert"
import { Button } from "@neon/ui/components/button"
import { Input } from "@neon/ui/components/input"
import { NO_CONNECTION, useRespond } from "../prototype.tsx"
import { useCase } from "./case.tsx"
import { formatMoment, STATUS } from "./view.ts"

export function ClosedCase() {
  const { application: a } = useCase()
  const appeal = appealWaiting(a)
  if (appeal) return <AppealDecision appeal={appeal} />
  const last = a.history.at(-1)!
  return (
    <p className="text-sm text-fg-secondary">
      {a.status === "need-info" ? "No decision until the client sends again" : `${STATUS[a.status].label} on ${formatMoment(last.at)}. The case is closed`}
    </p>
  )
}

type Decision = "reopen" | "keep-rejected"

function AppealDecision({ appeal }: { appeal: Extract<HistoryEntry, { type: "appeal" }> }) {
  const { clock, operator, decide } = useCase()
  const respond = useRespond()
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState<Decision | null>(null)
  const [failed, setFailed] = useState("")
  const noted = note.trim() !== ""

  async function answer(type: Decision) {
    if (busy) return
    setBusy(type)
    setFailed("")
    const reply = await respond()
    setBusy(null)
    if (reply !== "success") return setFailed(reply === "error" ? "NEON BANK answered with an error. Nothing was changed." : NO_CONNECTION)
    decide({ type, at: clock(), by: operator, note })
    setNote("")
  }

  return (
    <div data-appeal className="flex w-full flex-col gap-3">
      <p className="wrap-anywhere"><span className="font-semibold">The client asks for a review: </span>{appeal.note}</p>
      {failed && <Alert role="alert" tone="error" title="The decision was not sent">{failed}</Alert>}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-[1_1_20rem]">
          <Input id="appeal-answer-note" label={noted ? "Internal note" : "Internal note (required to keep the rejection)"} value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="destructive" loading={busy === "keep-rejected"} disabled={busy !== null || !noted} onClick={() => answer("keep-rejected")}>Keep Rejected</Button>
          <Button loading={busy === "reopen"} disabled={busy !== null} onClick={() => answer("reopen")}>Reopen</Button>
        </div>
      </div>
    </div>
  )
}
