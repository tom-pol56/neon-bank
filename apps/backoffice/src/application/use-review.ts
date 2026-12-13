/*
 * The operator's review of one application: the answers to the three checks, and sending a decision.
 * A decision goes through the prototype's server: while it is sent every control waits; if it is not sent, the bar
 * says so with Try Again and the answers stay as they were. Once it is taken the controls of a closed case are gone,
 * so the card the operator worked in stays where it stood and the focus goes to what happened.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import type { Action, Part } from "@neon/case"
import { useCase } from "./case.tsx"
import { confirmOutcome, problemParts, sendable, startingAnswers, type Answer } from "./review.ts"
import { useRespond, type Response } from "../prototype.tsx"

export type Review = ReturnType<typeof useReview>
/** Where a decision was sent from: the bar's button, or the part whose Confirm verifies. */
export type Source = Part | "bar"

/** `status` takes the focus after a decision from the bar; `bar` holds Try Again after a failure. */
export function useReview({ status, bar }: { status: RefObject<HTMLDivElement | null>; bar: RefObject<HTMLElement | null> }) {
  const { application: a, clock, operator, decide, found } = useCase()
  const [answers, setAnswers] = useState(() => startingAnswers(a))
  // In the demo the client may send again while the case is open: the check then starts again, with
  // what was approved before. Only a resend does this; the operator's own decisions keep the screen as it is.
  const [seen, setSeen] = useState(a.history.length)
  if (seen !== a.history.length) {
    setSeen(a.history.length)
    if (a.history.at(-1)?.type === "resend") setAnswers(startingAnswers(a))
  }

  // Set when a decision went: where the focus goes once the screen that shows it is drawn, not a frame after the
  // press (a frame can be too early, and the focus then falls to the bar being replaced).
  const focusResult = useRef<Source | null>(null)
  // The card that stays in place while a decision closes the case and every card loses its decision:
  // without it, on a phone the page jumps by hundreds of pixels and the focus falls to the page.
  const anchor = useRef<{ card: HTMLElement; top: number } | null>(null)
  function keepInPlace(from: Source) {
    const cards = [...document.querySelectorAll<HTMLElement>("[data-part-card]")]
    const card = from === "bar" ? cards.find((c) => c.getBoundingClientRect().bottom > 96) : cards.find((c) => c.dataset.partCard === from)
    anchor.current = card ? { card, top: card.getBoundingClientRect().top } : null
  }
  useLayoutEffect(() => {
    const from = focusResult.current
    if (!from) return
    focusResult.current = null
    const kept = anchor.current
    anchor.current = null
    if (kept?.card.isConnected) {
      const box = kept.card.getBoundingClientRect()
      // Its head where it was; but if the card, shorter now, would end above the window, its head at the top instead.
      const moved = box.bottom - (box.top - kept.top) < 96 ? box.top - 16 : box.top - kept.top
      if (Math.abs(moved) >= 1) window.scrollTo({ top: window.scrollY + moved, behavior: "instant" })
    }
    const head = from === "bar" ? null : document.querySelector<HTMLElement>(`[data-part-card="${from}"] h2`)
    ;(head ?? status.current)?.focus({ preventScroll: true })
  }, [a.history.length, status])

  // A decision that was not sent: the focus goes to Try Again (the pressed button may have been replaced).
  const focusRetry = useRef(false)
  useEffect(() => {
    if (!focusRetry.current) return
    focusRetry.current = false
    const retry = [...(bar.current?.querySelectorAll<HTMLElement>("[role=alert] button") ?? [])].at(-1)
    retry?.focus({ preventScroll: true })
  })

  const respond = useRespond()
  // A second press in the same moment would send twice: the model refuses it, and the screen would break.
  const sending = useRef(false)
  const [busy, setBusy] = useState<Source | null>(null)
  /** The last decision that was not sent, and why: for the bar's alert and its Try Again. */
  const [failed, setFailed] = useState<{ answer: Exclude<Response, "success">; from: Source } | null>(null)

  // Any change makes a failed decision stale: Try Again must not send what the answers no longer say.
  function change(part: Part, patch: Partial<Answer>) {
    setFailed(null)
    setAnswers((all) => ({ ...all, [part]: { ...all[part], ...patch } }))
  }

  function act(action: Action, from: Source) {
    if (sending.current) return
    sending.current = true
    setBusy(from)
    setFailed(null)
    void respond().then((answer) => {
      sending.current = false
      setBusy(null)
      if (answer !== "success") {
        focusRetry.current = true
        setFailed({ answer, from })
        return
      }
      keepInPlace(from)
      focusResult.current = from
      // Dated when the server took it, not when the button was pressed.
      decide({ ...action, at: clock() })
    })
  }

  // The third approval sends Verify; the part stays open until the server took it, so a failure leaves it as it was.
  function confirm(part: Part) {
    const verify = confirmOutcome(answers, part, clock(), operator, problemParts(found))
    if (verify) act(verify, part)
    else change(part, { confirmed: true })
  }

  /** What the bar would send now: a request or a rejection, or nothing yet. */
  const ready = sendable(answers, clock(), operator)

  function retry() {
    if (!failed) return
    if (failed.from !== "bar") confirm(failed.from)
    else if (ready) act(ready, "bar")
  }

  return { answers, change, confirm, act, busy, failed, ready, retry }
}
