/* The demo's page: what it is and how the scene goes, then the two sides, each named above it. */
import type { ReactNode } from "react"
import type { Store } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { Button, buttonVariants } from "@neon/ui/components/button"
import { App as BackOffice } from "../../backoffice/src/app.tsx"
import { PhoneColumn } from "./phone-column.tsx"

const LANDING = "https://neon-bank-landing.vercel.app"
const STEPS = ["The client sends", "The operator decides", "The client sees the answer", "Verified: the bank opens"]

export function Demo({ store }: { store: Store }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface-panel">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line-subtle bg-surface-card px-(--nb-page-px) py-3 2xl:flex-nowrap">
        <div className="flex min-w-0 flex-col gap-0.5 2xl:flex-1">
          <h1 className="text-base font-semibold">NEON BANK · Demo</h1>
          <p className="text-sm text-fg-secondary">One application, two apps, one store in this page. Nothing leaves it.</p>
          <p className="text-xs text-fg-secondary">A made-up bank for a design portfolio: every person, document and address is synthetic.</p>
        </div>
        {/* The steps and the buttons stay on one line; below 2xl that line goes under the words, which need the width. */}
        <div className="flex grow flex-wrap items-center justify-between gap-x-6 gap-y-3 2xl:grow-0">
          <ol aria-label="The scene" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-center gap-2">
                <span aria-hidden className="flex size-6 items-center justify-center rounded-full bg-tag-fill text-xs font-semibold text-tag-on-fill tabular-nums">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <div data-density="s" className="flex shrink-0 flex-wrap gap-2">
            <Button variant="secondary" data-start-again onClick={() => window.location.assign(window.location.pathname)}>
              Start Again
            </Button>
            {/* A tab of its own: in this one the scene would be lost half-way. */}
            <a href={LANDING} target="_blank" rel="noopener" className={buttonVariants({ variant: "secondary" })}>
              Landing Page
            </a>
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-col items-center gap-(--nb-section-gap) p-(--nb-page-px) xl:flex-row xl:items-start">
        <Side name="Client app" who="What the customer sees on the phone" label="The client" className="max-w-full xl:self-stretch">
          <PhoneColumn />
        </Side>
        <Side name="Back-office" who="What the bank's operator sees" label="The back-office" className="w-full min-w-0 flex-1">
          {/* A window of its own; clipped, not hidden: `overflow: hidden` would make it the scroll box, and the decision
              bar would stick to its bottom, far down the page, instead of the window's. */}
          <div className="overflow-clip rounded-(--nb-radius-block) bg-surface-page shadow-card ring-1 ring-line-subtle">
            <BackOffice store={store} />
          </div>
        </Side>
      </div>
    </div>
  )
}

function Side({ name, who, label, className, children }: { name: string; who: string; label: string; className: string; children: ReactNode }) {
  return (
    <section aria-label={label} className={`flex flex-col gap-3 ${className}`}>
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <Badge>{name}</Badge>
        <span className="text-sm text-fg-secondary">{who}</span>
      </header>
      {children}
    </section>
  )
}
