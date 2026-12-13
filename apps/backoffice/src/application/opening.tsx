/*
 * Opening an application: before the page, a skeleton of it as it will stand, so nothing jumps
 * when it arrives; or the error, with Try Again and the way back to the list.
 */
import type { ReactNode } from "react"
import { Button, buttonVariants } from "@neon/ui/components/button"
import { Card, CardContent } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { Skeleton } from "@neon/ui/components/skeleton"
import { follow } from "../navigation.ts"
import { AppBar, BackLink, queueLink, SectionTabs } from "../shell.tsx"
import { useScreenLoad } from "../prototype.tsx"

export function Opening({ id, children }: { id: string; children: ReactNode }) {
  const { state, again } = useScreenLoad()
  if (state === "ready") return children
  if (state === "loading") return <CaseSkeleton />
  // Inside the application's own frame: the bar, the way back, then the error where the case would be.
  return (
    <div className="flex min-h-dvh flex-col bg-surface-page">
      <AppBar />
      <SectionTabs section="applications" className="px-(--nb-page-px) pt-2" />
      <BackRow id={id} />
      <main className="flex flex-1 p-(--nb-page-px)">
        <Card as="section" aria-label="The application did not open" className="mx-auto w-full max-w-180 self-start">
          <EmptyState
            role="alert"
            tone="error"
            title="The application did not open"
            actions={
              <>
                <Button onClick={again}>Try Again</Button>
                <a href={queueLink()} onClick={follow} className={buttonVariants({ variant: "secondary", className: "focus-visible:focus-ring" })}>
                  All Applications
                </a>
              </>
            }
          >
            NEON BANK answered with an error. Nothing was changed. Try again in a moment.
          </EmptyState>
        </Card>
      </main>
    </div>
  )
}

/** The case header before the case is there: the number, as it will stand; the Applications tab is the way back. */
function BackRow({ id }: { id: string }) {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-subtle bg-surface-card px-(--nb-page-px) py-2">
      <BackLink to="applications" />
      <h1 className="text-xl font-semibold tabular-nums">{id}</h1>
    </header>
  )
}

/** One of the three checks: its pictures, then so many rows. */
function CardSkeleton({ rows }: { rows: number }) {
  return (
    <Card className="grid gap-3 px-(--card-spacing) @min-[48rem]/case:grid-cols-[14.5rem_minmax(0,1fr)] @min-[80rem]/case:grid-cols-[12.5rem_minmax(0,1fr)] @min-[87.5rem]/case:grid-cols-[14.5rem_minmax(0,1fr)]">
      <CardContent className="flex flex-col gap-2 px-0">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="aspect-[1.58] w-full" />
      </CardContent>
      <CardContent className="flex flex-col gap-2 px-0">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </CardContent>
    </Card>
  )
}

/** The page as it will stand: the header, then Personal Information beside Face Match over Proof of Address. */
function CaseSkeleton() {
  return (
    <div className="@container/case flex min-h-dvh flex-col bg-surface-page">
      {/* The bar and the way back are there at once: only the case is coming. The widths are the screen's. */}
      <AppBar />
      <SectionTabs section="applications" className="px-(--nb-page-px) pt-2" />
      <div aria-busy="true" className="flex flex-1 flex-col">
        <p role="status" className="sr-only">
          Loading the application…
        </p>
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-subtle bg-surface-card px-(--nb-page-px) py-2">
          <BackLink to="applications" />
          <Skeleton className="h-7 w-80 max-w-full" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </header>
        <main className="flex flex-1 p-(--nb-page-px)">
          <div className="mx-auto flex w-full max-w-400 min-w-0 flex-col gap-(--nb-section-gap) @min-[80rem]/case:flex-row @min-[80rem]/case:items-start">
            <div className="flex min-w-0 flex-col gap-(--nb-section-gap) @min-[80rem]/case:flex-1">
              <CardSkeleton rows={14} />
            </div>
            <div className="flex min-w-0 flex-col gap-(--nb-section-gap) @min-[80rem]/case:flex-1">
              <CardSkeleton rows={3} />
              <CardSkeleton rows={6} />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
