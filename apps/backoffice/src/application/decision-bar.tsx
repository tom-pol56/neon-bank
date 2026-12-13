/*
 * The decision bar at the bottom of the application screen. Thin while nothing is ready: how many parts are
 * confirmed. When there is something to send it rises from the bottom as a raised panel: what it does, what the
 * client will read, the button, large; a button at the end of a thin bar was easy to miss.
 */
import type { RefObject } from "react"
import { clientReads, PARTS, type Action } from "@neon/case"
import { Alert } from "@neon/ui/components/alert"
import { Button } from "@neon/ui/components/button"
import { useCase } from "./case.tsx"
import { ClosedCase } from "./closed-case.tsx"
import { requestedParts, willRead } from "./review.ts"
import type { Review } from "./use-review.ts"
import { NO_CONNECTION } from "../prototype.tsx"

const sendLabel = (action: Extract<Action, { type: "request-info" | "reject" }>, parts: { label: string }[]) =>
  action.type === "reject" ? "Reject Application" : parts.length === 1 ? `Request ${parts[0]!.label} Again` : `Request ${parts.length} Checks Again`

export function DecisionBar({ review, barRef, statusRef }: { review: Review; barRef: RefObject<HTMLElement | null>; statusRef: RefObject<HTMLDivElement | null> }) {
  const { application: a } = useCase()
  const { answers, ready, failed, busy } = review
  const confirmed = PARTS.filter((p) => answers[p.value].confirmed).length
  const send = ready ? sendLabel(ready, requestedParts(answers)) : ""
  const reads = (ready ? clientReads(ready.type === "reject" ? { reject: ready.reason.preset } : { request: ready.reasons.map((r) => r.preset) }) : willRead(answers)).join(" ")
  const open = a.status === "in-review"

  return (
    <footer ref={barRef} aria-label="Decision" data-decision data-ready={(open && ready !== null) || undefined} className="sticky bottom-0 z-10">
      {open && (ready || failed) ? (
        <div className="px-(--nb-page-px) pb-3">
          <div className="mx-auto flex max-w-400 flex-col gap-3 rounded-(--nb-radius-block) bg-surface-card p-4 shadow-popover ring-1 ring-line-subtle motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-200">
            {failed && (
              <Alert
                role="alert"
                tone="error"
                title="The decision was not sent"
                action={
                  <Button variant="secondary" onClick={review.retry}>
                    Try Again
                  </Button>
                }
              >
                {failed.answer === "error" ? "NEON BANK answered with an error. Nothing was changed, your answers are kept." : NO_CONNECTION}
              </Alert>
            )}
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <div ref={statusRef} tabIndex={-1} role="status" className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1 outline-none focus-visible:focus-ring">
                <span className="text-xs font-semibold text-fg-secondary">
                  {confirmed} of {PARTS.length} confirmed{ready ? " · ready to send" : ""}
                </span>
                {send && <span className="text-base font-semibold">{send}</span>}
                {/* Said in the live region, so a screen reader hears the button appear. */}
                {send && <span className="sr-only">Ready to send: {send}.</span>}
                {reads && (
                  <span data-reads className="min-w-0 text-sm wrap-anywhere">
                    <span className="text-fg-secondary">The client will read: </span>
                    {reads}
                  </span>
                )}
              </div>
              {ready && (
                <div data-density="l" className="max-sm:w-full @min-[40rem]/case:min-w-64">
                  <Button block variant={ready.type === "reject" ? "destructive" : "primary"} loading={busy === "bar"} disabled={busy !== null && busy !== "bar"} onClick={() => review.act(ready, "bar")}>
                    {send}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-subtle bg-surface-card px-(--nb-page-px) py-3">
          <div ref={statusRef} tabIndex={-1} role="status" className="flex min-h-5 min-w-0 flex-1 flex-wrap gap-x-4 gap-y-1 text-sm outline-none focus-visible:focus-ring">
            {open ? (
              <>
                <span className="font-semibold">{confirmed} of {PARTS.length} confirmed</span>
                {reads ? (
                  <span data-reads className="min-w-0 text-fg-secondary wrap-anywhere">The client will read: {reads}</span>
                ) : (
                  // On a phone this line is a third of the bar: the cards say it anyway.
                  <span data-reads className="text-fg-secondary max-sm:hidden">The decision follows from the three checks</span>
                )}
              </>
            ) : (
              <ClosedCase />
            )}
          </div>
        </div>
      )}
    </footer>
  )
}
