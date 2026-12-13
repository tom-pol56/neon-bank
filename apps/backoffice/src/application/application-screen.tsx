/*
 * The application screen: every document in sight, nothing behind a switch or a step, three checks (Personal
 * Information, Face Match, Proof of Address), each confirmed on its own (`part-cards.tsx`). From 1200 the cards stand
 * in two columns, Personal Information beside Face Match and Proof of Address, which together are about as tall. No
 * card is stretched to another's height; the decision has the same four rows in every state, so nothing moves.
 * Confirm marks a part; the third approval verifies; a request or a rejection is sent by the button in the bar
 * (`decision-bar.tsx`), with what the client will read beside it. Sending itself is `use-review.ts`.
 */
import { useRef } from "react"
import { PARTS, type Part } from "@neon/case"
import { AccountPanel } from "./account-panel.tsx"
import { CaseHeader, CaseNotice } from "./case-header.tsx"
import { useCase } from "./case.tsx"
import { DecisionBar } from "./decision-bar.tsx"
import { History } from "./history.tsx"
import { FindingList, Panel } from "./panel.tsx"
import { PartDecision } from "./part-decision.tsx"
import { AddressCard, FaceCard, PersonalCard } from "./part-cards.tsx"
import { useReview } from "./use-review.ts"

// Two columns from 1200, the screen's own width; below it the columns dissolve and the cards stand in one.
const COLUMN = "contents @min-[80rem]/case:flex @min-[80rem]/case:min-w-0 @min-[80rem]/case:flex-1 @min-[80rem]/case:flex-col @min-[80rem]/case:gap-(--nb-section-gap)"

export function ApplicationScreen() {
  const { application, found } = useCase()
  const status = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)
  const review = useReview({ status, bar })
  const { answers, busy } = review
  const decision = (part: Part) => (
    <PartDecision part={part} answers={answers} onChange={(patch) => review.change(part, patch)} onConfirm={() => review.confirm(part)} sending={busy === part} locked={busy !== null} />
  )
  // Named by the three checks, in their order: one column puts the last of them far down.
  const ordered = PARTS.flatMap((p) => found.filter((f) => p.blocks.includes(f.block)))

  return (
    <div className="@container/case flex min-h-dvh flex-col bg-surface-page">
      <CaseHeader />
      <main className="flex flex-1 p-(--nb-page-px)">
        <div className="mx-auto flex w-full max-w-400 min-w-0 flex-col gap-(--nb-section-gap)">
          <CaseNotice />
          <div className="@min-[48rem]/case:hidden">
            <Panel title="What to Check">
              <FindingList list={ordered} name={(f) => PARTS.find((p) => p.blocks.includes(f.block))!.label} />
            </Panel>
          </div>
          <div data-parts className="flex flex-col gap-(--nb-section-gap) @min-[80rem]/case:flex-row @min-[80rem]/case:items-start">
            <div className={COLUMN}>
              <PersonalCard answers={answers} decision={decision("personal")} />
            </div>
            <div className={COLUMN}>
              <FaceCard answers={answers} decision={decision("face")} />
              <AddressCard answers={answers} decision={decision("address")} />
            </div>
          </div>
          {/* What the verdict opened: the account, its alerts. */}
          <AccountPanel application={application} />
          <History />
        </div>
      </main>
      <DecisionBar review={review} barRef={bar} statusRef={status} />
    </div>
  )
}
