/*
 * What the three checks add up to, as plain logic: the status is never set by hand, it follows.
 *   Confirm marks a part. The third approval verifies by itself. A request or a rejection is sent by its own button:
 *   a rejection as soon as a final reason is confirmed, the other parts still open to check; a request once all three
 *   are confirmed, so the client is asked once.
 * Every decision names its operator. A request keeps the parts approved, so after the client sends again only the
 * parts asked for wait for a check, not all three again.
 * A Reject has one reason or more: reasons the client can fix go together; a reason that closes the
 * application stands alone, so ticking one clears the others.
 */
import { clientReads, openRequest, PARTS, REJECT_PRESETS, REQUEST_PRESETS, type Action, type Application, type Moment, type Operator, type Part, type PartComment } from "@neon/case"
import type { Finding } from "./checks.ts"

export type Answer = {
  choice: "approve" | "reject" | null
  /** Codes of REQUEST_PRESETS, or one of REJECT_PRESETS alone; empty until picked. */
  reasons: string[]
  note: string
  confirmed: boolean
  /** Approved before the client sent again: by whom and when. */
  earlier?: { by: Operator; at: Moment }
}
export type Answers = Record<Part, Answer>

export const EMPTY_ANSWER: Answer = { choice: null, reasons: [], note: "", confirmed: false }
export const emptyAnswers = (): Answers => ({ face: EMPTY_ANSWER, personal: EMPTY_ANSWER, address: EMPTY_ANSWER })

/** Where a check starts: empty, or, after the client sent again, with the parts approved before already approved. */
export function startingAnswers(application: Application): Answers {
  const answers = emptyAnswers()
  if (application.status !== "in-review" || application.history.at(-1)?.type !== "resend") return answers
  const request = application.history.findLast((e) => e.type === "request-info")
  if (request?.type !== "request-info") return answers
  for (const part of request.approved) answers[part] = { ...EMPTY_ANSWER, choice: "approve", confirmed: true, earlier: { by: request.by, at: request.at } }
  return answers
}

/** What a part may be rejected for: what the client can fix, what closes the application, and one «Other» last. */
export function reasonsFor(part: Part): { value: string; label: string; group?: string }[] {
  const own = REQUEST_PRESETS.filter((p) => p.part === part)
  return [
    ...own.filter((p) => !p.needsNote).map(({ value, label }) => ({ value, label, group: "Client sends again" })),
    ...REJECT_PRESETS.filter((p) => p.parts.includes(part)).map(({ value, label }) => ({ value, label, group: "Closes the application" })),
    ...own.filter((p) => p.needsNote).map(({ value, label }) => ({ value, label })),
  ]
}

const fixable = (code: string) => REQUEST_PRESETS.find((p) => p.value === code)
const final = (code: string) => REJECT_PRESETS.find((p) => p.value === code)
const closing = (answer: Answer) => (answer.choice === "reject" ? answer.reasons.map(final).find((p) => p !== undefined) : undefined)

/** In the list's order, not the order they were ticked: the field, the bar and the history say them alike. */
const inOrder = (codes: string[]) => REQUEST_PRESETS.map((p) => p.value).filter((code) => codes.includes(code))

/** What the list holds after a tick: a reason that closes the application stands alone, and is cleared by any other. */
export function pickReasons(before: string[], after: string[]): string[] {
  const added = after.filter((code) => !before.includes(code))
  const closes = added.findLast((code) => final(code))
  if (closes) return [closes]
  return after.filter((code) => !final(code))
}

/**
 * A comment is required for «Other», and to approve a part where a problem was found: an expired document or
 * another face is not approved silently, the history keeps why.
 */
export function needsNote({ choice, reasons }: Answer, problem = false) {
  if (choice === "approve") return problem
  return choice === "reject" && reasons.some((code) => fixable(code)?.needsNote)
}

/** A Reject the client can fix: the card says «To send again», not «Rejected». */
export const sendsBack = (answer: Answer) => answer.choice === "reject" && answer.reasons.length > 0 && answer.reasons.every((code) => fixable(code))

