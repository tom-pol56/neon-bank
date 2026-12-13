/*
 * The decision under one part: four rows that are always there, so nothing
 * changes height or place in any state: Approve / Reject, the reason, the comment, the button.
 *   - the reason is enabled only with Reject and required then (a dependent field is disabled, not hidden: rules, 6);
 *     several can be ticked; one that closes the application stands alone;
 *   - the comment is always there, internal, required only for «Other»;
 *   - Confirm marks the part and turns into Change in the same place; the third approval says it verifies.
 * Sending a request or a rejection is the bar's button, with what the client will read beside it.
 * While a decision is being sent every control of the case waits; the Confirm that sends shows the
 * spinner, its label unchanged (rules, section 6).
 */
import type { MouseEvent } from "react"
import { optionLabel, PARTS, type Part } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { Input } from "@neon/ui/components/input"
import { RadioList } from "@neon/ui/components/radio"
import { Select } from "@neon/ui/components/select"
import { StatusMark } from "@neon/ui/components/status-mark"
import { useCase } from "./case.tsx"
import { canConfirm, confirmOutcome, needsNote, pickReasons, problemParts, reasonsFor, sendsBack, type Answer, type Answers } from "./review.ts"

const CHOICES = [
  { value: "approve", label: "Approve" },
  { value: "reject", label: "Reject" },
]

export function PartDecision({ part, answers, onChange, onConfirm, sending = false, locked = false }: {
  part: Part
  answers: Answers
  onChange: (patch: Partial<Answer>) => void
  onConfirm: () => void
  /** This part's Confirm is sending the decision. */
  sending?: boolean
  /** A decision is being sent: nothing may change under it. */
  locked?: boolean
}) {
  const { clock, operator, found } = useCase()
  const problems = problemParts(found)
  const problem = problems.includes(part)
  const answer = answers[part]
  const { choice, confirmed } = answer
  const title = optionLabel(PARTS, part)
  const verifies = !confirmed && confirmOutcome(answers, part, clock(), operator, problems) !== null
  // A Reject the client can fix is not a rejection: the card says what will happen.
  const approved = choice === "approve"
  const mark = approved ? (answer.earlier ? "Approved earlier" : "Approved") : sendsBack(answer) ? "To send again" : "Rejected"

  function press(event: MouseEvent) {
    // Confirm and Change share their place: the second press of a double click would undo the first.
    if (event.detail > 1) return
    if (confirmed) onChange({ confirmed: false })
    else onConfirm()
  }

  return (
    <div data-part={part} data-density="s" className="flex flex-col gap-2 border-t border-line-subtle pt-3">
      <RadioList
        aria-label={`${title}: decision`}
        items={CHOICES}
        value={choice}
        disabled={confirmed || locked}
        // A reason belongs to Reject: Approve does not keep one in a disabled field.
        onValueChange={(next) => onChange(next === "approve" ? { choice: "approve", reasons: [] } : { choice: "reject" })}
      />
      <Select
        inRow
        multiple
        label={choice === "reject" ? "Choose reasons" : "Reasons"}
        items={reasonsFor(part)}
        value={answer.reasons}
        disabled={confirmed || locked || choice !== "reject"}
        onValueChange={(next) => onChange({ reasons: pickReasons(answer.reasons, next) })}
      />
      <Input
        inRow
        label={`${title}: internal comment`}
        placeholder={!needsNote(answer, problem) ? "Internal comment (optional)" : choice === "approve" ? "Why approve despite the problem (required)" : "Comment (required for Other)"}
        aria-required={needsNote(answer, problem) || undefined}
        disabled={confirmed || locked}
        value={answer.note}
        onChange={(event) => onChange({ note: event.target.value })}
      />
      <Button
        block
        variant={confirmed ? "secondary" : "primary"}
        loading={sending}
        disabled={(locked && !sending) || (!confirmed && !canConfirm(part, answer, problem))}
        onClick={press}
      >
        {confirmed ? (
          <>
            <StatusMark status={approved ? "done" : "failed"} />
            {mark} · Change
            <span className="sr-only"> {title}</span>
          </>
        ) : verifies ? (
          "Confirm and Verify"
        ) : (
          "Confirm"
        )}
      </Button>
    </div>
  )
}
