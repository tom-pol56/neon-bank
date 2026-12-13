/*
 * The back-office's frame. The bar on every page holds the product and who is signed in. Under it the two sections,
 * Applications and Alerts, are folder tabs standing on the block they switch, at the same place on every page: on the
 * lists they join the list's card, on a case or an alert its header, the current one marked, Alerts with how many wait
 * for a decision. In S, 8 px under the bar: a case keeps every document and Confirm on the first screen.
 */
import type { ComponentProps, ReactNode } from "react"
import { needsDecision } from "@neon/case"
import { OPERATORS } from "@neon/case/examples"
import { FolderTabs } from "@neon/ui/components/folder-tabs"
import { ArrowBackIcon } from "@neon/ui/components/icons"
import { follow } from "./navigation.ts"
import { useAccounts } from "./prototype.tsx"

/** Where the queue screen keeps the queue as it was left (its filter, search, order and page), for the tab. */
export const QUEUE_KEY = "nb-backoffice-queue"

export function queueLink() {
  try {
    return sessionStorage.getItem(QUEUE_KEY) || "?"
  } catch {
    return "?"
  }
}

const initials = (name: string) => name.split(" ").map((w) => w[0]).join("").slice(0, 2)

type Section = "applications" | "alerts"

/** A link inside the back-office: it moves to the page without loading it. */
export function TextLink({ className, ...props }: ComponentProps<"a">) {
  return <a onClick={follow} className={`text-sm font-semibold text-(color:--nb-link-fg) outline-none hover:underline focus-visible:focus-ring ${className ?? ""}`} {...props} />
}

export function AppBar() {
  const operator = OPERATORS[0]!
  return (
    <div data-density="s" className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line-subtle bg-surface-card px-(--nb-page-px) py-1.5">
      <p className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="text-sm font-bold tracking-[0.2em]">NEON BANK</span>
        <span className="text-xs text-fg-secondary">Back Office</span>
      </p>
      <p className="flex items-center gap-2 text-sm">
        <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-tag-fill text-xs font-semibold text-tag-on-fill">
          {initials(operator.name)}
        </span>
        <span className="flex flex-col leading-tight">
          <span className="sr-only">Signed in as </span>
          <span className="font-semibold">{operator.name}</span>
          <span className="text-xs text-fg-secondary tabular-nums">{operator.id}</span>
        </span>
      </p>
    </div>
  )
}

/**
 * The sections as folder tabs, right above the block they stand on (no gap between). `aside`: a line at the right
 * of the tabs (the list's counts); on a narrow screen it goes above them, so the tabs keep touching their block.
 */
export function SectionTabs({ section, aside, className }: { section: Section; aside?: ReactNode; className?: string }) {
  const { accounts } = useAccounts()
  const waiting = accounts.flatMap((a) => a.reviews).filter(needsDecision).length
  return (
    <div data-density="s" className={`flex flex-wrap-reverse items-end justify-between gap-x-4 gap-y-1 ${className ?? ""}`}>
      <FolderTabs
        label="Sections"
        onNavigate={follow}
        items={[
          { href: queueLink(), label: "Applications", current: section === "applications" },
          { href: "?alerts", label: "Alerts", current: section === "alerts", count: waiting, countLabel: `${waiting} need a decision` },
        ]}
      />
      {aside && <div className="pb-2 text-sm text-fg-secondary tabular-nums">{aside}</div>}
    </div>
  )
}

/**
 * The way back to a list from one of its items, first in the item's header: the tab alone does not read as a way back.
 * The queue keeps its filters and page (`queueLink`).
 */
export function BackLink({ to }: { to: Section }) {
  const [href, label] = to === "applications" ? [queueLink(), "Applications"] : ["?alerts", "Alerts"]
  return (
    <TextLink href={href} data-back className="-ml-1 inline-flex shrink-0 items-center gap-1 rounded-(--nb-radius-control) px-1">
      <ArrowBackIcon aria-hidden className="size-4" />
      {label}
    </TextLink>
  )
}