export function canConfirm(part: Part, answer: Answer, problem = false) {
  const noted = !needsNote(answer, problem) || answer.note.trim() !== ""
  if (answer.choice === "approve") return noted
  if (answer.choice !== "reject" || answer.reasons.length === 0) return false
  const own = reasonsFor(part).map((r) => r.value)
  if (!answer.reasons.every((code) => own.includes(code))) return false
  // A closing reason alone: the screen keeps it so, this says it again for any other caller.
  if (answer.reasons.some((code) => final(code)) && answer.reasons.length > 1) return false
  return noted
}

/** The comments of approved parts, which go with any decision. */
function comments(answers: Answers): PartComment[] {
  return PARTS.flatMap(({ value }) => {
    const { choice, note, confirmed } = answers[value]
    return choice === "approve" && confirmed && note.trim() !== "" ? [{ part: value, text: note.trim() }] : []
  })
}

const withConfirmed = (answers: Answers, part: Part): Answers => ({ ...answers, [part]: { ...answers[part], confirmed: true } })

/** What confirming this part does by itself: only the third approval does anything, it verifies. */
export function confirmOutcome(answers: Answers, confirming: Part, at: Moment, by: Operator, problems: Part[] = []): Action | null {
  if (!canConfirm(confirming, answers[confirming], problems.includes(confirming))) return null
  const next = withConfirmed(answers, confirming)
  const allApproved = PARTS.every((p) => next[p.value].confirmed && next[p.value].choice === "approve")
  return allApproved ? { type: "verify", at, by, comments: comments(next) } : null
}

/** What the button in the bar sends, as the confirmed answers stand, or null: nothing to send yet. */
export function sendable(answers: Answers, at: Moment, by: Operator): Extract<Action, { type: "request-info" | "reject" }> | null {
  const confirmed = PARTS.map((p) => answers[p.value]).filter((answer) => answer.confirmed && answer.choice === "reject")
  for (const answer of confirmed) {
    const closes = closing(answer)
    if (closes) return { type: "reject", at, by, reason: { preset: closes.value, note: answer.note.trim() }, comments: comments(answers) }
  }
  if (PARTS.some((p) => !answers[p.value].confirmed)) return null
  // The part's one comment goes with its first reason, so the history says it once.
  const reasons = confirmed.flatMap((answer) =>
    inOrder(answer.reasons).flatMap((code, i) => {
      const asked = fixable(code)
      return asked ? [{ preset: asked.value, note: i === 0 ? answer.note.trim() : "" }] : []
    })
  )
  if (reasons.length === 0) return null
  const approved = PARTS.filter((p) => answers[p.value].choice === "approve").map((p) => p.value)
  return { type: "request-info", at, by, reasons, approved, comments: comments(answers) }
}

/** The parts a request names, for the button's label. */
export function requestedParts(answers: Answers) {
  return PARTS.filter((p) => answers[p.value].confirmed && sendsBack(answers[p.value]))
}

/** What the client would read as the answers stand, confirmed or not yet: for the bar at the bottom. */
export function willRead(answers: Answers): string[] {
  const picked = PARTS.map((p) => answers[p.value]).filter((answer) => answer.choice === "reject")
  for (const answer of picked) {
    const closes = closing(answer)
    if (closes) return clientReads({ reject: closes.value })
  }
  return clientReads({ request: picked.flatMap(({ reasons }) => inOrder(reasons).flatMap((code) => fixable(code)?.value ?? [])) })
}

/** The parts where a problem was found: approving one needs a comment. */
export const problemParts = (found: Finding[]) => PARTS.filter((p) => found.some((f) => f.level === "problem" && p.blocks.includes(f.block))).map((p) => p.value)

/** The parts the client was asked to send again, so their cards say «Asked again» until a new check. */
export const askedParts = (application: Application) => {
  const blocks = openRequest(application)?.blocks ?? []
  return PARTS.filter((p) => p.blocks.some((b) => blocks.includes(b))).map((p) => p.value)
}
